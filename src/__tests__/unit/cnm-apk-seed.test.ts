import { describe, expect, it } from "vitest";
import { convertCnmQuestion, CNM_DATA_COMMIT } from "../../../scripts/seed-cnm-apk";

describe("CNM APK seed conversion", () => {
    it("maps a source question into a tagged notebook bank question", () => {
        const converted = convertCnmQuestion({
            id: "cnm_p001_q1",
            topicId: "cnm_p001",
            prompt: "3 的后面一个数是几？",
            type: "numeric",
            difficulty: "basic",
            answer: "4",
            explanation: "从 1 往后数，3 的后面是 4。",
        }, {
            id: "cnm_p001",
            name: "数的顺序",
            grade: 1,
            semester: "上",
            chapter: "一年级上册 第一单元",
        });

        expect(converted).toMatchObject({
            externalId: "cnm_p001_q1",
            stage: "primary",
            subjectKey: "math",
            grade: 1,
            semester: "上",
            questionType: "calculation",
            difficultyStars: 1,
            text: "3 的后面一个数是几？",
            answer: "4",
            analysis: "从 1 往后数，3 的后面是 4。",
            knowledgePoints: ["数的顺序"],
            source: "cn-math-taxonomy@94db63c",
        });
    });

    it("maps high-school volume grades to the supported high-school range", () => {
        const converted = convertCnmQuestion({
            id: "cnm_h001_q1",
            topicId: "cnm_h001",
            prompt: "求集合的子集",
            type: "choice",
            difficulty: "standard",
            choices: [{ key: "A", text: "2" }],
            answer: "A",
            explanation: "解析",
        }, {
            id: "cnm_h001",
            name: "集合",
            grade: 13,
            semester: "上",
            chapter: "高一 第一章 集合",
        });

        expect(converted).toMatchObject({
            stage: "senior_high",
            grade: 10,
            material: "教材册次：高一 第一章 集合",
            optionsJson: JSON.stringify({ A: "2" }),
            questionType: "single_choice",
            difficultyStars: 3,
        });
    });

    it("pins the upstream snapshot", () => {
        expect(CNM_DATA_COMMIT).toBe("94db63c936a540c15bda906c5502ed3bcc14649b");
    });
});
