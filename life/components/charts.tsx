"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmtNum } from "@/lib/format";

// Цвета серий (тёмная тема) — в фиксированном порядке, проверены на различимость.
export const SERIES = ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b", "#0aac23", "#9887ef", "#eb6263"];
const AXIS = "#7a7a7a";
const GRID = "#222224";

type Point = { label: string; value: number | null; hint?: string };

function Tip({
  active,
  payload,
  unit,
  digits = 0,
}: {
  active?: boolean;
  payload?: { name?: string; value?: number; color?: string; payload?: Point }[];
  unit?: string;
  digits?: number;
}) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-md border border-white/10 bg-black/85 px-3 py-2 text-caption shadow-xl backdrop-blur">
      <p className="text-muted-foreground">{p?.hint ?? p?.label}</p>
      {payload.map((it, i) =>
        it.value == null ? null : (
          <p key={i} className="num flex items-center gap-1.5 font-medium text-foreground">
            {payload.length > 1 ? <span className="size-2 rounded-full" style={{ background: it.color }} /> : null}
            {payload.length > 1 && it.name ? `${it.name}: ` : ""}
            {fmtNum(it.value, digits)} {unit}
          </p>
        ),
      )}
    </div>
  );
}

const axisProps = {
  stroke: AXIS,
  fontSize: 11,
  tickLine: false,
  axisLine: false,
} as const;

/** Столбцы по дням (сон, шаги, вода, % выполнения). */
export function BarTrend({
  data,
  unit,
  goal,
  color = SERIES[0],
  height = 180,
  digits = 0,
  max,
}: {
  data: Point[];
  unit?: string;
  goal?: number;
  color?: string;
  height?: number;
  digits?: number;
  max?: number;
}) {
  return (
    <div style={{ height }} className="-ml-2">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 0 }} barCategoryGap="22%">
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" minTickGap={8} />
          <YAxis {...axisProps} width={38} domain={[0, max ?? "auto"]} tickFormatter={(v) => fmtNum(v)} />
          <Tooltip cursor={{ fill: "rgba(255,255,255,.05)" }} content={<Tip unit={unit} digits={digits} />} />
          {goal ? <ReferenceLine y={goal} stroke="#f4f4f2" strokeOpacity={0.45} strokeDasharray="4 4" /> : null}
          <Bar dataKey="value" fill={color} radius={[4, 4, 0, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Линия по датам (вес, замеры). */
export function LineTrend({
  data,
  unit,
  goal,
  color = SERIES[0],
  height = 200,
  digits = 1,
}: {
  data: Point[];
  unit?: string;
  goal?: number;
  color?: string;
  height?: number;
  digits?: number;
}) {
  const values = data.map((d) => d.value).filter((v): v is number => v != null);
  if (goal) values.push(goal);
  const lo = values.length ? Math.floor(Math.min(...values) - 1) : 0;
  const hi = values.length ? Math.ceil(Math.max(...values) + 1) : 1;
  return (
    <div style={{ height }} className="-ml-2">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" minTickGap={16} />
          <YAxis {...axisProps} width={38} domain={[lo, hi]} tickFormatter={(v) => fmtNum(v)} />
          <Tooltip cursor={{ stroke: "rgba(255,255,255,.25)" }} content={<Tip unit={unit} digits={digits} />} />
          {goal ? <ReferenceLine y={goal} stroke="#f4f4f2" strokeOpacity={0.45} strokeDasharray="4 4" /> : null}
          <Line
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            dot={{ r: 3.5, fill: color, stroke: "#111112", strokeWidth: 2 }}
            activeDot={{ r: 5 }}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Две серии рядом: доходы и расходы по месяцам. */
export function PairBars({
  data,
  a,
  b,
  unit,
  height = 200,
}: {
  data: (Point & { a: number; b: number })[];
  a: { name: string; color: string };
  b: { name: string; color: string };
  unit?: string;
  height?: number;
}) {
  return (
    <div>
      <div className="mb-2 flex gap-4 text-caption text-muted-foreground">
        {[a, b].map((s) => (
          <span key={s.name} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm" style={{ background: s.color }} />
            {s.name}
          </span>
        ))}
      </div>
      <div style={{ height }} className="-ml-2">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 0 }} barGap={2} barCategoryGap="24%">
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="label" {...axisProps} />
            <YAxis
              {...axisProps}
              width={44}
              tickFormatter={(v) => (v >= 1000 ? `${fmtNum(v / 1000)}к` : fmtNum(v))}
            />
            <Tooltip cursor={{ fill: "rgba(255,255,255,.05)" }} content={<Tip unit={unit} />} />
            <Bar dataKey="a" name={a.name} fill={a.color} radius={[4, 4, 0, 0]} maxBarSize={18} />
            <Bar dataKey="b" name={b.name} fill={b.color} radius={[4, 4, 0, 0]} maxBarSize={18} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/** Кольцевая диаграмма долей (расходы по категориям). Подписи — в легенде рядом. */
export function Donut({
  data,
  unit,
  center,
}: {
  data: { name: string; value: number; color: string }[];
  unit?: string;
  center?: React.ReactNode;
}) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="flex items-center gap-4">
      <div className="relative size-36 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip
              content={({ active, payload }) =>
                active && payload?.length ? (
                  <div className="rounded-md border border-white/10 bg-black/85 px-3 py-2 text-caption">
                    <p className="text-muted-foreground">{payload[0].name}</p>
                    <p className="num font-medium">
                      {fmtNum(Number(payload[0].value))} {unit}
                    </p>
                  </div>
                ) : null
              }
            />
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="68%"
              outerRadius="100%"
              paddingAngle={data.length > 1 ? 2 : 0}
              stroke="none"
              isAnimationActive={false}
            >
              {data.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          {center}
        </div>
      </div>
      <ul className="min-w-0 flex-1 space-y-1.5 text-sub">
        {data.map((d) => (
          <li key={d.name} className="flex items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-sm" style={{ background: d.color }} />
            <span className="min-w-0 flex-1 truncate">{d.name}</span>
            <span className="num text-muted-foreground">{total ? Math.round((d.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
