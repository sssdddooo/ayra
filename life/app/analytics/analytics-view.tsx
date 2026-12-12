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
import { byCategory, capital, daysInMonth, monthTotals, plural } from "@/lib/finance";
import { averageMonths, comparePeriods, deltaPct, monthStats } from "@/lib/analytics";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/** Аналитика: куда уходят деньги, как меняется месяц к месяцу, капитал, дни трат и методика. */
export function AnalyticsView() {
  const s = useAppState();
  const [month, setMonth] = useState(monthKey(todayKey()));
  const cur = s.currency;
  const st = monthStats(s, month);

  return (
    <main>
      <PageHeader title="Аналитика" />
      <section className="space-y-[var(--panel-gap)] px-[var(--page-gutter)]">
        <MonthNav month={month} onChange={setMonth} />
        <div className="grid grid-cols-3 gap-2">
          <Stat label="В день" value={<span className="text-headline">{fmtMoney(st.perDay, cur, "never")}</span>} hint="в среднем" />
          <Stat
            label={st.isNow ? "Прогноз" : "Расходы"}
            value={<span className="text-headline">{fmtMoney(st.forecast, cur, "never")}</span>}
            hint={st.isNow ? "расходов" : "за месяц"}
          />
          <Stat
            label="Сбережения"
            value={<span className="text-headline">{st.rate == null ? "—" : `${st.rate}%`}</span>}
            hint={st.rate == null ? "нет доходов" : "от доходов"}
          />
        </div>
        <Comparison s={s} month={month} />
        <Structure s={s} month={month} />
        <Compare s={s} month={month} />
        <History s={s} month={month} />
        <Capital s={s} />
        <Spending s={s} />
        <Method />
      </section>
    </main>
  );
}

// ---------------------------------------------------------------- сравнение периодов
function Comparison({ s, month }: { s: State; month: string }) {
  const c = comparePeriods(s, month);
  const avg = averageMonths(s, month);
  if (!c.now.income && !c.now.expense && !c.before.income && !c.before.expense) return null;
  const cur = s.currency;
  const net = (x: { income: number; expense: number }) => x.income - x.expense;
  const period = c.isNow
    ? `1–${c.days} ${monthGen(month)} против 1–${Math.min(c.days, daysInMonth(c.prev))} ${monthGen(c.prev)}`
    : `${monthLabel(month)} против ${monthLabel(c.prev).toLowerCase()}`;
  const rows: { label: string; now: number; before: number; good: "up" | "down" }[] = [
    { label: "Доходы", now: c.now.income, before: c.before.income, good: "up" },
    { label: "Расходы", now: c.now.expense, before: c.before.expense, good: "down" },
    { label: "Разница", now: net(c.now), before: net(c.before), good: "up" },
  ];
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Сравнение с прошлым месяцем</CardTitle>
          <CardDescription>{period}</CardDescription>
        </div>
      </CardHeader>
      <ul className="space-y-2.5">
        {rows.map((r) => {
          const d = r.label === "Разница" ? null : deltaPct(r.now, r.before);
          const diff = r.now - r.before;
          return (
            <li key={r.label} className="flex items-baseline gap-3">
              <span className="w-[76px] shrink-0 text-sub text-ink-3">{r.label}</span>
              <span className="num min-w-0 flex-1 truncate text-body font-semibold">
                {r.label === "Разница" && r.now > 0 ? "+" : ""}
                {fmtMoney(r.now, cur)}
              </span>
              <span className="num shrink-0 text-right text-caption text-ink-3">
                {!diff && (r.before || r.now)
                  ? "без изменений"
                  : r.before || r.now
                  ? `${diff > 0 ? "+" : diff < 0 ? "−" : ""}${fmtMoney(Math.abs(diff), cur, "never")}${d != null && d !== 0 ? ` · ${d > 0 ? "+" : "−"}${Math.abs(d)}%` : ""}`
                  : "—"}
              </span>
            </li>
          );
        })}
      </ul>
      {avg ? (
        <p className="mt-4 border-t border-line pt-3 text-caption text-ink-3">
          В среднем за {avg.months} {plural(avg.months, "прошлый месяц", "прошлых месяца", "прошлых месяцев")}: доходы{" "}
          <span className="num text-ink-2">{fmtMoney(avg.income, cur, "never")}</span>, расходы{" "}
          <span className="num text-ink-2">{fmtMoney(avg.expense, cur, "never")}</span>.
        </p>
      ) : null}
    </Card>
  );
}

const GEN = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
const monthGen = (m: string) => GEN[Number(m.slice(5, 7)) - 1];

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
  const c = comparePeriods(s, month);
  const now = [...c.now.byCategory].sort((x, y) => y[1] - x[1]);
  if (!now.length) return null;
  const before = c.before.byCategory;
  const months = lastMonths(6, `${month}-01`);
  const series = (c: string) => months.map((m) => byCategory(s, m).find(([n]) => n === c)?.[1] ?? 0);
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>По категориям</CardTitle>
          <CardDescription>
            {c.isNow ? `Сравнение с теми же ${c.days} ${plural(c.days, "днём", "днями", "днями")} прошлого месяца` : "Сравнение с прошлым месяцем"} · график за полгода
          </CardDescription>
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
    const today = todayKey();
    for (const t of s.transactions) if (t.type === "expense" && t.date <= today) m.set(t.date, roundMoney((m.get(t.date) ?? 0) + t.amount));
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
function History({ s, month }: { s: State; month: string }) {
  const months = lastMonths(6, `${month}-01`);
  const data = months.map((m) => {
    const t = monthTotals(s, m, m === monthKey(todayKey()) ? todayKey() : `${m}-${String(daysInMonth(m)).padStart(2, "0")}`);
    return { label: monthShort(m), hint: monthLabel(m), a: t.income, b: t.expense };
  });
  if (!data.some((d) => d.a || d.b)) return null;
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Доходы и расходы за полгода</CardTitle>
          <CardDescription>Нажмите на месяц, чтобы увидеть суммы</CardDescription>
        </div>
      </CardHeader>
      <PairBars key={month} data={data} a={{ name: "Доходы", color: "#f4f4f2" }} b={{ name: "Расходы", color: "#6e6e73" }} unit={s.currency} />
    </Card>
  );
}

// ---------------------------------------------------------------- методика
function Method() {
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-10 w-full items-center justify-between text-left">
        <CardTitle>Как считаются показатели</CardTitle>
        <ChevronDown className={cn("size-5 text-ink-3 transition-transform", open && "rotate-180")} />
      </button>
      {open ? (
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sub text-ink-3">
          <li>Учитываются только наступившие операции: запланированные на будущие даты войдут в свой день.</li>
          <li>Переводы между счетами и в копилки — не доход и не расход, поэтому не искажают итоги.</li>
          <li>
            <b className="text-ink-2">В среднем в день</b> — расходы месяца ÷ прошедшие дни (для текущего — включая сегодня).
          </li>
          <li>
            <b className="text-ink-2">Прогноз расходов</b> — уже потрачено + обычный темп × оставшиеся дни + ожидаемые платежи.
            Регулярные платежи и крупные разовые траты (больше пяти обычных) в темп не входят — так одна покупка
            техники не раздувает прогноз. Тот же расчёт — в карточке «Сегодня» на главной.
          </li>
          <li>
            <b className="text-ink-2">Сбережения</b> — (доходы − расходы) ÷ доходы.
          </li>
          <li>
            <b className="text-ink-2">Сравнение</b> для текущего месяца — с тем же числом дней прошлого месяца (1–11 против 1–11),
            иначе начало месяца всегда выглядело бы «лучше».
          </li>
          <li>Все суммы складываются в копейках — без ошибок округления.</li>
        </ul>
      ) : null}
    </Card>
  );
}
