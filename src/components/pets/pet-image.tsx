"use client";

import Image from "next/image";
import { useLanguage } from "@/contexts/LanguageContext";
import type { PetSpecies } from "@/lib/pets/catalog";
import type { PetGrowthStageKey } from "@/lib/pets/growth";

interface PetImageProps {
    species: PetSpecies;
    stage: PetGrowthStageKey;
    size?: number;
    className?: string;
}

export function PetImage({ species, stage, size = 96, className = "" }: PetImageProps) {
    const { language } = useLanguage();
    return (
        <span
            className={`relative inline-flex shrink-0 items-center justify-center rounded-[1.4rem] bg-white/80 p-3 shadow-sm ring-1 ring-black/5 ${stage === "complete" ? "shadow-amber-200 ring-amber-300" : ""} ${className}`}
            style={{ width: size, height: size }}
        >
            <Image
                src={species.asset}
                alt={species.name[language]}
                width={size - 24}
                height={size - 24}
                unoptimized
                className={`h-full w-full object-contain ${species.category === "pixel" ? "[image-rendering:pixelated]" : ""} ${stage === "baby" ? "scale-75" : stage === "advanced" ? "scale-105" : stage === "complete" ? "scale-110 drop-shadow-[0_4px_5px_rgba(245,158,11,0.28)]" : ""}`}
            />
            {stage === "complete" && <span aria-hidden="true" className="absolute -right-1 -top-1 text-lg">✦</span>}
        </span>
    );
}
