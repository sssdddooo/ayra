import type { State } from "./store";
import { monthKey, todayKey } from "./date";
import { fromMinor, toMinor } from "./money";
import { dailyBudget, daysInMonth, monthTotals, shiftMonth } from "./finance";

// Расчёты экрана «Аналитика». Детерминированные, в копейках; переводы — не доход и не расход.

const pad = (n: number) => String(n).padStart(2, "0");
const lastDay = (m: string) => `${m}-${pad(daysInMonth(m))}`;

/** Доходы, расходы и суммы по категориям за отрезок дат (включительно). */
export function rangeTotals(s: State, from: string, to: string) {
  let income = 0;
  let expense = 0;
  const cats = new Map<string, number>();
  for (const t of s.transactions) {
    if (t.date < from || t.date > to || t.type === "transfer") continue;
    const v = toMinor(t.amount);
    if (t.type === "income") income += v;
    else {
      expense += v;
      cats.set(t.category, (cats.get(t.category) ?? 0) + v);
    }
  }
  return {
    income: fromMinor(income),
    expense: fromMinor(expense),
    byCategory: new Map([...cats].map(([c, v]) => [c, fromMinor(v)])),
  };
}

/**
 * Честное сравнение с прошлым месяцем: для текущего месяца берём одинаковое число дней
 * (1–11 декабря против 1–11 ноября), для прошедших — месяцы целиком.
 */
export function comparePeriods(s: State, month: string, today = todayKey()) {
  const prev = shiftMonth(month, -1);
  const isNow = month === monthKey(today);
  const day = isNow ? Number(today.slice(8, 10)) : daysInMonth(month);
  const prevEnd = isNow ? `${prev}-${pad(Math.min(day, daysInMonth(prev)))}` : lastDay(prev);
  return {
    isNow,
    days: day,
    prev,
    now: rangeTotals(s, `${month}-01`, isNow ? today : lastDay(month)),
    before: rangeTotals(s, `${prev}-01`, prevEnd),
  };
}

/** Средние доходы и расходы за 3 полных месяца перед выбранным (только месяцы с операциями). */
export function averageMonths(s: State, month: string, n = 3) {
  const list: { income: number; expense: number }[] = [];
  for (let i = 1; i <= n; i++) {
    const m = shiftMonth(month, -i);
    const t = monthTotals(s, m, lastDay(m));
    if (t.income || t.expense) list.push(t);
  }
  if (!list.length) return null;
  const avg = (k: "income" | "expense") => fromMinor(Math.round(list.reduce((x, t) => x + toMinor(t[k]), 0) / list.length));
  return { months: list.length, income: avg("income"), expense: avg("expense") };
}

/** Показатели месяца: средний день, прогноз расходов (для текущего), доля сбережений. */
export function monthStats(s: State, month: string, today = todayKey()) {
  const isNow = month === monthKey(today);
  const { income, expense } = monthTotals(s, month, isNow ? today : lastDay(month));
  const days = isNow ? Number(today.slice(8, 10)) : daysInMonth(month);
  const perDay = fromMinor(Math.round(toMinor(expense) / Math.max(1, days)));
  const forecast = isNow ? dailyBudget(s, today).expenseForecast : expense;
  const rate = income > 0 ? Math.round(((income - expense) / income) * 100) : null;
  return { isNow, income, expense, perDay, forecast, rate };
}

/** Относительное изменение в процентах; null — если сравнивать не с чем. */
export const deltaPct = (now: number, before: number) => (before > 0 ? Math.round(((now - before) / before) * 100) : null);

