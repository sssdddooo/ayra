import type { AccountKind, State } from "./store";
import { fromMinor, toMinor } from "./money";

// Операции со счетами, которые затрагивают деньги: всё в одном месте и покрыто тестами.

export const ACCOUNT_KINDS: { value: AccountKind; label: string }[] = [
  { value: "card", label: "Карта" },
  { value: "cash", label: "Наличные" },
  { value: "savings", label: "Накопительный" },
  { value: "other", label: "Другое" },
];

/** Тип по умолчанию для старых счетов без типа: по названию. */
export function accountKind(a: { name: string; kind?: AccountKind }): AccountKind {
  if (a.kind) return a.kind;
  const n = a.name.toLowerCase();
  if (/нал/.test(n)) return "cash";
  if (/накоп|вклад|сбер/.test(n)) return "savings";
  return "card";
}

/** Сколько операций связано со счётом (как источник или получатель). */
export const accountUses = (s: State, id: string) =>
  s.transactions.filter((t) => t.accountId === id || t.toAccountId === id).length;

/**
 * Удалить счёт, перенеся всё на другой (E12). Капитал не меняется:
 *  - начальный остаток прибавляется к остатку счёта-получателя;
 *  - операции и регулярные платежи переходят на него;
 *  - переводы между этими двумя счетами теряют смысл и удаляются (на капитал не влияют);
 *  - переводы в копилки и из них сохраняются — копилки не худеют.
 */
export function deleteAccountMove(st: State, id: string, to: string): State {
  const from = st.accounts.find((a) => a.id === id);
  const target = st.accounts.find((a) => a.id === to);
  if (!from || !target || id === to) return st;
  const transactions = st.transactions
    .map((t) => ({
      ...t,
      accountId: t.accountId === id ? to : t.accountId,
      toAccountId: t.toAccountId === id ? to : t.toAccountId,
    }))
    .filter((t) => !(t.type === "transfer" && !t.goalId && t.accountId === t.toAccountId));
  return {
    ...st,
    accounts: st.accounts
      .filter((a) => a.id !== id)
      .map((a) => (a.id === to ? { ...a, start: fromMinor(toMinor(a.start) + toMinor(from.start)) } : a)),
    transactions,
    recurring: st.recurring.map((r) => (r.accountId === id ? { ...r, accountId: to } : r)),
  };
}

/**
 * Удалить счёт вместе с его доходами и расходами (E12).
 * Переводы на другие счета и в копилки остаются — иначе изменились бы чужие балансы
 * (раньше при удалении пропадали деньги из копилок). Капитал уменьшается ровно на баланс счёта.
 */
export function deleteAccountDrop(st: State, id: string): State {
  return {
    ...st,
    accounts: st.accounts.filter((a) => a.id !== id),
    transactions: st.transactions.filter((t) => !(t.type !== "transfer" && t.accountId === id)),
    recurring: st.recurring.filter((r) => r.accountId !== id),
  };
}
