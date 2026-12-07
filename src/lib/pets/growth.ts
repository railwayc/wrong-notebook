export const PET_GROWTH_STAGES = [
    { key: "baby", threshold: 0 },
    { key: "growing", threshold: 20 },
    { key: "advanced", threshold: 60 },
    { key: "complete", threshold: 120 },
] as const;

export type PetGrowthStageKey = (typeof PET_GROWTH_STAGES)[number]["key"];

export interface PetGrowthProgress {
    stage: PetGrowthStageKey;
    stageIndex: number;
    currentThreshold: number;
    nextThreshold: number | null;
    progress: number;
}

export function getPetGrowthProgress(maxPoints: number): PetGrowthProgress {
    const points = Math.max(0, Math.floor(maxPoints));
    let stageIndex = 0;
    for (let index = 1; index < PET_GROWTH_STAGES.length; index += 1) {
        if (points < PET_GROWTH_STAGES[index].threshold) break;
        stageIndex = index;
    }

    const current = PET_GROWTH_STAGES[stageIndex];
    const next = PET_GROWTH_STAGES[stageIndex + 1];
    const progress = next
        ? Math.min(100, Math.floor(((points - current.threshold) / (next.threshold - current.threshold)) * 100))
        : 100;

    return {
        stage: current.key,
        stageIndex,
        currentThreshold: current.threshold,
        nextThreshold: next?.threshold ?? null,
        progress,
    };
}
