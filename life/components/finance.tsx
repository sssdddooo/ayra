"use client";

import { roundMoney } from "@/lib/money";
import { useState } from "react";
import { usePrivacy } from "@/components/privacy";
import {
  ArrowLeftRight,
  Briefcase,
  Bus,
  ChevronLeft,
  ChevronRight,
  Circle,
  Coffee,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  Percent,
  PiggyBank,
  Repeat,
  Shirt,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, update, type State, type Transaction, type TxType } from "@/lib/store";
import { addDays, monthKey, monthLabel, shortDate, todayKey, weekday } from "@/lib/date";
import { fmtMoney, parseNum, uid } from "@/lib/format";
import { shiftMonth } from "@/lib/finance";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------- иконки категорий
const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Продукты: ShoppingCart,
  Кафе: Coffee,
  Транспорт: Bus,
  Жильё: Home,
  Связь: Smartphone,
  Здоровье: HeartPulse,
  Одежда: Shirt,
  Развлечения: Gamepad2,
  Подписки: Repeat,
  Образование: GraduationCap,
  Красота: Sparkles,
  Подарки: Gift,
  Зарплата: Briefcase,
  Подработка: Laptop,
  Кэшбэк: Percent,
  Проценты: TrendingUp,
  Перевод: ArrowLeftRight,
  Копилка: PiggyBank,
};

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Circle;
  return (
    <span className={cn("grid size-10 shrink-0 place-items-center rounded-full bg-surface", className)}>
      <Icon className="size-[18px]" />
    </span>
  );
}

// ---------------------------------------------------------------- выбор месяца
export function MonthNav({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  return (
    <div className="flex items-center justify-between">
      <Button variant="ghost" size="icon" aria-label="Предыдущий месяц" onClick={() => onChange(shiftMonth(month, -1))}>
        <ChevronLeft />
      </Button>
      <button className="h-11 rounded-field px-3 text-body font-semibold active:bg-surface" onClick={() => onChange(monthKey(todayKey()))}>
        {monthLabel(month)}
      </button>
      <Button variant="ghost" size="icon" aria-label="Следующий месяц" onClick={() => onChange(shiftMonth(month, 1))}>
        <ChevronRight />
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------- строка операции
export function txTitle(s: State, t: Transaction) {
  if (t.type !== "transfer") return t.note || t.category;
  const g = t.goalId ? s.savings.find((x) => x.id === t.goalId)?.name ?? "копилка" : null;
  if (g && t.accountId) return t.note || `В копилку «${g}»`;
  if (g) return t.note || `Из копилки «${g}»`;
  return t.note || "Перевод";
}

function txSub(s: State, t: Transaction) {
  const acc = (id?: string) => s.accounts.find((a) => a.id === id)?.name ?? "удалённый счёт";
  if (t.type === "transfer") {
    if (t.goalId && t.accountId) return acc(t.accountId);
    if (t.goalId) return `на ${acc(t.toAccountId)}`;
    return `${acc(t.accountId)} → ${acc(t.toAccountId)}`;
  }
  return `${t.note ? `${t.category} · ` : ""}${acc(t.accountId)}`;
}

/** Короткая дата для списков: «сегодня», «вчера», «9 дек». */
export function dayLabel(k: string) {
  const today = todayKey();
  if (k === today) return "сегодня";
  if (k === addDays(today, -1)) return "вчера";
  if (k === addDays(today, 1)) return "завтра";
  return shortDate(k);
}

export function TxRow({ s, t, onClick, withDate }: { s: State; t: Transaction; onClick?: () => void; withDate?: boolean }) {
  const icon = t.type === "transfer" ? (t.goalId ? "Копилка" : "Перевод") : t.category;
  return (
    <li>
      <button type="button" onClick={onClick} className="flex w-full items-center gap-3 py-2.5 text-left active:opacity-70">
        <CategoryIcon name={icon} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-body">{txTitle(s, t)}</p>
          <p className="truncate text-caption text-muted-foreground">
            {withDate ? `${dayLabel(t.date)} · ` : ""}
            {t.date > todayKey() ? "запланировано · " : ""}
            {txSub(s, t)}
          </p>
        </div>
        <span
          className={cn(
            "num shrink-0 text-body font-semibold",
            t.type === "transfer" && "text-muted-foreground",
          )}
        >
          {t.type === "income" ? "+" : t.type === "expense" ? "−" : ""}
          {fmtMoney(t.amount, s.currency)}
        </span>
      </button>
    </li>
  );
}

/** Операции, сгруппированные по дням (новые сверху). */
export function TxDays({ s, list, onEdit }: { s: State; list: Transaction[]; onEdit: (t: Transaction) => void }) {
  const sorted = [...list].sort((a, b) => b.date.localeCompare(a.date));
  const byDay = new Map<string, Transaction[]>();
  for (const t of sorted) byDay.set(t.date, [...(byDay.get(t.date) ?? []), t]);
  return (
    <div>
      {[...byDay.entries()].map(([day, items]) => {
        const net = items.reduce((x, t) => roundMoney(x + (t.type === "income" ? t.amount : t.type === "expense" ? -t.amount : 0)), 0);
        return (
          <div key={day} className="mb-1">
            <p className="flex justify-between py-1.5 text-caption text-muted-foreground">
              <span>
                {day === todayKey() ? "Сегодня" : `${weekday(day)}, ${shortDate(day)}`}
                {day > todayKey() ? " · запланировано" : ""}
              </span>
              {net ? (
                <span className="num">
                  {net > 0 ? "+" : ""}
                  {fmtMoney(net, s.currency)}
                </span>
              ) : null}
            </p>
            <ul className="divide-y divide-border">
              {items.map((t) => (
                <TxRow key={t.id} s={s} t={t} onClick={() => onEdit(t)} />
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------- форма операции (новая и правка)
const endOf = (t?: Transaction, side: "from" | "to" = "from") => {
  if (!t || t.type !== "transfer") return "";
  if (side === "from") return t.accountId ? `a:${t.accountId}` : t.goalId ? `g:${t.goalId}` : "";
  return t.toAccountId ? `a:${t.toAccountId}` : t.goalId ? `g:${t.goalId}` : "";
};

export function TxForm({
  s,
  initial,
  defaultType = "expense",
  defaultGoal,
  goalOut,
  draft,
  submitLabel,
  onDone,
}: {
  s: State;
  initial?: Transaction;
  /** Черновик новой операции (из помощника или Siri): поля заполнены, сохраняется как новая. */
  draft?: Partial<Transaction>;
  submitLabel?: string;
  defaultType?: TxType;
  /** Открыть сразу как пополнение этой копилки. */
  defaultGoal?: string;
  /** Вместе с defaultGoal: снять деньги из копилки на счёт. */
  goalOut?: boolean;
  onDone?: (tx: Transaction) => void;
}) {
  const privacy = usePrivacy();
  const pre = initial ?? draft;
  const [type, setType] = useState<TxType>(pre?.type ?? (defaultGoal ? "transfer" : defaultType));
  const [amount, setAmount] = useState(pre?.amount ? String(pre.amount) : "");
  const [category, setCategory] = useState(
    pre?.type !== "transfer" && pre?.category
      ? pre.category
      : ((pre?.type ?? defaultType) === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES)[0],
  );
  const [accountId, setAccountId] = useState(pre?.accountId || s.accounts[0]?.id || "");
  const firstAcc = s.accounts[0] ? `a:${s.accounts[0].id}` : "";
  const [from, setFrom] = useState(endOf(initial, "from") || (defaultGoal && goalOut ? `g:${defaultGoal}` : firstAcc));
  const [to, setTo] = useState(
    endOf(initial, "to") ||
      (defaultGoal
        ? goalOut
          ? firstAcc
          : `g:${defaultGoal}`
        : s.accounts[1]
          ? `a:${s.accounts[1].id}`
          : s.savings[0]
            ? `g:${s.savings[0].id}`
            : ""),
  );
  const [date, setDate] = useState(pre?.date ?? todayKey());
  const [note, setNote] = useState(pre?.note ?? "");
  const [error, setError] = useState("");
  const cats = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const acc = s.accounts.some((a) => a.id === accountId) ? accountId : s.accounts[0]?.id;

  const ends = [
    ...s.accounts.map((a) => ({ value: `a:${a.id}`, label: a.name })),
    ...s.savings.map((g) => ({ value: `g:${g.id}`, label: `Копилка «${g.name}»` })),
  ];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = parseNum(amount);
    if (!Number.isFinite(n) || n <= 0) return setError("Введите сумму больше нуля.");
    let tx: Transaction;
    const id = initial?.id ?? uid();
    const base = { id, amount: Math.round(n * 100) / 100, date, note: note.trim() || undefined };
    if (type === "transfer") {
      if (!from || !to || from === to) return setError("Выберите разные «откуда» и «куда».");
      if (from.startsWith("g:") && to.startsWith("g:")) return setError("Между копилками переводить нельзя — сначала на счёт.");
      const [fk, fid] = from.split(":");
      const [tk, tid] = to.split(":");
      tx = {
        ...base,
        type: "transfer",
        category: "Перевод",
        accountId: fk === "a" ? fid : "",
        toAccountId: tk === "a" ? tid : undefined,
        goalId: fk === "g" ? fid : tk === "g" ? tid : undefined,
      };
    } else {
      if (!acc) return setError("Сначала добавьте счёт.");
      tx = { ...base, type, category, accountId: acc };
    }
    update((st) => ({
      ...st,
      transactions: initial ? st.transactions.map((x) => (x.id === id ? tx : x)) : [...st.transactions, tx],
    }));
    onDone?.(tx);
  };

  if (privacy) return <p className="text-sub">Черновик сохранён в памяти. Отключите приватность для редактирования.</p>;

  return (
    <form className="space-y-3" onSubmit={submit}>
      <Segmented
        value={type}
        onChange={(t) => {
          setType(t);
          setError("");
          if (t !== "transfer") setCategory((t === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES)[0]);
        }}
        options={[
          { value: "expense", label: "Расход" },
          { value: "income", label: "Доход" },
          { value: "transfer", label: "Перевод" },
        ]}
      />
      <Input
        inputMode="decimal"
        placeholder={`0 ${s.currency}`}
        value={amount}
        onChange={(e) => {
          setAmount(e.target.value);
          setError("");
        }}
        aria-label="Сумма"
        className="h-14 text-center text-display font-bold"
      />

      {type === "transfer" ? (
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="text-caption text-muted-foreground">Откуда</span>
            <Select value={from} onChange={(e) => setFrom(e.target.value)}>
              {ends.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </label>
          <label className="space-y-1">
            <span className="text-caption text-muted-foreground">Куда</span>
            <Select value={to} onChange={(e) => setTo(e.target.value)}>
              {ends.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </label>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Категория">
            {cats.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={category === c}
                onClick={() => setCategory(c)}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-tile px-1 py-2 text-[11px] leading-tight transition-colors",
                  category === c ? "bg-primary text-primary-foreground" : "bg-surface text-muted-foreground",
                )}
              >
                <CategoryIcon name={c} className={cn("size-8 bg-transparent", category === c && "text-primary-foreground")} />
                <span className="w-full truncate text-center">{c}</span>
              </button>
            ))}
          </div>
          {s.accounts.length > 1 ? (
            <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1" role="radiogroup" aria-label="Счёт">
              {s.accounts.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  role="radio"
                  aria-checked={acc === a.id}
                  onClick={() => setAccountId(a.id)}
                  className={cn(
                    "h-9 shrink-0 rounded-full px-3.5 text-sub font-medium",
                    acc === a.id ? "bg-primary text-primary-foreground" : "bg-surface text-muted-foreground",
                  )}
                >
                  {a.name}
                </button>
              ))}
            </div>
          ) : null}
        </>
      )}

      <div className="grid grid-cols-2 gap-2">
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value || todayKey())} aria-label="Дата" />
        <Input placeholder="Заметка" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Заметка" />
      </div>
      {error ? <p className="text-sub text-muted-foreground">{error}</p> : null}
      <div className="flex gap-2">
        {initial ? (
          <Button
            type="button"
            variant="secondary"
            size="icon"
            className="size-11 shrink-0"
            aria-label="Удалить операцию"
            onClick={() => {
              if (!confirm("Удалить операцию?")) return;
              update((st) => ({ ...st, transactions: st.transactions.filter((x) => x.id !== initial.id) }));
              onDone?.(initial);
            }}
          >
            <Trash2 />
          </Button>
        ) : null}
        <Button type="submit" className="h-11 flex-1">
          {submitLabel ?? (initial ? "Сохранить" : "Добавить")}
        </Button>
      </div>
    </form>
  );
}
