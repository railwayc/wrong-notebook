import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { withUser } from "@/lib/api-handler";
import type { AuthenticatedContext } from "@/lib/api-handler";
import { badRequest, conflict, internalError, notFound } from "@/lib/api-errors";
import { createLogger } from "@/lib/logger";
import { petPointSchema } from "@/lib/pets/validation";

const logger = createLogger("api:pets:points");
type RouteContext = { params: Promise<{ id: string }> };

export const GET = withUser<RouteContext>(async (req: Request, ctx: AuthenticatedContext & RouteContext) => {
    const { id } = await ctx.params;
    const url = new URL(req.url);
    const cursor = url.searchParams.get("cursor");
    const take = Math.min(100, Math.max(1, Number(url.searchParams.get("limit")) || 30));
    try {
        const pet = await prisma.pet.findFirst({ where: { id, userId: ctx.user.id }, select: { id: true } });
        if (!pet) return notFound("Pet not found");
        const logs = await prisma.petPointLog.findMany({
            where: { petId: id },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: take + 1,
            ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        });
        const hasMore = logs.length > take;
        if (hasMore) logs.pop();
        return NextResponse.json({ items: logs, nextCursor: hasMore ? logs.at(-1)?.id ?? null : null });
    } catch (error) {
        logger.error({ error }, "读取宠物积分记录失败");
        return internalError("Failed to fetch pet point history");
    }
});

export const POST = withUser<RouteContext>(async (req: Request, ctx: AuthenticatedContext & RouteContext) => {
    const { id } = await ctx.params;
    const parsed = petPointSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return badRequest("Invalid point operation");
    const { delta, reason, category, requestId } = parsed.data;

    try {
        const ownedPet = await prisma.pet.findFirst({ where: { id, userId: ctx.user.id }, select: { id: true } });
        if (!ownedPet) return notFound("Pet not found");
        const existing = await prisma.petPointLog.findUnique({ where: { requestId } });
        if (existing) {
            if (existing.petId !== id) return conflict("Request ID has already been used");
            return NextResponse.json({ log: existing, duplicate: true });
        }

        const result = await prisma.$transaction(async (tx) => {
            const pet = await tx.pet.findFirst({ where: { id, userId: ctx.user.id } });
            if (!pet) return { kind: "missing" as const };
            const points = pet.points + delta;
            if (points < 0) return { kind: "insufficient" as const };
            const log = await tx.petPointLog.create({
                data: { petId: id, delta, reason, category: category || null, requestId },
            });
            const updated = await tx.pet.update({
                where: { id },
                data: { points, maxPoints: Math.max(pet.maxPoints, points) },
            });
            return { kind: "saved" as const, pet: updated, log };
        }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

        if (result.kind === "missing") return notFound("Pet not found");
        if (result.kind === "insufficient") return badRequest("Pet points cannot be negative");
        return NextResponse.json({ pet: result.pet, log: result.log, duplicate: false }, { status: 201 });
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
            const existing = await prisma.petPointLog.findUnique({ where: { requestId } });
            if (existing?.petId === id) return NextResponse.json({ log: existing, duplicate: true });
            return conflict("Request ID has already been used");
        }
        logger.error({ error }, "修改宠物积分失败");
        return internalError("Failed to update pet points");
    }
});
