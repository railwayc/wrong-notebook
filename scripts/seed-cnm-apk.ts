/** 将固定版本的 cn-math-taxonomy 数据导入 APK 本地题库。 */
import { PrismaClient } from '@prisma/client';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { cnmTopicsSchema, importCnmTopics } from '../src/lib/tags/seed/cnm-tags';

export const CNM_DATA_COMMIT = '94db63c936a540c15bda906c5502ed3bcc14649b';
const SOURCE = `cn-math-taxonomy@${CNM_DATA_COMMIT.slice(0, 7)}`;

interface CnmTopic {
    id: string;
    name: string;
    grade: number;
    semester?: string;
    chapter?: string;
    subject?: string;
}

interface CnmQuestion {
    id: string;
    topicId: string;
    prompt: string;
    type: string;
    difficulty: string;
    answer?: string;
    explanation?: string;
    choices?: Array<{ key: string; text: string }>;
    figure?: string;
}

const SUBJECT_MAP: Record<string, string> = {
    math: 'math', chinese: 'chinese', english: 'english', science: 'science',
    physics: 'physics', chemistry: 'chemistry', biology: 'biology',
    history: 'history', geography: 'geography', morality: 'politics', politics: 'politics',
};
const DIFFICULTY: Record<string, number> = { basic: 1, standard: 3, challenge: 4, advanced: 5 };

export function convertCnmQuestion(question: CnmQuestion, topic: CnmTopic) {
    const sourceGrade = topic.grade;
    const stage = sourceGrade <= 6 ? 'primary' : sourceGrade <= 9 ? 'junior_high' : 'senior_high';
    const volume = topic.chapter?.trim().split(/\s+/)[0] ?? '';
    const seniorVolumeGrade = /^高一$/.test(volume) ? 10 : /^高二$/.test(volume) ? 11 : /^高三$/.test(volume) ? 12 : null;
    const grade = sourceGrade <= 6 ? sourceGrade : sourceGrade <= 9 ? sourceGrade - 6
        : seniorVolumeGrade ?? Math.min(sourceGrade - 9, 3) + 9;
    const choices = question.choices?.reduce<Record<string, string>>((result, choice) => {
        result[choice.key] = choice.text;
        return result;
    }, {});
    const type = question.type === 'choice' ? 'single_choice'
        : question.type === 'numeric' ? 'calculation'
            : question.type === 'short' || question.type === 'self' ? 'solution' : 'other';
    const difficultyStars = DIFFICULTY[question.difficulty] ?? 3;
    const material = sourceGrade >= 13 && topic.chapter ? `教材册次：${topic.chapter}` : null;
    return {
        externalId: question.id,
        stage,
        subjectKey: SUBJECT_MAP[topic.subject ?? 'math'] ?? 'math',
        grade,
        semester: topic.semester ?? null,
        questionType: type,
        difficultyStars,
        text: question.prompt,
        material,
        optionsJson: choices && Object.keys(choices).length ? JSON.stringify(choices) : null,
        answer: question.answer ?? null,
        analysis: question.explanation ?? null,
        knowledgePoints: [topic.name],
        source: SOURCE,
        figureSvg: question.figure ?? null,
    };
}

async function main() {
    const dataDir = process.argv[2] || path.join(__dirname, 'data');
    const topics = JSON.parse(fs.readFileSync(path.join(dataDir, 'topics.json'), 'utf8')) as CnmTopic[];
    const questions = JSON.parse(fs.readFileSync(path.join(dataDir, 'questions.json'), 'utf8')) as CnmQuestion[];
    const topicById = new Map(topics.map((topic) => [topic.id, topic]));
    const prisma = new PrismaClient();
    try {
        await importCnmTopics(prisma, cnmTopicsSchema.parse(topics));
        const groups = new Map<string, ReturnType<typeof convertCnmQuestion>[]>();
        for (const question of questions) {
            const topic = topicById.get(question.topicId);
            if (!topic || !question.id || !question.prompt?.trim()) continue;
            const converted = convertCnmQuestion(question, topic);
            const key = `${converted.stage}|${converted.subjectKey}`;
            groups.set(key, [...(groups.get(key) ?? []), converted]);
        }
        for (const [key, group] of groups) {
            const [stage, subject] = key.split('|');
            const bankName = `CNM 课标题库 - ${stage} - ${subject}`;
            const bank = await prisma.questionBank.findFirst({ where: { name: bankName }, select: { id: true } })
                ?? await prisma.questionBank.create({
                    data: {
                        name: bankName,
                        description: `${stage} ${subject} 知识点配套练习，共 ${group.length} 题。上游为 AI 生成内容，未经过教师逐题审核。`,
                        stage,
                        subjectKey: subject,
                        gradeRange: JSON.stringify([...new Set(group.map((question) => question.grade))].sort()),
                        source: 'cn-math-taxonomy',
                        sourceUrl: `https://github.com/xiaoyang111222/cn-math-taxonomy/tree/${CNM_DATA_COMMIT}`,
                        license: 'CC BY-NC 4.0',
                        formatVersion: 1,
                        questionCount: group.length,
                    },
                    select: { id: true },
                });
            const batchSize = 500;
            for (let offset = 0; offset < group.length; offset += batchSize) {
                const batch = group.slice(offset, offset + batchSize);
                const existing = await prisma.bankQuestion.findMany({
                    where: { bankId: bank.id, externalId: { in: batch.map((question) => question.externalId).filter((id): id is string => Boolean(id)) } },
                    select: { externalId: true },
                });
                const existingIds = new Set(existing.map((item) => item.externalId));
                const data = batch.filter((question) => !existingIds.has(question.externalId)).map((question) => ({
                    bankId: bank.id,
                    ...question,
                    knowledgePoints: JSON.stringify(question.knowledgePoints),
                }));
                if (data.length) await prisma.bankQuestion.createMany({ data });
            }
            await prisma.questionBank.update({
                where: { id: bank.id },
                data: {
                    questionCount: await prisma.bankQuestion.count({ where: { bankId: bank.id } }),
                    description: `${stage} ${subject} 知识点配套练习，共 ${group.length} 题。上游为 AI 生成内容，未经过教师逐题审核。`,
                },
            });
        }
        console.log(`CNM APK 题库同步完成：${questions.length} 道题，${topics.length} 个知识点`);
    } finally {
        await prisma.$disconnect();
    }
}

if (require.main === module) {
    main().catch((error: unknown) => {
        console.error('CNM APK 题库同步失败:', error);
        process.exitCode = 1;
    });
}
