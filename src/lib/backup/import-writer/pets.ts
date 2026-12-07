import { Prisma } from "@prisma/client";
import type { ImportContext } from "./types";

/** 同一宠物 ID 已存在时保留本地状态；新宠物及完整积分流水一起恢复。 */
export async function importPets(ctx: ImportContext): Promise<void> {
    for (const pet of ctx.normalized.pets) {
        const userId = ctx.importAll ? pet.raw.userId : ctx.user.id;
        const existing = await ctx.tx.pet.findFirst({
            where: { id: pet.raw.id, userId },
            select: { id: true },
        });
        if (existing) continue;

        const created = await ctx.tx.pet.create({
            data: {
                id: pet.raw.id,
                userId,
                name: pet.raw.name,
                species: pet.raw.species,
                points: pet.raw.points,
                maxPoints: pet.raw.maxPoints,
                ...(pet.createdAt ? { createdAt: pet.createdAt } : {}),
                ...(pet.updatedAt ? { updatedAt: pet.updatedAt } : {}),
            },
            select: { id: true },
        });
        ctx.stats.petsCreated += 1;

        for (const entry of pet.pointLogs) {
            try {
                await ctx.tx.petPointLog.create({
                    data: {
                        id: entry.raw.id,
                        petId: created.id,
                        delta: entry.raw.delta,
                        reason: entry.raw.reason,
                        category: entry.raw.category,
                        requestId: entry.raw.requestId,
                        ...(entry.createdAt ? { createdAt: entry.createdAt } : {}),
                    },
                });
            } catch (error) {
                if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") continue;
                throw error;
            }
        }
    }
}
