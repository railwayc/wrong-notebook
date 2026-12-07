"use client";

import { useEffect, useState } from "react";
import { Heart, PawPrint, Plus } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PetCreateDialog } from "@/components/pets/pet-create-dialog";
import { PetHistory } from "@/components/pets/pet-history";
import { PetProfileCard } from "@/components/pets/pet-profile-card";
import { PetScorePanel } from "@/components/pets/pet-score-panel";
import { PetShelf } from "@/components/pets/pet-shelf";
import { PET_SPECIES_BY_ID } from "@/lib/pets/catalog";
import { getPetGrowthProgress } from "@/lib/pets/growth";
import type { PetPointLogRecord, PetRecord } from "@/lib/pets/types";

export function PetDashboard() {
    const { t } = useLanguage();
    const [pets, setPets] = useState<PetRecord[]>([]);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [historyState, setHistoryState] = useState<{ petId: string; items: PetPointLogRecord[] } | null>(null);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingName, setEditingName] = useState(false);
    const [newName, setNewName] = useState("");
    const [feedback, setFeedback] = useState("");
    const selected = pets.find((pet) => pet.id === selectedId) ?? pets[0] ?? null;
    const species = selected ? PET_SPECIES_BY_ID.get(selected.species) : null;
    const growth = selected ? getPetGrowthProgress(selected.maxPoints) : null;
    const history = selected && historyState?.petId === selected.id ? historyState.items : [];
    const historyLoading = Boolean(selected && historyState?.petId !== selected.id);

    useEffect(() => {
        let cancelled = false;
        fetch("/api/pets")
            .then(async (response) => {
                if (!response.ok) throw new Error("pets");
                return await response.json() as PetRecord[];
            })
            .then((result) => {
                if (cancelled) return;
                setPets(result);
                setSelectedId(result[0]?.id ?? null);
            })
            .catch(() => { if (!cancelled) setFeedback(t.petGrowth.requestFailed); })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, [t.petGrowth.requestFailed]);

    const historyPetId = selected?.id;
    useEffect(() => {
        if (!historyPetId) return;
        let cancelled = false;
        fetch(`/api/pets/${historyPetId}/points?limit=30`)
            .then(async (response) => {
                if (!response.ok) throw new Error("history");
                return await response.json() as { items: PetPointLogRecord[] };
            })
            .then((result) => { if (!cancelled) setHistoryState({ petId: historyPetId, items: result.items }); })
            .catch(() => {
                if (cancelled) return;
                setHistoryState({ petId: historyPetId, items: [] });
                setFeedback(t.petGrowth.requestFailed);
            });
        return () => { cancelled = true; };
    }, [historyPetId, t.petGrowth.requestFailed]);

    const onCreated = (pet: PetRecord) => {
        setPets((current) => [...current, pet]);
        setSelectedId(pet.id);
        setHistoryState(null);
        setFeedback(t.petGrowth.created);
    };

    const recordScore = async (delta: number, reason: string, category: string | null): Promise<boolean> => {
        if (!selected) return false;
        setBusy(true);
        setFeedback("");
        try {
            const response = await fetch(`/api/pets/${selected.id}/points`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ delta, reason, category, requestId: crypto.randomUUID() }),
            });
            if (!response.ok) throw new Error("score");
            const result = await response.json() as { pet?: PetRecord; log?: PetPointLogRecord };
            if (result.pet) setPets((current) => current.map((pet) => pet.id === result.pet?.id ? result.pet : pet));
            if (result.log) setHistoryState((current) => ({
                petId: selected.id,
                items: [result.log!, ...(current?.petId === selected.id ? current.items : [])].slice(0, 30),
            }));
            setFeedback(t.petGrowth.saved);
            return true;
        } catch {
            setFeedback(t.petGrowth.requestFailed);
            return false;
        } finally {
            setBusy(false);
        }
    };

    const saveName = async () => {
        if (!selected || !newName.trim()) return;
        setBusy(true);
        try {
            const response = await fetch(`/api/pets/${selected.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: newName }),
            });
            if (!response.ok) throw new Error("rename");
            const updated = await response.json() as PetRecord;
            setPets((current) => current.map((pet) => pet.id === updated.id ? updated : pet));
            setEditingName(false);
            setFeedback(t.petGrowth.saved);
        } catch {
            setFeedback(t.petGrowth.requestFailed);
        } finally {
            setBusy(false);
        }
    };

    const deleteSelected = async () => {
        if (!selected || !window.confirm(t.petGrowth.deleteConfirm.replace("{name}", selected.name))) return;
        setBusy(true);
        try {
            const response = await fetch(`/api/pets/${selected.id}`, { method: "DELETE" });
            if (!response.ok) throw new Error("delete");
            const remaining = pets.filter((pet) => pet.id !== selected.id);
            setPets(remaining);
            setSelectedId(remaining[0]?.id ?? null);
            setHistoryState(null);
        } catch {
            setFeedback(t.petGrowth.requestFailed);
        } finally {
            setBusy(false);
        }
    };

    if (loading) return <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-muted-foreground">{t.petGrowth.loading}</div>;

    return (
        <main className="relative mx-auto min-h-[calc(100vh-4rem)] max-w-5xl overflow-hidden px-4 pb-24 pt-7 sm:px-8 sm:pt-10">
            <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-amber-100/65 blur-3xl dark:bg-amber-900/10" />
            <div aria-hidden="true" className="pointer-events-none absolute -left-28 top-[34rem] h-72 w-72 rounded-full bg-emerald-100/50 blur-3xl dark:bg-emerald-900/10" />
            <header className="relative mb-7 flex items-end justify-between gap-4">
                <div>
                    <p className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-300">
                        <PawPrint className="h-4 w-4" />{t.petGrowth.title}
                    </p>
                    <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{t.petGrowth.subtitle}</h1>
                </div>
                <PetCreateDialog open={dialogOpen} onOpenChange={setDialogOpen} onCreated={onCreated} />
            </header>

            {pets.length === 0 ? (
                <Card className="relative mx-auto max-w-xl items-center gap-4 border-amber-100 bg-gradient-to-br from-white via-amber-50/70 to-emerald-50/50 px-6 py-12 text-center shadow-sm">
                    <span className="flex h-16 w-16 items-center justify-center rounded-[1.4rem] bg-amber-100 text-amber-700"><Heart className="h-8 w-8" /></span>
                    <h2 className="text-xl font-bold">{t.petGrowth.emptyTitle}</h2>
                    <p className="max-w-xs text-sm text-muted-foreground">{t.petGrowth.emptyHint}</p>
                    <Button className="mt-2 rounded-full bg-orange-500 px-6 text-white hover:bg-orange-600" onClick={() => setDialogOpen(true)}>
                        <Plus className="h-4 w-4" />{t.petGrowth.addPet}
                    </Button>
                </Card>
            ) : selected && species && growth ? (
                <div className="relative space-y-5">
                    <PetShelf pets={pets} selectedId={selected.id} onSelect={setSelectedId} onAdd={() => setDialogOpen(true)} />
                    <PetProfileCard
                        pet={selected}
                        species={species}
                        growth={growth}
                        editingName={editingName}
                        newName={newName}
                        busy={busy}
                        onNewNameChange={setNewName}
                        onStartRename={() => { setNewName(selected.name); setEditingName(true); }}
                        onCancelRename={() => setEditingName(false)}
                        onSaveName={() => void saveName()}
                        onDelete={() => void deleteSelected()}
                    />
                    <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
                        <PetScorePanel points={selected.points} busy={busy} onScore={recordScore} />
                        <PetHistory entries={history} loading={historyLoading} />
                    </div>
                </div>
            ) : null}
            {feedback && <p role="status" className="relative mt-4 text-center text-sm font-medium text-muted-foreground">{feedback}</p>}
            <p className="relative mt-8 text-center text-xs text-muted-foreground">{t.petGrowth.attribution} <a href="/pets/THIRD_PARTY_NOTICES.md" target="_blank" rel="noreferrer" className="underline underline-offset-2">{t.petGrowth.licenseDetails}</a></p>
        </main>
    );
}
