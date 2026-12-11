import type { Account, Budget, DocFolder, Recurring, SavingGoal, State, Transaction } from "./store";

// E13: проверка данных из файла копии (и из памяти телефона). Битые записи отбрасываются,
// а не ломают экраны; всё, что не относится к финансам (задачи, здоровье), сохраняется как есть.

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown) => typeof v === "string" && v.length > 0 && v.length <= 200;
const num = (v: unknown) => typeof v === "number" && Number.isFinite(v) && Math.abs(v) < 1e12;
const date = (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const optStr = (v: unknown) => v === undefined || typeof v === "string";
const round2 = (n: number) => Math.round(n * 100) / 100;

function accounts(v: unknown): Account[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((a) => isObj(a) && str(a.id) && str(a.name))
    .map((a) => ({
      ...a,
      id: a.id as string,
      name: a.name as string,
      start: num(a.start) ? round2(a.start as number) : 0,
      video: num(a.video) ? (a.video as number) : 0,
      kind: ["card", "cash", "savings", "other"].includes(a.kind as string) ? (a.kind as Account["kind"]) : undefined,
    }));
}

function transactions(v: unknown): Transaction[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter(
      (t) =>
        isObj(t) &&
        str(t.id) &&
        ["expense", "income", "transfer"].includes(t.type as string) &&
        num(t.amount) &&
        (t.amount as number) > 0 &&
        date(t.date) &&
        typeof t.accountId === "string" &&
        typeof t.category === "string" &&
        optStr(t.note) &&
        optStr(t.toAccountId) &&
        optStr(t.goalId),
    )
    .map((t) => ({ ...(t as Transaction), amount: round2(t.amount as number) }));
}

function recurring(v: unknown): Recurring[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter(
      (r) =>
        isObj(r) &&
        str(r.id) &&
        str(r.name) &&
        ["expense", "income"].includes(r.type as string) &&
        num(r.amount) &&
        (r.amount as number) > 0 &&
        num(r.day) &&
        typeof r.accountId === "string",
    )
    .map((r) => ({
      ...(r as Recurring),
      amount: round2(r.amount as number),
      day: Math.min(31, Math.max(1, Math.round(r.day as number))),
      category: typeof r.category === "string" ? r.category : "Другое",
      paid: Array.isArray(r.paid) ? (r.paid as unknown[]).filter((m): m is string => typeof m === "string") : [],
      createdAt: date(r.createdAt) ? (r.createdAt as string) : undefined,
    }));
}

function savings(v: unknown): SavingGoal[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((g) => isObj(g) && str(g.id) && str(g.name) && num(g.target))
    .map((g) => ({ id: g.id as string, name: g.name as string, target: round2(g.target as number), deadline: date(g.deadline) ? (g.deadline as string) : undefined }));
}

function budgets(v: unknown): Budget[] {
  if (!Array.isArray(v)) return [];
  return v.filter((b) => isObj(b) && str(b.category) && num(b.limit) && (b.limit as number) > 0) as Budget[];
}

function folders(v: unknown, fallback: DocFolder[]): DocFolder[] {
  if (!Array.isArray(v)) return fallback;
  return v
    .filter((f) => isObj(f) && str(f.id) && str(f.name))
    .map((f) => ({ ...(f as DocFolder), files: Array.isArray(f.files) ? (f.files as DocFolder["files"]).filter((x) => isObj(x) && str(x.id)) : [] }));
}

export type CleanReport = { transactions: number; dropped: number };

/** Привести данные к правильному виду. Бросает ошибку, только если это вообще не копия ayra. */
export function sanitizeState(raw: unknown, defaults: State): { state: State; report: CleanReport } {
  if (!isObj(raw) || raw.version !== 1) throw new Error("Это не файл копии ayra");
  const counts = (k: string) => (Array.isArray(raw[k]) ? (raw[k] as unknown[]).length : 0);
  const st: State = {
    ...defaults,
    ...raw, // задачи, здоровье и прочие старые поля сохраняются
    version: 1,
    accounts: accounts(raw.accounts),
    transactions: transactions(raw.transactions),
    recurring: recurring(raw.recurring),
    savings: savings(raw.savings),
    budgets: budgets(raw.budgets),
    folders: folders(raw.folders, defaults.folders),
    currency: typeof raw.currency === "string" && raw.currency.length <= 6 ? raw.currency : defaults.currency,
    dismissed: isObj(raw.dismissed) ? (raw.dismissed as Record<string, string>) : undefined,
  } as State;
  if (!st.accounts.length) st.accounts = defaults.accounts;
  const dropped =
    counts("accounts") - (Array.isArray(raw.accounts) ? st.accounts.length : 0) +
    counts("transactions") - st.transactions.length +
    counts("recurring") - st.recurring.length +
    counts("savings") - st.savings.length +
    counts("budgets") - st.budgets.length;
  return { state: st, report: { transactions: st.transactions.length, dropped: Math.max(0, dropped) } };
}
