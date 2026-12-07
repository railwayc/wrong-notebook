import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withUser } from "@/lib/api-handler";
import type { AuthenticatedContext } from "@/lib/api-handler";
import { badRequest, internalError } from "@/lib/api-errors";
import { createLogger } from "@/lib/logger";
import { createPetSchema } from "@/lib/pets/validation";
import { PET_SPECIES_BY_ID } from "@/lib/pets/catalog";

const logger = createLogger("api:pets");

export const GET = withUser(async (_req: Request, { user }: AuthenticatedContext) => {
    try {
        const pets = await prisma.pet.findMany({
            where: { userId: user.id },
            orderBy: { createdAt: "asc" },
            include: { _count: { select: { pointLogs: true } } },
        });
        return NextResponse.json(pets);
    } catch (error) {
        logger.error({ error }, "读取宠物失败");
        return internalError("Failed to fetch pets");
    }
});

export const POST = withUser(async (req: Request, { user }: AuthenticatedContext) => {
    const parsed = createPetSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return badRequest("Invalid pet name or species");
    if (!PET_SPECIES_BY_ID.has(parsed.data.species)) return badRequest("Unknown pet species");

    try {
        const pet = await prisma.pet.create({
            data: { userId: user.id, name: parsed.data.name, species: parsed.data.species },
        });
        return NextResponse.json(pet, { status: 201 });
    } catch (error) {
        logger.error({ error }, "创建宠物失败");
        return internalError("Failed to create pet");
    }
});
