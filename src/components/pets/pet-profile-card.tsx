"use client";

import { Check, Pencil, Trash2 } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { PetImage } from "@/components/pets/pet-image";
import type { PetGrowthProgress } from "@/lib/pets/growth";
import type { PetSpecies } from "@/lib/pets/catalog";
import type { PetRecord } from "@/lib/pets/types";

interface PetProfileCardProps {
    pet: PetRecord;
    species: PetSpecies;
    growth: PetGrowthProgress;
    editingName: boolean;
    newName: string;
    busy: boolean;
    onNewNameChange: (name: string) => void;
    onStartRename: () => void;
    onCancelRename: () => void;
    onSaveName: () => void;
    onDelete: () => void;
}

export function PetProfileCard({ pet, species, growth, editingName, newName, busy, onNewNameChange, onStartRename, onCancelRename, onSaveName, onDelete }: PetProfileCardProps) {
    const { t, language } = useLanguage();
    return (
        <section className="rounded-[2rem] border border-amber-100 bg-gradient-to-br from-white via-orange-50/50 to-amber-50/70 p-4 shadow-[0_12px_45px_rgba(105,72,25,0.08)] dark:from-card dark:via-card dark:to-amber-950/10 sm:p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                <PetImage species={species} stage={growth.stage} size={120} className="self-center sm:self-auto" />
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        {editingName ? (
                            <div className="flex w-full gap-2 sm:max-w-sm">
                                <Input autoFocus value={newName} maxLength={32} onChange={(event) => onNewNameChange(event.target.value)} aria-label={t.petGrowth.petName} />
                                <Button size="icon" onClick={onSaveName} disabled={busy || !newName.trim()} aria-label={t.common.save}><Check /></Button>
                                <Button size="icon" variant="outline" onClick={onCancelRename} aria-label={t.common.cancel}>×</Button>
                            </div>
                        ) : (
                            <>
                                <h2 className="max-w-full truncate text-2xl font-black">{pet.name}</h2>
                                <Button variant="ghost" size="icon-sm" onClick={onStartRename} aria-label={t.petGrowth.rename}><Pencil className="h-4 w-4" /></Button>
                            </>
                        )}
                        <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-sm font-bold text-amber-800">Lv.{growth.stageIndex + 1} · {t.petGrowth.stages[growth.stage]}</span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{species.name[language]}</p>
                    <div className="mt-4 grid max-w-lg grid-cols-2 gap-2">
                        <StatChip label={t.petGrowth.points} value={pet.points} icon="⭐" />
                        <StatChip label={t.petGrowth.maxPoints} value={pet.maxPoints} icon="🏅" />
                    </div>
                    <div className="mt-4 max-w-lg">
                        <div className="mb-2 flex justify-between gap-2 text-xs font-semibold text-muted-foreground">
                            <span>{t.petGrowth.stage}</span>
                            <span className="text-right">{growth.nextThreshold === null ? t.petGrowth.completeHint : t.petGrowth.nextStage.replace("{points}", String(growth.nextThreshold - pet.maxPoints))}</span>
                        </div>
                        <Progress value={growth.progress} className="h-2.5 bg-amber-100 [&>div]:bg-gradient-to-r [&>div]:from-emerald-400 [&>div]:to-amber-400" />
                    </div>
                </div>
                <Button variant="ghost" size="icon" disabled={busy} onClick={onDelete} aria-label={t.petGrowth.delete} className="self-end text-muted-foreground hover:text-rose-600 sm:self-start"><Trash2 className="h-4 w-4" /></Button>
            </div>
        </section>
    );
}

function StatChip({ label, value, icon }: { label: string; value: number; icon: string }) {
    return <div className="flex items-center gap-2 rounded-full border border-amber-200/80 bg-white/75 px-3 py-2 text-sm">
        <span aria-hidden="true">{icon}</span><span className="text-muted-foreground">{label}</span><strong className="tabular-nums">{value}</strong>
    </div>;
}
