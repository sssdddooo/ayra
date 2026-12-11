import type { Recurring, State, Transaction } from "./store";
import { fromKey, lastDays, monthKey, toKey, todayKey } from "./date";
import { fromMinor, toMinor } from "./money";

// Все денежные расчёты в одном месте, чтобы экраны считали одинаково.

// AYRA 2.0: всё, что «на сегодня», считается по операциям с датой не позже сегодняшней.
// Операции с будущей датой — это планы: они не меняют баланс и итоги, пока не наступят.

/** Баланс счёта: стартовый остаток + доходы − расходы ± переводы. */
export function accountBalance(s: State, id: string, until: string = todayKey()) {
  const a = s.accounts.find((x) => x.id === id);
  let sum = toMinor(a?.start ?? 0); // считаем в копейках
  for (const t of s.transactions) {
    if (t.date > until) continue;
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
export function goalSaved(s: State, goalId: string, until: string = todayKey()) {
  let sum = 0;
  for (const t of s.transactions) {
    if (t.type !== "transfer" || t.goalId !== goalId || t.date > until) continue;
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

/** Доходы и расходы за месяц по сегодняшний день (переводы не учитываются). */
export function monthTotals(s: State, m: string, until: string = todayKey()) {
  let income = 0;
  let expense = 0;
  for (const t of s.transactions) {
    if (monthKey(t.date) !== m || t.date > until) continue;
    if (t.type === "income") income += toMinor(t.amount);
    else if (t.type === "expense") expense += toMinor(t.amount);
  }
  return { income: fromMinor(income), expense: fromMinor(expense) };
}

export function byCategory(s: State, m: string, type: "expense" | "income" = "expense", until: string = todayKey()) {
  const sums = new Map<string, number>();
  for (const t of s.transactions)
    if (t.type === type && monthKey(t.date) === m && t.date <= until) sums.set(t.category, (sums.get(t.category) ?? 0) + toMinor(t.amount));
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
      if (d > limit || notYetActive(r, d)) continue;
      out.push({ r, date: d, overdue: d < today });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/** Платёж создан позже своей даты в этом месяце — за этот месяц его не ждём (E3). */
const notYetActive = (r: Recurring, date: string) => !!r.createdAt && date < r.createdAt;

/** Какой месяц сейчас актуален для регулярного платежа и в каком он состоянии. */
export function recurringStatus(r: Recurring, today = todayKey()) {
  let m = monthKey(today);
  if (notYetActive(r, dueDate(r, m))) m = shiftMonth(m, 1);
  const date = dueDate(r, m);
  const paid = r.paid.includes(m);
  return { m, date, paid, overdue: !paid && date < today };
}

/** Отметить регулярный платёж за месяц: создаёт операцию и ставит галочку. */
export function payRecurring(st: State, r: Recurring, m: string, id: string): State {
  const date = dueDate(r, m) > todayKey() ? todayKey() : dueDate(r, m);
  const tx: Transaction = {
    id,
    type: r.type,
    amount: r.amount,
    category: r.category,
    accountId: r.accountId,
    date,
    note: r.name,
    recurringId: r.id,
  };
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

// ---------------------------------------------------------------- дневной бюджет (Главная 2.0)

export type PlannedItem = {
  key: string;
  date: string;
  name: string;
  category: string;
  type: "expense" | "income";
  amount: number;
  overdue: boolean;
  /** Регулярный платёж (можно отметить) или операция с будущей датой. */
  recurring?: Recurring;
  tx?: Transaction;
};

/** Ожидаемые до конца месяца платежи и поступления: неотмеченные регулярные + операции с будущей датой. */
export function plannedThisMonth(s: State, today = todayKey()): PlannedItem[] {
  const m = monthKey(today);
  const out: PlannedItem[] = [];
  for (const r of s.recurring) {
    if (r.paid.includes(m)) continue;
    const date = dueDate(r, m);
    if (notYetActive(r, date)) continue;
    out.push({ key: `r:${r.id}`, date, name: r.name, category: r.category, type: r.type, amount: r.amount, overdue: date < today, recurring: r });
  }
  for (const t of s.transactions) {
    if (t.date <= today || monthKey(t.date) !== m || t.type === "transfer") continue;
    out.push({ key: `t:${t.id}`, date: t.date, name: t.note || t.category, category: t.category, type: t.type, amount: t.amount, overdue: false, tx: t });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/** Будущие операции с датой позже сегодняшней (любой месяц), ближайшие сверху. */
export function futureTransactions(s: State, today = todayKey()) {
  return s.transactions.filter((t) => t.date > today).sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Дневной бюджет. Детерминированная методика (без ИИ):
 *  свободно = доходы месяца до вчера − расходы месяца до вчера
 *             + ожидаемые поступления − ожидаемые платежи (до конца месяца);
 *  лимит на день = свободно ÷ дней до конца месяца (включая сегодня);
 *  осталось сегодня = лимит − потрачено сегодня;
 *  прогноз = свободно − потрачено сегодня − средний темп трат × оставшиеся дни после сегодня,
 *  где темп = обычные расходы месяца до вчера ÷ прошедшие дни (без отметок регулярных платежей,
 *  без запланированных трат — они учтены отдельно — и без крупных разовых трат > 5 медиан).
 * Переводы между счетами и в копилки не считаются ни доходом, ни расходом.
 */
/** Порог «крупной разовой траты»: больше 5 медиан (в копейках). Нужно хотя бы 5 трат, иначе порога нет. */
export function oneOffThreshold(values: number[]) {
  if (values.length < 5) return Infinity;
  const v = [...values].sort((a, b) => a - b);
  const mid = v.length >> 1;
  const median = v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
  return median * 5;
}

export function dailyBudget(s: State, today = todayKey()) {
  const m = monthKey(today);
  const dayNum = Number(today.slice(8, 10));
  const daysLeft = daysInMonth(m) - dayNum + 1;
  let incomeBefore = 0;
  let expenseBefore = 0;
  const paceItems: number[] = [];
  let spentToday = 0;
  let incomeToday = 0;
  for (const t of s.transactions) {
    if (monthKey(t.date) !== m || t.date > today) continue;
    const v = toMinor(t.amount);
    if (t.date === today) {
      if (t.type === "expense") spentToday += v;
      else if (t.type === "income") incomeToday += v;
      continue;
    }
    if (t.type === "income") incomeBefore += v;
    else if (t.type === "expense") {
      expenseBefore += v;
      if (!t.recurringId) paceItems.push(v);
    }
  }
  const planned = plannedThisMonth(s, today);
  let plannedExpense = 0;
  let plannedIncome = 0;
  for (const p of planned) {
    if (p.type === "expense") plannedExpense += toMinor(p.amount);
    else plannedIncome += toMinor(p.amount);
  }
  // Доход, пришедший сегодня, увеличивает свободные деньги, но не лимит «на сегодня» задним числом
  const free = incomeBefore + incomeToday - expenseBefore + plannedIncome - plannedExpense;
  const limit = free > 0 ? Math.floor(free / daysLeft) : 0;
  const daysPassed = dayNum - 1;
  // Крупные разовые траты (аренда, техника) не повторяются каждый день — не растягиваем их на весь месяц
  const oneOff = oneOffThreshold(paceItems);
  const paceBase = paceItems.reduce((x, v) => (v > oneOff ? x : x + v), 0);
  const pace = daysPassed > 0 ? Math.round(paceBase / daysPassed) : 0;
  const forecast = free - spentToday - pace * (daysLeft - 1);
  return {
    month: m,
    daysLeft,
    free: fromMinor(free),
    limit: fromMinor(limit),
    spentToday: fromMinor(spentToday),
    leftToday: fromMinor(limit - spentToday),
    plannedExpense: fromMinor(plannedExpense),
    plannedIncome: fromMinor(plannedIncome),
    pace: fromMinor(pace),
    forecast: fromMinor(forecast),
    /** Прогноз расходов за месяц: уже потрачено + темп × оставшиеся дни + ожидаемые платежи. */
    expenseForecast: fromMinor(expenseBefore + spentToday + pace * (daysLeft - 1) + plannedExpense),
    /** Есть ли из чего считать: доходы месяца или ожидаемые поступления. */
    hasBase: incomeBefore + incomeToday + plannedIncome > 0,
    planned,
  };
}

/** Расчётная история по текущим счетам и сохранённым операциям. */
export function capitalTrajectory(s: State, days: 7 | 30 | 90, end = todayKey()) {
  const until = end > todayKey() ? todayKey() : end;
  return lastDays(days, until).map(date => ({ date, value: capital(s, date) }));
}
