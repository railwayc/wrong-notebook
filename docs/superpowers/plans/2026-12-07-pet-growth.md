# 宠物养成功能实施计划

> **For agentic workers:** 按当前会话用户授权在主工作区逐项执行；步骤使用 checkbox 跟踪。

**Goal:** 为个人错题本加入本地可用的宠物养成、积分流水和至少 36 种离线宠物素材，并将完整数据纳入备份与 Android 单机 APK。

**Architecture:** 使用用户隔离的 Prisma `Pet` / `PetPointLog` 数据模型和事务 API；React 页面消费宠物目录与服务端积分操作。宠物目录是静态代码数据，图像资产通过固定版本下载清单和 SHA-256 校验维护，静态文件随 Web 包及 Android `server.zip` 离线打包。

**Tech Stack:** Next.js App Router、React、TypeScript、Prisma 5 / SQLite、Zod、Tailwind CSS 4、Vitest、Android Gradle packaging。

**Spec:** `docs/superpowers/specs/2026-12-07-pet-growth-design.md`

## Global Constraints

- 首版内置至少 36 种宠物类型，覆盖神话生物、常见动物、漫画风格原创角色和像素风角色。
- 应用首次安装后即可离线浏览和使用，不在手机运行时连接第三方素材站。
- 素材记录来源、作者/项目、版本或固定提交、逐项授权、下载文件名和 SHA-256。
- 成长由历史最高积分决定，扣分不会降低已解锁阶段。
- 积分原因和成长记录是个人数据，不发匿名遥测，不调用大模型。
- 更新备份格式，旧备份导入时缺省宠物数据为空。
- 中英文翻译 key 一致；同步 README 中文/英文与相关用户文档。
- 代码改动按仓库约定运行单元与集成测试；本任务末尾制作新的单机 APK。

---

## 文件与边界

- `src/lib/pets/catalog.ts`：宠物目录、分类、阶段和选项类型。
- `public/pets/`：经核验可再分发的宠物静态图像。
- `scripts/assets/pets/`：固定版本下载清单、素材下载/校验脚本和授权说明。
- `prisma/schema.prisma`、`prisma/migrations/`：宠物和积分流水持久化。
- `src/app/api/pets/`：用户隔离的宠物 CRUD、积分事务和历史查询。
- `src/components/pets/`：页面、宠物卡片、类型选择器、积分操作和历史记录。
- `src/lib/backup/*`、`src/app/api/{export,import}/route.ts`：完整备份支持。
- `src/lib/i18n/{zh,en}.ts`、导航相关文件、`README*` 和安装指南：文案、入口和用户文档。
- `packaging/android`：验证 Web 静态素材随 `server.zip` 进入 APK，并检查包体增量。

## Tasks

### Task 1: 固定素材来源并建立可复现下载清单

**Files:**
- Create: `scripts/assets/pets/manifest.json`
- Create: `scripts/assets/pets/download.mjs`
- Create: `scripts/assets/pets/THIRD_PARTY_NOTICES.md`
- Create: `src/__tests__/unit/pet-assets.test.ts`
- Create: `public/pets/` 中至少 36 个审查过的素材文件

**Interfaces:** 下载脚本读取 manifest 中每项的 URL、固定版本、许可、SHA-256 和目标名；成功时仅写入 `public/pets/`，哈希/许可字段缺失或校验失败即非零退出。

- [ ] 先查官方资源页及仓库许可，挑选能覆盖四类且允许随个人 APK 再分发的素材；若单一素材包不足，组合多个明确授权的素材源。
- [ ] 编写 manifest schema 测试，断言每项有 HTTPS 来源、版本、授权、哈希和唯一目标路径，并至少 36 项。
- [ ] 运行对应 Vitest 测试确认缺字段、重复目标路径和不足 36 项时失败。
- [ ] 实现 manifest 校验和下载脚本，下载后用 Node crypto 校验 SHA-256，拒绝覆盖清单外文件。
- [ ] 下载资源、检查实际图片尺寸/格式与预览，完成第三方许可和署名记录。
- [ ] 重跑资源清单测试并以离线模式确认已下载素材无需网络即可读取。

### Task 2: 宠物目录与成长计算

**Files:**
- Create: `src/lib/pets/catalog.ts`
- Create: `src/lib/pets/growth.ts`
- Create: `src/__tests__/unit/pet-catalog.test.ts`
- Create: `src/__tests__/unit/pet-growth.test.ts`

**Interfaces:** `PET_SPECIES` 提供 id、分类、中文/英文名称、缩略图及四阶段图；`getGrowthStage(maxPoints)` 返回稳定阶段 key 和进度。

- [ ] 写测试覆盖四类目录至少 36 项、ID 唯一、每项素材路径存在、阶段门槛边界。
- [ ] 运行测试确认目录/函数缺失时按预期失败。
- [ ] 编写目录和集中式成长门槛定义（0、20、60、120）。
- [ ] 写并运行历史最高积分单调不减的领域函数测试，确认扣分只影响余额而不影响 stage。

### Task 3: Prisma schema 与 SQLite 迁移

**Files:**
- Modify: `prisma/schema.prisma`
- Create: `prisma/migrations/<timestamp>_add_pets/migration.sql`
- Create: `src/__tests__/integration/pets-data.test.ts`

**Interfaces:** Pet 属于 User，PetPointLog 属于 Pet；`requestId` 用唯一约束保护请求幂等。

- [ ] 写数据库集成测试：用户隔离、级联删除、积分日志唯一 requestId。
- [ ] 运行测试确认模型缺失时失败。
- [ ] 增加 schema 模型和 SQLite migration，所有金额用整数，Pet 有 userId/createdAt 索引。
- [ ] 运行 `npx prisma generate` 和对应数据库集成测试。

### Task 4: 宠物 API 与积分事务

**Files:**
- Create: `src/app/api/pets/route.ts`
- Create: `src/app/api/pets/[id]/route.ts`
- Create: `src/app/api/pets/[id]/points/route.ts`
- Create: `src/lib/pets/validation.ts`
- Create: `src/__tests__/integration/pets-api.test.ts`

**Interfaces:** 所有端点用 `withUser`；新增/扣减事务根据 userId 归属验证，更新余额、maxPoints 和流水；requestId 重放返回已记录结果，不重复操作。

- [ ] 写 API 集成测试覆盖 CRUD、无理由/非法整数/余额不足/跨用户访问拒绝、幂等重放。
- [ ] 运行确认路由未实现时失败。
- [ ] 实现 Zod schema 与事务路由，错误统一使用 api-errors。
- [ ] 运行 API 测试与宠物数据集成测试。

### Task 5: 宠物养成界面和导航

**Files:**
- Create: `src/app/(app)/pets/page.tsx`（按现有路由结构调整）
- Create: `src/components/pets/pet-dashboard.tsx`
- Create: `src/components/pets/pet-species-picker.tsx`
- Create: `src/components/pets/pet-score-panel.tsx`
- Create: `src/components/pets/pet-history.tsx`
- Modify: `src/lib/app-navigation.ts`、`src/lib/i18n/zh.ts`、`src/lib/i18n/en.ts`
- Create: `src/__tests__/unit/pet-dashboard.test.tsx`

**Interfaces:** 组件使用静态目录呈现类型，以 API 读写个人宠物；积分表单创建 UUID requestId 并在重试期间复用。

- [ ] 写组件测试覆盖 36 种筛选、创建宠物、积分快捷项和历史阶段展示。
- [ ] 运行测试确认页面未实现时失败。
- [ ] 实现移动优先宠物选择器、成长卡片、快捷加扣分、自定义操作和积分历史。
- [ ] 增中英文翻译及导航入口；运行组件测试与 translations key 一致性测试。

### Task 6: 个人备份导入导出

**Files:**
- Modify: `src/lib/backup/format.ts`
- Modify: `src/app/api/export/route.ts`
- Modify: `src/lib/backup/import-parser.ts`
- Modify: `src/lib/backup/import-writer/index.ts`（必要时增加 `pets.ts`）
- Modify: `src/__tests__/integration/data-backup.test.ts`

**Interfaces:** backup v31 包含宠物和流水；缺失字段视为空数组；跨账号导入映射到当前用户；稳定 ID 保证重复 merge 不复制日志。

- [ ] 扩展备份集成测试：宠物/历史导出还原、旧 v30 导入、跨账号 owner remap、重复 merge 去重。
- [ ] 运行测试确认当前实现缺少宠物数据时失败。
- [ ] 更新格式、导出查询、解析和导入写入，并保证导入后余额/maxPoints 与流水一致。
- [ ] 运行数据备份集成测试和 backup parser/format 单元测试。

### Task 7: APK 打包与文档

**Files:**
- Modify: `README.md`
- Modify: `README.en.md`
- Modify: `doc/INSTALL_PACKAGES.md`
- Modify: `scripts/package/*` 仅在需要补充资源校验时修改
- Verify: `packaging/android/app/build/outputs/apk/`

- [ ] 文档说明个人宠物、离线素材和备份导入导出行为，加入素材许可说明。
- [ ] 检查 Android `server.zip` 构建源包含 `public/pets/`，确认 APK 内资源可被服务端静态路由读取。
- [ ] 执行素材 manifest 校验、宠物相关单元/集成测试，以及全量 `npm run test:unit && npm run test:integration`。
- [ ] 构建单机 APK，记录 APK 路径、体积和至少一个内置素材路径验证结果。

### Task 8: 提交与推送准备

- [ ] 检查 `git diff --check`、测试结果、素材授权文件和 APK 构建结果。
- [ ] 按仓库要求运行 `python3 scripts/check-public-history.py main` 并启用 Git hooks。
- [ ] 形成按独立功能拆分的中文提交，提交包含源码、素材、许可和测试。
- [ ] 展示 `git status` 与拟推送的 commit/diff；等待用户对 GitHub push 确认后再推送。
