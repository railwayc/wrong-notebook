"use client";

import Image from "next/image";
import { ChevronRight, Plus } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { PET_SPECIES_BY_ID } from "@/lib/pets/catalog";
import type { PetRecord } from "@/lib/pets/types";

interface PetShelfProps { pets: PetRecord[]; selectedId: string; onSelect: (id: string) => void; onAdd: () => void }

export function PetShelf({ pets, selectedId, onSelect, onAdd }: PetShelfProps) {
    const { t, language } = useLanguage();
    return (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {pets.map((pet) => {
                const species = PET_SPECIES_BY_ID.get(pet.species);
                if (!species) return null;
                const active = pet.id === selectedId;
                return (
                    <button type="button" key={pet.id} onClick={() => onSelect(pet.id)} aria-current={active ? "true" : undefined} className={`flex shrink-0 items-center gap-2 rounded-2xl border px-2.5 py-2 text-left transition ${active ? "border-orange-300 bg-orange-50 shadow-sm" : "bg-card hover:bg-muted"}`}>
                        <Image src={species.asset} alt="" width={34} height={34} unoptimized className={`h-8 w-8 object-contain ${species.category === "pixel" ? "[image-rendering:pixelated]" : ""}`} />
                        <span className="max-w-24 truncate text-sm font-semibold">{pet.name || species.name[language]}</span>
                        {active && <ChevronRight className="h-4 w-4 text-orange-500" />}
                    </button>
                );
            })}
            <button type="button" onClick={onAdd} aria-label={t.petGrowth.addPet} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-dashed border-emerald-300 bg-emerald-50/50 text-emerald-700 hover:bg-emerald-100"><Plus className="h-5 w-5" /></button>
        </div>
    );
}
