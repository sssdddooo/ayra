import type { Recurring, State, Transaction } from "./store";
import { fromKey, monthKey, toKey, todayKey } from "./date";
import { fromMinor, toMinor } from "./money";

// Все денежные расчёты в одном месте, чтобы экраны считали одинаково.

/** Баланс счёта: стартовый остаток + доходы − расходы ± переводы. */
export function accountBalance(s: State, id: string, until?: string) {
  const a = s.accounts.find((x) => x.id === id);
  let sum = toMinor(a?.start ?? 0); // считаем в копейках
  for (const t of s.transactions) {
    if (until && t.date > until) continue;
    const v = toMinor(t.amount);
    if (t.type === "income" && t.accountId === id) sum += v;
    else if (t.type === "expense" && t.accountId === id) sum -= v;
    else if (t.type === "transfer") {
      if (t.accountId === id) sum -= v;
      if (t.toAccountId === id) sum += v;
    }
  }
  return fromMinor(sum);
}

/** Сколько лежит в копилке. */
export function goalSaved(s: State, goalId: string, until?: string) {
  let sum = 0;
  for (const t of s.transactions) {
    if (t.type !== "transfer" || t.goalId !== goalId || (until && t.date > until)) continue;
    if (t.accountId) sum += toMinor(t.amount); // со счёта в копилку
    else if (t.toAccountId) sum -= toMinor(t.amount); // из копилки на счёт
  }
  return fromMinor(sum);
}

export const totalOnAccounts = (s: State, until?: string) =>
  fromMinor(s.accounts.reduce((x, a) => x + toMinor(accountBalance(s, a.id, until)), 0));
export const totalInGoals = (s: State, until?: string) =>
  fromMinor(s.savings.reduce((x, g) => x + toMinor(goalSaved(s, g.id, until)), 0));
/** Капитал = деньги на счетах + в копилках. Переводы его не меняют. */
export const capital = (s: State, until?: string) => fromMinor(toMinor(totalOnAccounts(s, until)) + toMinor(totalInGoals(s, until)));

/** Доходы и расходы за месяц (переводы не учитываются). */
export function monthTotals(s: State, m: string) {
  let income = 0;
  let expense = 0;
  for (const t of s.transactions) {
    if (monthKey(t.date) !== m) continue;
    if (t.type === "income") income += toMinor(t.amount);
    else if (t.type === "expense") expense += toMinor(t.amount);
  }
  return { income: fromMinor(income), expense: fromMinor(expense) };
}

export function byCategory(s: State, m: string, type: "expense" | "income" = "expense") {
  const sums = new Map<string, number>();
  for (const t of s.transactions)
    if (t.type === type && monthKey(t.date) === m) sums.set(t.category, (sums.get(t.category) ?? 0) + toMinor(t.amount));
  return [...sums.entries()].map(([c, v]) => [c, fromMinor(v)] as [string, number]).sort((a, b) => b[1] - a[1]);
}

export function shiftMonth(m: string, dir: number) {
  const [y, mm] = m.split("-").map(Number);
  const d = new Date(y, mm - 1 + dir, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function daysInMonth(m: string) {
  const [y, mm] = m.split("-").map(Number);
  return new Date(y, mm, 0).getDate();
}

/** Дата платежа в данном месяце. */
export function dueDate(r: Recurring, m: string) {
  const [y, mm] = m.split("-").map(Number);
  return toKey(new Date(y, mm - 1, Math.min(r.day, daysInMonth(m))));
}

/** Неоплаченные регулярные платежи этого и следующего месяца в пределах `days` дней. */
export function upcoming(s: State, days = 31) {
  const today = todayKey();
  const m = monthKey(today);
  const limit = toKey(new Date(fromKey(today).getTime() + days * 864e5));
  const out: { r: Recurring; date: string; overdue: boolean }[] = [];
  for (const r of s.recurring) {
    for (const mo of [m, shiftMonth(m, 1)]) {
      if (r.paid.includes(mo)) continue;
      const d = dueDate(r, mo);
      if (d > limit) continue;
      out.push({ r, date: d, overdue: d < today });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/** Отметить регулярный платёж за месяц: создаёт операцию и ставит галочку. */
export function payRecurring(st: State, r: Recurring, m: string, id: string): State {
  const date = dueDate(r, m) > todayKey() ? todayKey() : dueDate(r, m);
  const tx: Transaction = { id, type: r.type, amount: r.amount, category: r.category, accountId: r.accountId, date, note: r.name };
  return {
    ...st,
    transactions: [...st.transactions, tx],
    recurring: st.recurring.map((x) => (x.id === r.id ? { ...x, paid: [...x.paid, m] } : x)),
  };
}

/** Сколько месяцев/дней до даты. */
export function daysUntil(k: string) {
  return Math.round((fromKey(k).getTime() - fromKey(todayKey()).getTime()) / 864e5);
}

export function plural(n: number, one: string, few: string, many: string) {
  const a = Math.abs(n) % 10;
  const b = Math.abs(n) % 100;
  if (a === 1 && b !== 11) return one;
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
  return many;
}
