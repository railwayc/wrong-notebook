"use client";

import Image from "next/image";
import { useState } from "react";
import { Plus } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PetSpeciesPicker } from "@/components/pets/pet-species-picker";
import { PET_SPECIES_BY_ID } from "@/lib/pets/catalog";
import type { PetRecord } from "@/lib/pets/types";

interface PetCreateDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCreated: (pet: PetRecord) => void;
}

export function PetCreateDialog({ open, onOpenChange, onCreated }: PetCreateDialogProps) {
    const { t, language } = useLanguage();
    const [name, setName] = useState("");
    const [speciesId, setSpeciesId] = useState("cat");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const selectedSpecies = PET_SPECIES_BY_ID.get(speciesId)!;

    const create = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setBusy(true);
        setError("");
        try {
            const response = await fetch("/api/pets", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, species: speciesId }),
            });
            if (!response.ok) throw new Error("create");
            const pet = await response.json() as PetRecord;
            onCreated(pet);
            setName("");
            onOpenChange(false);
        } catch {
            setError(t.petGrowth.requestFailed);
        } finally {
            setBusy(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogTrigger asChild>
                <Button className="shrink-0 rounded-full bg-orange-500 px-4 text-white shadow-sm hover:bg-orange-600"><Plus className="h-4 w-4" /><span className="hidden sm:inline">{t.petGrowth.addPet}</span></Button>
            </DialogTrigger>
            <DialogContent className="max-h-[92vh] overflow-y-auto rounded-[1.75rem] sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>{t.petGrowth.createTitle}</DialogTitle>
                    <DialogDescription>{t.petGrowth.emptyHint}</DialogDescription>
                </DialogHeader>
                <form onSubmit={create} className="space-y-4">
                    <label className="block space-y-2 text-sm font-semibold">
                        <span>{t.petGrowth.petName}</span>
                        <Input value={name} onChange={(event) => setName(event.target.value)} placeholder={t.petGrowth.namePlaceholder} maxLength={32} required />
                    </label>
                    <div className="flex items-center gap-3 rounded-2xl bg-amber-50/60 p-3">
                        <Image src={selectedSpecies.asset} alt="" width={48} height={48} unoptimized className={`h-12 w-12 object-contain ${selectedSpecies.category === "pixel" ? "[image-rendering:pixelated]" : ""}`} />
                        <div><strong>{selectedSpecies.name[language]}</strong><p className="text-xs text-muted-foreground">{t.petGrowth.categories[selectedSpecies.category]}</p></div>
                    </div>
                    <PetSpeciesPicker selected={speciesId} onSelect={setSpeciesId} />
                    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                    <Button type="submit" disabled={busy || !name.trim()} className="w-full rounded-xl bg-orange-500 text-white hover:bg-orange-600">{busy ? t.common.loading : t.petGrowth.addPet}</Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}
