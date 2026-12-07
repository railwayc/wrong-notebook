import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withUser } from "@/lib/api-handler";
import type { AuthenticatedContext } from "@/lib/api-handler";
import { badRequest, internalError, notFound } from "@/lib/api-errors";
import { createLogger } from "@/lib/logger";
import { renamePetSchema } from "@/lib/pets/validation";

const logger = createLogger("api:pets:id");
type RouteContext = { params: Promise<{ id: string }> };

export const PATCH = withUser<RouteContext>(async (req: Request, ctx: AuthenticatedContext & RouteContext) => {
    const { id } = await ctx.params;
    const parsed = renamePetSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return badRequest("Invalid pet name");
    try {
        const result = await prisma.pet.updateMany({
            where: { id, userId: ctx.user.id },
            data: { name: parsed.data.name },
        });
        if (result.count === 0) return notFound("Pet not found");
        const pet = await prisma.pet.findUnique({ where: { id } });
        return NextResponse.json(pet);
    } catch (error) {
        logger.error({ error }, "修改宠物名称失败");
        return internalError("Failed to update pet");
    }
});

export const DELETE = withUser<RouteContext>(async (_req: Request, ctx: AuthenticatedContext & RouteContext) => {
    const { id } = await ctx.params;
    try {
        const result = await prisma.pet.deleteMany({ where: { id, userId: ctx.user.id } });
        if (result.count === 0) return notFound("Pet not found");
        return NextResponse.json({ success: true });
    } catch (error) {
        logger.error({ error }, "删除宠物失败");
        return internalError("Failed to delete pet");
    }
});
