"use client";

import Image from "next/image";
import { useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { PET_CATEGORIES, PET_SPECIES, type PetCategory } from "@/lib/pets/catalog";

interface PetSpeciesPickerProps {
    selected: string;
    onSelect: (species: string) => void;
}

export function PetSpeciesPicker({ selected, onSelect }: PetSpeciesPickerProps) {
    const { t, language } = useLanguage();
    const [category, setCategory] = useState<PetCategory | "all">("all");
    const [query, setQuery] = useState("");
    const speciesList = PET_SPECIES.filter((species) => {
        const name = species.name[language].toLowerCase();
        return (category === "all" || species.category === category) && name.includes(query.trim().toLowerCase());
    });

    return (
        <div className="space-y-3">
            <label className="sr-only" htmlFor="pet-species-search">{t.petGrowth.searchSpecies}</label>
            <input
                id="pet-species-search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t.petGrowth.searchSpecies}
                className="h-10 w-full rounded-xl border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary/30"
            />
            <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={t.petGrowth.species}>
                <CategoryButton active={category === "all"} onClick={() => setCategory("all")}>
                    {t.petGrowth.categoryAll}
                </CategoryButton>
                {PET_CATEGORIES.map((item) => (
                    <CategoryButton key={item} active={category === item} onClick={() => setCategory(item)}>
                        {t.petGrowth.categories[item]}
                    </CategoryButton>
                ))}
            </div>
            <div className="grid max-h-[46vh] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
                {speciesList.map((species) => {
                    const active = selected === species.id;
                    return (
                        <button
                            type="button"
                            key={species.id}
                            onClick={() => onSelect(species.id)}
                            aria-pressed={active}
                            className={`flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl border p-2 text-center transition ${active ? "border-amber-500 bg-amber-50 shadow-sm" : "border-border bg-card hover:bg-muted/70"}`}
                        >
                            <Image src={species.asset} alt="" width={42} height={42} unoptimized className={`h-10 w-10 object-contain ${species.category === "pixel" ? "[image-rendering:pixelated]" : ""}`} />
                            <span className="line-clamp-1 text-xs font-medium">{species.name[language]}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

function CategoryButton({ active, children, onClick }: { active: boolean; children: React.ReactNode; onClick: () => void }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${active ? "bg-foreground text-background" : "bg-muted text-muted-foreground hover:text-foreground"}`}
        >
            {children}
        </button>
    );
}
