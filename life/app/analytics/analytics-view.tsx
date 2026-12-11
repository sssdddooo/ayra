"use client";

import { roundMoney } from "@/lib/money";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { Stat } from "@/components/stat";
import { Empty } from "@/components/empty";
import { PairBars, SERIES } from "@/components/charts";
import { DonutChart } from "@/components/ui/donut-chart";
import { LineChart } from "@/components/ui/line-chart";
import { ActivityHeatmap } from "@/components/ui/activity-heatmap";
import { Sparkline } from "@/components/ui/sparkline";
import { CategoryIcon, MonthNav } from "@/components/finance";
import { useAppState, type State } from "@/lib/store";
import { addDays, lastMonths, monthKey, monthLabel, monthShort, todayKey } from "@/lib/date";
import { fmtMoney } from "@/lib/format";
import { byCategory, capital, daysInMonth, monthTotals, shiftMonth } from "@/lib/finance";

/** Аналитика: куда уходят деньги, как меняется капитал, в какие дни тратите больше. */
export function AnalyticsView() {
  const s = useAppState();
  const [month, setMonth] = useState(monthKey(todayKey()));
  const cur = s.currency;
  const { income, expense } = monthTotals(s, month);
  const isNow = month === monthKey(todayKey());
  const days = isNow ? Number(todayKey().slice(8, 10)) : daysInMonth(month);
  const perDay = expense / Math.max(1, days);
  const forecast = isNow ? perDay * daysInMonth(month) : expense;
  const rate = income > 0 ? Math.round(((income - expense) / income) * 100) : null;

  return (
    <main>
      <PageHeader title="Аналитика" />
      <section className="space-y-3 px-4">
        <MonthNav month={month} onChange={setMonth} />
        <div className="grid grid-cols-3 gap-2">
          <Stat label="В среднем в день" value={<span className="text-headline">{fmtMoney(perDay, cur, "never")}</span>} />
          <Stat
            label={isNow ? "Прогноз на месяц" : "Расходы"}
            value={<span className="text-headline">{fmtMoney(forecast, cur, "never")}</span>}
          />
          <Stat
            label="Отложено"
            value={<span className="text-headline">{rate == null ? "—" : `${rate}%`}</span>}
            hint={rate == null ? "нет доходов" : "от доходов"}
          />
        </div>
        <Structure s={s} month={month} />
        <Compare s={s} month={month} />
        <Capital s={s} />
        <Spending s={s} />
        <History s={s} />
      </section>
    </main>
  );
}

// ---------------------------------------------------------------- структура расходов/доходов
function Structure({ s, month }: { s: State; month: string }) {
  const [type, setType] = useState<"expense" | "income">("expense");
  const sorted = byCategory(s, month, type);
  const top = sorted.slice(0, 6);
  const rest = sorted.slice(6).reduce((x, [, v]) => x + v, 0);
  const data = top.map(([name, value], i) => ({ name, value, color: SERIES[i] }));
  if (rest) data.push({ name: "Прочее", value: rest, color: "#36363a" });
  return (
    <Card>
      <CardHeader>
        <CardTitle>Структура</CardTitle>
        <Segmented
          variant="pills"
          value={type}
          onChange={setType}
          options={[
            { value: "expense", label: "Расходы" },
            { value: "income", label: "Доходы" },
          ]}
        />
      </CardHeader>
      {data.length ? (
        <DonutChart
          key={type + month}
          data={data}
          size={190}
          thickness={20}
          caption="всего"
          formatValue={(v) => fmtMoney(v, s.currency)}
          label={type === "expense" ? "Расходы по категориям" : "Доходы по категориям"}
        />
      ) : (
        <Empty text={type === "expense" ? "Расходов в этом месяце нет." : "Доходов в этом месяце нет."} />
      )}
    </Card>
  );
}

// ---------------------------------------------------------------- сравнение с прошлым месяцем
function Compare({ s, month }: { s: State; month: string }) {
  const prev = shiftMonth(month, -1);
  const now = byCategory(s, month);
  if (!now.length) return null;
  const before = new Map(byCategory(s, prev));
  const months = lastMonths(6, `${month}-01`);
  const series = (c: string) => months.map((m) => byCategory(s, m).find(([n]) => n === c)?.[1] ?? 0);
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>По категориям</CardTitle>
          <CardDescription>Сравнение с прошлым месяцем · график за полгода</CardDescription>
        </div>
      </CardHeader>
      <ul className="divide-y divide-border">
        {now.slice(0, 8).map(([c, v]) => {
          const b = before.get(c) ?? 0;
          const d = b ? Math.round(((v - b) / b) * 100) : null;
          return (
            <li key={c} className="flex items-center gap-3 py-2.5">
              <CategoryIcon name={c} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-body">{c}</p>
                <p className="text-caption text-muted-foreground">
                  {d == null ? "новое" : d === 0 ? "как раньше" : `${d > 0 ? "+" : "−"}${Math.abs(d)}%`}
                </p>
              </div>
              <Sparkline data={series(c)} width={56} height={22} min={0} label={`${c} за полгода`} />
              <span className="num w-[92px] shrink-0 text-right text-body font-semibold">{fmtMoney(v, s.currency)}</span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

// ---------------------------------------------------------------- капитал по месяцам
function Capital({ s }: { s: State }) {
  const months = lastMonths(12);
  const points = months.map((m) => {
    const end = m === monthKey(todayKey()) ? todayKey() : `${m}-${String(daysInMonth(m)).padStart(2, "0")}`;
    return capital(s, end);
  });
  if (!s.transactions.length) return null;
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Капитал</CardTitle>
          <CardDescription>Счета и копилки на конец каждого месяца</CardDescription>
        </div>
      </CardHeader>
      <LineChart
        labels={months.map(monthShort)}
        series={[{ name: "Капитал", data: points }]}
        height={170}
        formatValue={(v) => fmtMoney(v, s.currency)}
        formatTick={(v) => (Math.abs(v) >= 1000 ? `${Math.round(v / 1000)}к` : String(Math.round(v)))}
        label="Капитал по месяцам"
      />
    </Card>
  );
}

// ---------------------------------------------------------------- тепловая карта расходов
function Spending({ s }: { s: State }) {
  const data = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of s.transactions) if (t.type === "expense") m.set(t.date, roundMoney((m.get(t.date) ?? 0) + t.amount));
    return [...m.entries()].map(([date, count]) => ({ date, count }));
  }, [s.transactions]);
  if (!data.length) return null;
  const since = addDays(todayKey(), -182);
  const total = data.filter((d) => d.date >= since).reduce((x, d) => roundMoney(x + d.count), 0);
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Траты по дням</CardTitle>
          <CardDescription>Чем светлее день, тем больше потрачено</CardDescription>
        </div>
      </CardHeader>
      <ActivityHeatmap
        data={data}
        locale="ru-RU"
        label="Траты по дням"
        formatCount={(n) => fmtMoney(n, s.currency)}
        summary={`За полгода: ${fmtMoney(total, s.currency)}`}
        lessLabel="Меньше"
        moreLabel="Больше"
      />
    </Card>
  );
}

// ---------------------------------------------------------------- доходы/расходы за полгода
function History({ s }: { s: State }) {
  const months = lastMonths(6);
  const data = months.map((m) => {
    const t = monthTotals(s, m);
    return { label: monthShort(m), hint: monthLabel(m), value: null, a: t.income, b: t.expense };
  });
  if (!data.some((d) => d.a || d.b)) return null;
  return (
    <Card>
      <CardTitle className="mb-3">Доходы и расходы за полгода</CardTitle>
      <PairBars data={data} a={{ name: "Доходы", color: "#f4f4f2" }} b={{ name: "Расходы", color: "#6e6e73" }} unit={s.currency} />
    </Card>
  );
}
