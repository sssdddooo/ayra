"use client";

import { useMemo, useState } from "react";
import { capitalTrajectory } from "@/lib/finance";
import { shortDate } from "@/lib/date";
import { fromMinor, toMinor } from "@/lib/money";
import type { State } from "@/lib/store";
import { Money } from "@/components/ui/money";

const periods = [7, 30, 90] as const;

export function CapitalTrajectory({ s, today, ready }: { s: State; today: string; ready: boolean }) {
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const points = useMemo(() => ready ? capitalTrajectory(s, days, today) : [], [s, days, today, ready]);
  const [selected, setSelected] = useState<number | null>(null);
  const values = points.map(p => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const x = (i: number) => 8 + i * 304 / Math.max(1, points.length - 1);
  const y = (v: number) => max === min ? 64 : 8 + 112 * (max - v) / (max - min);
  const active = points[selected ?? points.length - 1] ?? points[points.length - 1];
  const delta = points.length ? fromMinor(toMinor(points[points.length - 1].value) - toMinor(points[0].value)) : 0;
  return (
    <section className="min-w-0 space-y-3 border-t border-line pt-4" aria-label="Динамика капитала">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="ayra-editorial">Trajectory / Динамика</p>
        <div role="group" aria-label="Период графика" className="flex gap-1">
          {periods.map(p => <button key={p} type="button" aria-pressed={days === p} disabled={!ready} onClick={() => { setDays(p); setSelected(null); }} className={`min-h-10 rounded-field px-3 text-caption font-semibold ${days === p ? "bg-ink text-bg" : "bg-surface text-ink"}`}>{p}д</button>)}
        </div>
      </div>
      {!ready ? <div className="skeleton h-32 rounded-field" role="status" aria-label="Загрузка графика" /> : active && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-caption text-ink-3">{shortDate(active.date)}</span>
            <Money value={active.value} currency={s.currency} size="m" adaptive />
          </div>
          <svg viewBox="0 0 320 128" className="block w-full" role="img" aria-label="Расчётная динамика капитала">
            {[8, 36, 64, 92, 120].map(v => <line key={v} x1="8" x2="312" y1={v} y2={v} stroke="currentColor" opacity=".12" />)}
            <polyline points={points.map((p,i) => x(i)+","+y(p.value)).join(" ")} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
            <circle cx={x(points.indexOf(active))} cy={y(active.value)} r="3" fill="currentColor" />
          </svg>
          <input type="range" min={0} max={points.length - 1} value={points.indexOf(active)} onChange={e => setSelected(Number(e.target.value))} aria-label="Дата на графике" aria-valuetext={shortDate(active.date)} className="h-10 w-full accent-white" />
          <div className="flex justify-between gap-2 text-caption text-ink-3"><span>{shortDate(points[0].date)}</span><span>{shortDate(points[points.length-1].date)}</span></div>
          <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-caption text-ink-3">Изменение за период</span><Money value={delta} currency={s.currency} sign /></div>
          <p className="text-caption text-ink-3">Расчёт по текущим счетам, начальным остаткам и сохранённым операциям. Не банковская история.</p>
        </>
      )}
    </section>
  );
}
