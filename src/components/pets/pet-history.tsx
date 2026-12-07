"use client";

import { useLanguage } from "@/contexts/LanguageContext";
import type { PetPointLogRecord } from "@/lib/pets/types";

interface PetHistoryProps { entries: PetPointLogRecord[]; loading: boolean }

export function PetHistory({ entries, loading }: PetHistoryProps) {
    const { t, language } = useLanguage();
    return (
        <section className="rounded-[1.75rem] border bg-card p-4 shadow-sm sm:p-5">
            <header className="mb-4 flex items-center justify-between">
                <h2 className="font-bold">{t.petGrowth.history}</h2>
                <span className="text-xs text-muted-foreground">{entries.length}</span>
            </header>
            {loading ? <p className="py-6 text-center text-sm text-muted-foreground">{t.common.loading}</p> : entries.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">{t.petGrowth.noHistory}</p>
            ) : (
                <ol className="divide-y">
                    {entries.map((entry) => (
                        <li key={entry.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm ${entry.delta > 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`} aria-hidden="true">
                                {entry.delta > 0 ? "+" : "−"}
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-semibold">{entry.reason}</span>
                                <time className="text-xs text-muted-foreground" dateTime={entry.createdAt}>
                                    {new Intl.DateTimeFormat(language === "zh" ? "zh-CN" : "en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(entry.createdAt))}
                                </time>
                            </span>
                            <strong className={`tabular-nums ${entry.delta > 0 ? "text-emerald-700" : "text-rose-700"}`}>
                                {entry.delta > 0 ? "+" : ""}{entry.delta}
                            </strong>
                        </li>
                    ))}
                </ol>
            )}
        </section>
    );
}
