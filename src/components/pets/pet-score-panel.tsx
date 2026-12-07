"use client";

import { useState } from "react";
import { BookOpen, Heart, Minus, Plus, Shield, Sparkles } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type ShortcutId = keyof ReturnType<typeof useLanguage>["t"]["petGrowth"]["shortcuts"];
interface Shortcut { id: ShortcutId; delta: number; category: string; icon: string }
interface PendingScore { delta: number; reason: string; category: string | null; custom: boolean }
interface PetScorePanelProps { points: number; busy: boolean; onScore: (delta: number, reason: string, category: string | null) => Promise<boolean> }

const SHORTCUTS: Shortcut[] = [
    { id: "morningReading", delta: 1, category: "study", icon: "📖" },
    { id: "correctAnswer", delta: 2, category: "study", icon: "❔" },
    { id: "homeworkExcellent", delta: 3, category: "study", icon: "📝" },
    { id: "helpOthers", delta: 2, category: "behavior", icon: "🎤" },
    { id: "activeExercise", delta: 2, category: "health", icon: "💚" },
    { id: "completeTask", delta: 1, category: "other", icon: "✨" },
    { id: "late", delta: -1, category: "behavior", icon: "⏰" },
    { id: "phone", delta: -2, category: "behavior", icon: "📱" },
    { id: "stayUp", delta: -1, category: "health", icon: "😴" },
    { id: "missingHomework", delta: -2, category: "study", icon: "📋" },
    { id: "classRule", delta: -3, category: "behavior", icon: "⚠️" },
    { id: "careless", delta: -1, category: "other", icon: "🌀" },
];

const GROUPS = [
    { key: "all", icon: Sparkles },
    { key: "study", icon: BookOpen },
    { key: "behavior", icon: Shield },
    { key: "health", icon: Heart },
    { key: "other", icon: Plus },
] as const;

export function PetScorePanel({ points, busy, onScore }: PetScorePanelProps) {
    const { t } = useLanguage();
    const [group, setGroup] = useState<(typeof GROUPS)[number]["key"]>("all");
    const [direction, setDirection] = useState<1 | -1>(1);
    const [reason, setReason] = useState("");
    const [amount, setAmount] = useState(1);
    const [pendingScore, setPendingScore] = useState<PendingScore | null>(null);
    const choices = SHORTCUTS.filter((shortcut) => group === "all" || shortcut.category === group);
    const rewards = choices.filter((shortcut) => shortcut.delta > 0);
    const deductions = choices.filter((shortcut) => shortcut.delta < 0);

    const submitCustom = async () => {
        if (!reason.trim() || amount < 1 || (direction < 0 && amount > points)) return;
        setPendingScore({ delta: direction * amount, reason: reason.trim(), category: null, custom: true });
    };

    const confirmScore = async () => {
        if (!pendingScore) return;
        const saved = await onScore(pendingScore.delta, pendingScore.reason, pendingScore.category);
        if (!saved) return;
        if (pendingScore.custom) {
            setReason("");
            setAmount(1);
        }
        setPendingScore(null);
    };

    return (
        <section className="space-y-4 rounded-[1.75rem] border border-emerald-100 bg-white/80 p-4 shadow-sm dark:bg-card sm:p-5">
            <div className="flex items-center gap-2 text-lg font-bold text-emerald-800 dark:text-emerald-300">
                <Sparkles className="h-5 w-5" />{t.petGrowth.score}
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
                {GROUPS.map(({ key, icon: Icon }) => (
                    <button
                        type="button"
                        key={key}
                        onClick={() => setGroup(key)}
                        aria-pressed={group === key}
                        className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition ${group === key ? "bg-orange-500 text-white shadow-sm" : "border bg-card text-muted-foreground hover:bg-muted"}`}
                    >
                        <Icon className="h-4 w-4" />{key === "all" ? t.petGrowth.categoryAll : t.petGrowth.actions[key]}
                    </button>
                ))}
            </div>
            <div className="space-y-4">
                <CustomScoreCard direction={direction} points={points} reason={reason} amount={amount} setReason={setReason} setAmount={setAmount} busy={busy} onDirection={setDirection} onSubmit={submitCustom} />
                <ShortcutGroup title={t.petGrowth.addPoints} shortcuts={rewards} busy={busy} points={points} onScore={(delta, why, category) => setPendingScore({ delta, reason: why, category, custom: false })} />
                <ShortcutGroup title={t.petGrowth.deductPoints} shortcuts={deductions} busy={busy} points={points} onScore={(delta, why, category) => setPendingScore({ delta, reason: why, category, custom: false })} />
            </div>
            <Dialog open={pendingScore !== null} onOpenChange={(open) => { if (!open && !busy) setPendingScore(null); }}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t.petGrowth.confirmScoreTitle}</DialogTitle>
                        <DialogDescription>
                            {pendingScore && t.petGrowth.confirmScoreBody
                                .replace("{delta}", `${pendingScore.delta > 0 ? "+" : ""}${pendingScore.delta}`)
                                .replace("{reason}", pendingScore.reason)}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button type="button" variant="outline" disabled={busy} onClick={() => setPendingScore(null)}>{t.petGrowth.cancel}</Button>
                        <Button type="button" disabled={busy} onClick={() => void confirmScore()}>{t.petGrowth.confirm}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </section>
    );
}

function ShortcutGroup({ title, shortcuts, busy, points, onScore }: {
    title: string;
    shortcuts: Shortcut[];
    busy: boolean;
    points: number;
    onScore: (delta: number, reason: string, category: string | null) => void;
}) {
    const { t } = useLanguage();
    if (shortcuts.length === 0) return null;
    const positive = shortcuts[0].delta > 0;
    return (
        <section className={`space-y-2 rounded-2xl border p-3 ${positive ? "border-emerald-100 bg-emerald-50/35" : "border-rose-100 bg-rose-50/35"}`}>
            <h3 className={`font-bold ${positive ? "text-emerald-800" : "text-rose-700"}`}>{positive ? <Plus className="mr-1 inline h-4 w-4" /> : <Shield className="mr-1 inline h-4 w-4" />}{title}</h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {shortcuts.map((shortcut) => {
                    const disabled = busy || (!positive && points < Math.abs(shortcut.delta));
                    return (
                        <button
                            type="button"
                            key={shortcut.id}
                            disabled={disabled}
                            onClick={() => void onScore(shortcut.delta, t.petGrowth.shortcuts[shortcut.id], shortcut.category)}
                            className={`flex min-h-24 flex-col items-center justify-center gap-1.5 rounded-xl border bg-white/80 px-2 py-2 text-center transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40 ${positive ? "border-emerald-100 hover:border-emerald-300" : "border-rose-100 hover:border-rose-300"}`}
                        >
                            <span className="text-xl" aria-hidden="true">{shortcut.icon}</span>
                            <span className="text-xs font-semibold leading-tight">{t.petGrowth.shortcuts[shortcut.id]}</span>
                            <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${positive ? "bg-amber-50 text-amber-700" : "bg-rose-100 text-rose-700"}`}>{shortcut.delta > 0 ? "+" : ""}{shortcut.delta}</span>
                        </button>
                    );
                })}
            </div>
        </section>
    );
}

function CustomScoreCard({ direction, points, reason, amount, setReason, setAmount, busy, onDirection, onSubmit }: {
    direction: 1 | -1;
    points: number;
    reason: string;
    amount: number;
    setReason: (value: string) => void;
    setAmount: (value: number) => void;
    busy: boolean;
    onDirection: (value: 1 | -1) => void;
    onSubmit: () => Promise<void>;
}) {
    const { t } = useLanguage();
    const positive = direction > 0;
    return (
        <div className={`flex flex-col gap-3 rounded-2xl border border-dashed p-3 ${positive ? "border-emerald-200 bg-emerald-50/30" : "border-rose-200 bg-rose-50/30"}`}>
            <div className="flex items-center justify-between gap-2">
                <span className={`flex items-center gap-2 font-bold ${positive ? "text-emerald-800" : "text-rose-700"}`}>
                    {positive ? <Plus className="h-5 w-5" /> : <Minus className="h-5 w-5" />}
                    {positive ? t.petGrowth.customAdd : t.petGrowth.customDeduct}
                </span>
                <div className="flex rounded-full bg-background p-1">
                    <button type="button" onClick={() => onDirection(1)} aria-label={t.petGrowth.addPoints} aria-pressed={positive} className={`rounded-full p-1.5 ${positive ? "bg-emerald-100 text-emerald-800" : "text-muted-foreground"}`}><Plus className="h-4 w-4" /></button>
                    <button type="button" onClick={() => onDirection(-1)} aria-label={t.petGrowth.deductPoints} aria-pressed={!positive} className={`rounded-full p-1.5 ${!positive ? "bg-rose-100 text-rose-700" : "text-muted-foreground"}`}><Minus className="h-4 w-4" /></button>
                </div>
            </div>
            <Input value={reason} onChange={(event) => setReason(event.target.value)} placeholder={t.petGrowth.reasonPlaceholder} maxLength={120} aria-label={t.petGrowth.reasonPlaceholder} />
            <div className="grid grid-cols-[44px_1fr_44px] gap-2">
                <Button type="button" variant="outline" aria-label="-" onClick={() => setAmount(Math.max(1, amount - 1))}>−</Button>
                <Input type="number" inputMode="numeric" min={1} max={10000} value={amount} onChange={(event) => setAmount(Math.max(1, Math.min(10000, Number(event.target.value) || 1)))} aria-label={t.petGrowth.amount} className="text-center text-lg font-bold" />
                <Button type="button" variant="outline" aria-label="+" onClick={() => setAmount(Math.min(10000, amount + 1))}>+</Button>
            </div>
            <Button type="button" disabled={busy || !reason.trim() || (!positive && amount > points)} onClick={() => void onSubmit()} className={positive ? "bg-emerald-600 text-white hover:bg-emerald-700" : "bg-rose-600 text-white hover:bg-rose-700"}>
                {t.petGrowth.submit}
            </Button>
        </div>
    );
}
