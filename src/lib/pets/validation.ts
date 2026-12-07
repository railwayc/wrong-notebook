import { z } from "zod";
import { PET_SPECIES_BY_ID } from "@/lib/pets/catalog";

export const createPetSchema = z.object({
    name: z.string().trim().min(1).max(32),
    species: z.string().refine((value) => PET_SPECIES_BY_ID.has(value)),
});

export const renamePetSchema = z.object({
    name: z.string().trim().min(1).max(32),
});

export const petPointSchema = z.object({
    delta: z.number().int().min(-10000).max(10000).refine((value) => value !== 0),
    reason: z.string().trim().min(1).max(120),
    category: z.string().trim().max(40).nullable().optional(),
    requestId: z.string().uuid(),
});
