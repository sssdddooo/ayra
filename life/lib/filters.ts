import type { State, Transaction, TxType } from "./store";
import { addDays, monthKey, todayKey } from "./date";
import { fromMinor, toMinor } from "./money";
import { parseNum } from "./format";

// Фильтры экрана «Операции». Отдельно от интерфейса, чтобы их можно было проверить тестами.

export type PeriodMode = "month" | "week" | "custom" | "all";
export type TxFilter = {
  type: "all" | TxType;
  /** id счёта; операция подходит, если счёт — источник или получатель */
  account: string;
  category: string;
  period: PeriodMode;
  month: string;
  from: string;
  to: string;
  query: string;
};

export const emptyFilter = (today = todayKey()): TxFilter => ({
  type: "all",
  account: "",
  category: "",
  period: "month",
  month: monthKey(today),
  from: addDays(today, -29),
  to: today,
  query: "",
});

/** Границы выбранного периода (включительно). null — без ограничения. */
export function periodRange(f: TxFilter, today = todayKey()): [string, string] | null {
  if (f.period === "all") return null;
  if (f.period === "week") return [addDays(today, -6), today];
  if (f.period === "custom") return f.from <= f.to ? [f.from, f.to] : [f.to, f.from];
  return [`${f.month}-01`, `${f.month}-31`];
}

export function matchesQuery(s: State, t: Transaction, q: string, title: string) {
  const query = q.trim().toLowerCase().replace(/ё/g, "е");
  if (!query) return true;
  const hay = `${title} ${t.category} ${t.note ?? ""}`.toLowerCase().replace(/ё/g, "е");
  if (hay.includes(query)) return true;
  // сумма: «1 200», «1200,50», «1.200,50» найдут 1200.5
  const n = parseNum(query);
  if (Number.isFinite(n) && n > 0) return toMinor(t.amount) === toMinor(n) || String(t.amount).includes(String(n));
  return false;
}

/**
 * Отбор операций. Поиск по тексту работает по всем датам (чтобы найти «тот самый платёж»),
 * если период — месяц; выбранные вручную неделя и свой период соблюдаются и при поиске.
 */
export function filterTransactions(s: State, f: TxFilter, titleOf: (t: Transaction) => string, today = todayKey()) {
  const range = f.query.trim() && f.period === "month" ? null : periodRange(f, today);
  return s.transactions.filter(
    (t) =>
      (!range || (t.date >= range[0] && t.date <= range[1])) &&
      (f.type === "all" || t.type === f.type) &&
      (!f.account || t.accountId === f.account || t.toAccountId === f.account) &&
      (!f.category || (t.type !== "transfer" && t.category === f.category)) &&
      matchesQuery(s, t, f.query, titleOf(t)),
  );
}

/**
 * Итоги по отобранным операциям: только наступившие (дата ≤ сегодня).
 * Переводы не доход и не расход; запланированные считаются отдельно.
 */
export function listTotals(list: Transaction[], today = todayKey()) {
  let income = 0;
  let expense = 0;
  let planned = 0;
  for (const t of list) {
    if (t.type === "transfer") continue;
    if (t.date > today) {
      planned++;
      continue;
    }
    if (t.type === "income") income += toMinor(t.amount);
    else expense += toMinor(t.amount);
  }
  return { income: fromMinor(income), expense: fromMinor(expense), net: fromMinor(income - expense), planned };
}

/** Сколько фильтров включено, кроме типа и поиска (для значка на кнопке). */
export function activeCount(f: TxFilter) {
  return (f.account ? 1 : 0) + (f.category ? 1 : 0) + (f.period !== "month" ? 1 : 0);
}
