import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const catalog = JSON.parse(await fs.readFile(path.join(root, "src/lib/pets/catalog.json"), "utf8"));
const lock = JSON.parse(await fs.readFile(path.join(root, "scripts/assets/pets/checksums.json"), "utf8"));

if (catalog.source.commit !== lock.commit) {
    throw new Error("宠物素材目录与校验清单的 Twemoji 提交版本不一致");
}

const lockById = new Map(lock.assets.map((asset) => [asset.id, asset]));
if (lockById.size !== catalog.items.length) {
    throw new Error("宠物素材目录与 SHA-256 清单数量不一致");
}

for (const item of catalog.items) {
    const expected = lockById.get(item.id);
    if (!expected || expected.path !== path.relative(root, path.join(root, "public", item.asset.slice(1)))) {
        throw new Error(`宠物素材 ${item.id} 缺少匹配的校验项`);
    }
    const filename = path.join(root, expected.path);
    let content;
    try {
        content = await fs.readFile(filename);
    } catch (error) {
        if (error?.code !== "ENOENT") throw error;
        const folder = item.format === "png" ? "72x72" : "svg";
        const url = `https://raw.githubusercontent.com/jdecked/twemoji/${lock.commit}/assets/${folder}/${item.codepoint}.${item.format}`;
        const response = await fetch(url);
        if (!response.ok) throw new Error(`下载 ${item.id} 失败：HTTP ${response.status}`);
        content = Buffer.from(await response.arrayBuffer());
        await fs.mkdir(path.dirname(filename), { recursive: true });
        await fs.writeFile(filename, content, { flag: "wx" });
    }
    const digest = createHash("sha256").update(content).digest("hex");
    if (digest !== expected.sha256) throw new Error(`宠物素材 ${item.id} SHA-256 不匹配`);
}

console.log(`宠物素材校验完成：${catalog.items.length} 项，Twemoji ${lock.commit}`);
