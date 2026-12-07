import rawCatalog from "@/lib/pets/catalog.json";

export const PET_CATEGORIES = ["mythical", "animal", "toon", "pixel"] as const;

export type PetCategory = (typeof PET_CATEGORIES)[number];

export interface PetSpecies {
    id: string;
    name: { zh: string; en: string };
    category: PetCategory;
    emoji: string;
    format: "svg" | "png";
    codepoint: string;
    asset: string;
}

export const PET_SPECIES = rawCatalog.items as PetSpecies[];
export const PET_SPECIES_BY_ID = new Map(PET_SPECIES.map((species) => [species.id, species]));

export function isPetSpecies(value: unknown): value is PetSpecies["id"] {
    return typeof value === "string" && PET_SPECIES_BY_ID.has(value);
}
