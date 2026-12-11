"use client";

import { useState } from "react";
import { fmtMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

// AYRA 2.0: свои лёгкие графики без recharts (−100 КБ на странице «Аналитика»).

// Цвета серий (монохром) — в фиксированном порядке, проверены на различимость.
export const SERIES = ["#f4f4f2", "#c7c7cc", "#9d9da3", "#7a7a80", "#5c5c61", "#46464b", "#e3e3e6", "#b0b0b5"];

type PairPoint = { label: string; hint: string; a: number; b: number };

/**
 * Парные столбцы (доходы и расходы по месяцам). Нажатие на месяц показывает точные суммы.
 * По умолчанию выбран последний месяц.
 */
export function PairBars({
  data,
  a,
  b,
  unit = "₽",
  height = 160,
}: {
  data: PairPoint[];
  a: { name: string; color: string };
  b: { name: string; color: string };
  unit?: string;
  height?: number;
}) {
  const [sel, setSel] = useState(data.length - 1);
  const max = Math.max(1, ...data.flatMap((d) => [d.a, d.b]));
  const cur = data[Math.min(sel, data.length - 1)];
  const net = cur.a - cur.b;
  const tick = (v: number) => (v >= 1000 ? `${Math.round(v / 1000)}к` : String(Math.round(v)));

  return (
    <div>
      <div className="mb-3 flex gap-4 text-caption text-ink-3">
        {[a, b].map((s) => (
          <span key={s.name} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm" style={{ background: s.color }} />
            {s.name}
          </span>
        ))}
        <span className="num ml-auto">макс. {tick(max)}</span>
      </div>
      <div className="relative flex items-end gap-1 border-b border-line" style={{ height }} role="group" aria-label={`${a.name} и ${b.name} по месяцам`}>
        {/* направляющие 50% и 100% */}
        <span className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-line-soft" />
        <span className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-line-soft" />
        {data.map((d, i) => (
          <button
            key={d.label + i}
            type="button"
            onClick={() => setSel(i)}
            aria-pressed={i === sel}
            aria-label={`${d.hint}: ${a.name.toLowerCase()} ${fmtMoney(d.a, unit)}, ${b.name.toLowerCase()} ${fmtMoney(d.b, unit)}`}
            className={cn(
              "relative flex h-full flex-1 items-end justify-center gap-[3px] rounded-t-[10px] pt-2 transition-colors",
              i === sel ? "bg-surface" : "active:bg-surface",
            )}
          >
            {[
              [d.a, a.color],
              [d.b, b.color],
            ].map(([v, c], k) => (
              <span
                key={k}
                className="w-[min(14px,30%)] rounded-t-[4px] transition-[height] duration-500 ease-[var(--ease-out)]"
                style={{ height: `${Math.max((Number(v) / max) * 100, Number(v) > 0 ? 2 : 0)}%`, background: String(c) }}
              />
            ))}
          </button>
        ))}
      </div>
      <div className="mt-1.5 flex gap-1">
        {data.map((d, i) => (
          <span key={d.label + i} className={cn("flex-1 text-center text-caption", i === sel ? "font-semibold text-ink" : "text-ink-3")}>
            {d.label}
          </span>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 rounded-tile bg-surface p-3" aria-live="polite">
        <p className="col-span-3 text-caption text-ink-3">{cur.hint}</p>
        <Val label={a.name} value={fmtMoney(cur.a, unit)} />
        <Val label={b.name} value={fmtMoney(cur.b, unit)} />
        <Val label="Разница" value={`${net > 0 ? "+" : ""}${fmtMoney(net, unit)}`} />
      </div>
    </div>
  );
}

function Val({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="truncate text-caption text-ink-3">{label}</p>
      <p className="num truncate text-sub font-semibold">{value}</p>
    </div>
  );
}
