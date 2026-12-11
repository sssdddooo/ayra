"use client";

import { roundMoney } from "@/lib/money";
import { useState } from "react";
import { Check, Minus, PiggyBank, Plus, Repeat, Target, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Segmented } from "@/components/ui/segmented";
import { Sheet } from "@/components/ui/sheet";
import { Empty } from "@/components/empty";
import { CategoryIcon, TxForm } from "@/components/finance";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, update, useAppState, type Recurring, type State } from "@/lib/store";
import { monthKey, monthLabel, shortDate, todayKey } from "@/lib/date";
import { fmtMoney, parseNum, uid } from "@/lib/format";
import { daysUntil, goalSaved, payRecurring, plural, recurringStatus } from "@/lib/finance";
import { cn } from "@/lib/utils";

/** Планы: лимиты на месяц, регулярные платежи и копилки. */
export function PlansView() {
  const s = useAppState();
  return (
    <main>
      <PageHeader title="Планы" subtitle={monthLabel(monthKey(todayKey()))} />
      <section className="space-y-3 px-4">
        <Goals s={s} />
        <Payments s={s} />
        <Limits s={s} />
      </section>
    </main>
  );
}

// ---------------------------------------------------------------- копилки
function Goals({ s }: { s: State }) {
  const [adding, setAdding] = useState(false);
  const [move, setMove] = useState<{ id: string; out: boolean } | null>(null);
  const cur = s.currency;
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <PiggyBank className="size-4" />
          <div>
            <CardTitle>Копилки</CardTitle>
            <CardDescription>Откладывайте на цель со своих счетов</CardDescription>
          </div>
        </div>
        <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
          <Plus /> Цель
        </Button>
      </CardHeader>
      {s.savings.length ? (
        <ul className="space-y-4">
          {s.savings.map((g) => {
            const saved = goalSaved(s, g.id);
            const pct = g.target ? (saved / g.target) * 100 : 0;
            const left = Math.max(0, g.target - saved);
            const months = g.deadline ? Math.max(1, Math.ceil(daysUntil(g.deadline) / 30.4)) : null;
            return (
              <li key={g.id} className="rounded-tile bg-surface p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-headline font-semibold">{g.name}</p>
                    <p className="num text-sub text-muted-foreground">
                      {fmtMoney(saved, cur)} из {fmtMoney(g.target, cur)}
                    </p>
                  </div>
                  <span className="num text-title font-bold">{Math.min(100, Math.round(pct))}%</span>
                </div>
                <Progress value={pct} className="mt-3" />
                <p className="mt-2 text-caption text-muted-foreground">
                  {left === 0
                    ? "Цель достигнута 🎉"
                    : months && g.deadline
                      ? `До ${shortDate(g.deadline)}: откладывайте ≈ ${fmtMoney(left / months, cur, "never")} в месяц`
                      : `Осталось ${fmtMoney(left, cur)}`}
                </p>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" className="flex-1" onClick={() => setMove({ id: g.id, out: false })}>
                    <Plus /> Пополнить
                  </Button>
                  <Button size="sm" variant="secondary" className="flex-1" disabled={saved <= 0} onClick={() => setMove({ id: g.id, out: true })}>
                    <Minus /> Снять
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Удалить копилку ${g.name}`}
                    onClick={() => {
                      const back = s.accounts[0];
                      if (saved > 0 && !back) return;
                      if (!confirm(saved > 0 ? `Удалить копилку? ${fmtMoney(saved, cur)} вернутся на счёт «${back.name}».` : "Удалить копилку?")) return;
                      update((st) => ({
                        ...st,
                        savings: st.savings.filter((x) => x.id !== g.id),
                        transactions:
                          saved > 0
                            ? [
                                ...st.transactions,
                                {
                                  id: uid(),
                                  type: "transfer",
                                  amount: saved,
                                  category: "Перевод",
                                  accountId: "",
                                  toAccountId: back.id,
                                  goalId: g.id,
                                  date: todayKey(),
                                  note: `Закрыта копилка «${g.name}»`,
                                },
                              ]
                            : st.transactions,
                      }));
                    }}
                  >
                    <Trash2 className="text-muted-foreground" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty text="Например: «Отпуск — 100 000 ₽ к июлю». Приложение посчитает, сколько откладывать в месяц." />
      )}

      <Sheet open={adding} onClose={() => setAdding(false)} title="Новая копилка">
        <GoalForm s={s} onDone={() => setAdding(false)} />
      </Sheet>
      <Sheet open={!!move} onClose={() => setMove(null)} title={move?.out ? "Снять из копилки" : "Пополнить копилку"}>
        {move ? <TxForm key={move.id + move.out} s={s} defaultGoal={move.id} goalOut={move.out} onDone={() => setMove(null)} /> : null}
      </Sheet>
    </Card>
  );
}

function GoalForm({ s, onDone }: { s: State; onDone: () => void }) {
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [deadline, setDeadline] = useState("");
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const n = parseNum(target);
        if (!name.trim() || !Number.isFinite(n) || n <= 0) return;
        update((st) => ({
          ...st,
          savings: [...st.savings, { id: uid(), name: name.trim(), target: n, deadline: deadline || undefined }],
        }));
        onDone();
      }}
    >
      <Input placeholder="На что копим? Например, «Отпуск»" value={name} onChange={(e) => setName(e.target.value)} aria-label="Название" />
      <Input inputMode="decimal" placeholder={`Сколько нужно, ${s.currency}`} value={target} onChange={(e) => setTarget(e.target.value)} aria-label="Сумма цели" />
      <label className="block space-y-1">
        <span className="text-caption text-muted-foreground">К какой дате (необязательно)</span>
        <Input type="date" value={deadline} min={todayKey()} onChange={(e) => setDeadline(e.target.value)} />
      </label>
      <Button type="submit" className="w-full">
        Создать
      </Button>
    </form>
  );
}

// ---------------------------------------------------------------- регулярные платежи
function Payments({ s }: { s: State }) {
  const [adding, setAdding] = useState(false);
  const cur = s.currency;
  const out = s.recurring.filter((r) => r.type === "expense").reduce((x, r) => roundMoney(x + r.amount), 0);
  const inc = s.recurring.filter((r) => r.type === "income").reduce((x, r) => roundMoney(x + r.amount), 0);
  const list = [...s.recurring].sort((a, b) => a.day - b.day);
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Repeat className="size-4" />
          <div>
            <CardTitle>Регулярные платежи</CardTitle>
            <CardDescription>
              {s.recurring.length
                ? `В месяц: −${fmtMoney(out, cur)}${inc ? ` · +${fmtMoney(inc, cur)}` : ""}`
                : "Подписки, аренда, зарплата"}
            </CardDescription>
          </div>
        </div>
        <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
          <Plus /> Платёж
        </Button>
      </CardHeader>
      {list.length ? (
        <ul className="divide-y divide-border">
          {list.map((r) => {
            // E3: если платёж добавлен после своей даты, ждём его уже в следующем месяце
            const { m: rm, date, paid } = recurringStatus(r);
            const d = daysUntil(date);
            return (
              <li key={r.id} className="flex items-center gap-3 py-2.5">
                <CategoryIcon name={r.category} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-body">{r.name}</p>
                  <p className={cn("text-caption", !paid && d < 0 ? "text-foreground" : "text-muted-foreground")}>
                    {r.day}-го числа{rm !== monthKey(todayKey()) ? ` · ${shortDate(date)}` : ""} ·{" "}
                    {paid
                      ? r.type === "income"
                        ? "получено"
                        : "оплачено"
                      : d < 0
                        ? "просрочено"
                        : d === 0
                          ? "сегодня"
                          : `через ${d} ${plural(d, "день", "дня", "дней")}`}
                  </p>
                </div>
                <span className="num text-body font-semibold">
                  {r.type === "income" ? "+" : "−"}
                  {fmtMoney(r.amount, cur)}
                </span>
                {paid ? (
                  <span className="grid size-8 place-items-center rounded-full bg-surface" aria-label="Отмечено">
                    <Check className="size-4" />
                  </span>
                ) : (
                  <Button size="sm" variant="secondary" onClick={() => update((st) => payRecurring(st, r, rm, uid()))}>
                    {r.type === "income" ? "Пришло" : "Оплатил"}
                  </Button>
                )}
                <button
                  aria-label={`Удалить ${r.name}`}
                  className="p-1 text-muted-foreground"
                  onClick={() => confirm(`Удалить «${r.name}»? Прошлые операции останутся.`) && update((st) => ({ ...st, recurring: st.recurring.filter((x) => x.id !== r.id) }))}
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty text="Добавьте подписки и счета — приложение напомнит на главной, когда платить, и учтёт их в дневном лимите." />
      )}
      <Sheet open={adding} onClose={() => setAdding(false)} title="Регулярный платёж">
        {adding ? <RecurringForm s={s} onDone={() => setAdding(false)} /> : null}
      </Sheet>
    </Card>
  );
}

function RecurringForm({ s, onDone }: { s: State; onDone: () => void }) {
  const [type, setType] = useState<Recurring["type"]>("expense");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Подписки");
  const [accountId, setAccountId] = useState(s.accounts[0]?.id ?? "");
  const [day, setDay] = useState(String(new Date().getDate()));
  const cats = type === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const n = parseNum(amount);
        const dd = Math.round(parseNum(day));
        if (!name.trim() || !Number.isFinite(n) || n <= 0 || !accountId) return;
        update((st) => ({
          ...st,
          recurring: [
            ...st.recurring,
            {
              id: uid(),
              name: name.trim(),
              type,
              amount: n,
              category,
              accountId,
              day: Math.min(31, Math.max(1, Number.isFinite(dd) ? dd : 1)),
              paid: [],
              createdAt: todayKey(),
            },
          ],
        }));
        onDone();
      }}
    >
      <Segmented
        value={type}
        onChange={(t) => {
          setType(t);
          setCategory(t === "expense" ? "Подписки" : "Зарплата");
        }}
        options={[
          { value: "expense", label: "Платёж" },
          { value: "income", label: "Поступление" },
        ]}
      />
      <Input placeholder={type === "expense" ? "Например, «Интернет»" : "Например, «Зарплата»"} value={name} onChange={(e) => setName(e.target.value)} aria-label="Название" />
      <div className="grid grid-cols-2 gap-2">
        <Input inputMode="decimal" placeholder={`Сумма, ${s.currency}`} value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Сумма" />
        <label className="flex items-center gap-2">
          <Input inputMode="numeric" value={day} onChange={(e) => setDay(e.target.value)} aria-label="День месяца" className="w-16 text-center" />
          <span className="text-sub text-muted-foreground">числа</span>
        </label>
        <Select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Категория">
          {cats.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
        <Select value={accountId} onChange={(e) => setAccountId(e.target.value)} aria-label="Счёт">
          {s.accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </Select>
      </div>
      <Button type="submit" className="w-full">
        Добавить
      </Button>
    </form>
  );
}

// ---------------------------------------------------------------- лимиты по категориям
function Limits({ s }: { s: State }) {
  const [cat, setCat] = useState(EXPENSE_CATEGORIES[0]);
  const [limit, setLimit] = useState("");
  const month = monthKey(todayKey());
  const spent = (c: string) =>
    s.transactions.filter((t) => t.type === "expense" && t.category === c && monthKey(t.date) === month).reduce((x, t) => roundMoney(x + t.amount), 0);
  const totalLimit = s.budgets.reduce((x, b) => x + b.limit, 0);
  const totalSpent = s.budgets.reduce((x, b) => x + spent(b.category), 0);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Target className="size-4" />
          <div>
            <CardTitle>Лимиты на месяц</CardTitle>
            <CardDescription>Сколько готовы тратить по категориям</CardDescription>
          </div>
        </div>
      </CardHeader>
      {s.budgets.length ? (
        <>
          <div className="mb-3 rounded-tile bg-surface p-3">
            <div className="mb-1.5 flex justify-between text-sub">
              <span className="text-muted-foreground">Потрачено из плана</span>
              <span className="num font-medium">
                {fmtMoney(totalSpent, s.currency)} / {fmtMoney(totalLimit, s.currency)}
              </span>
            </div>
            <Progress value={(totalSpent / totalLimit) * 100} over={totalSpent > totalLimit} />
          </div>
          <ul className="space-y-3">
            {s.budgets.map((b) => {
              const sp = spent(b.category);
              const over = sp > b.limit;
              return (
                <li key={b.category}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-sub">
                    <span className="font-medium">{b.category}</span>
                    <span className="flex items-center gap-1">
                      <span className={cn("num", over ? "text-foreground" : "text-muted-foreground")}>
                        {fmtMoney(sp, s.currency)} / {fmtMoney(b.limit, s.currency)}
                      </span>
                      <button
                        aria-label={`Убрать лимит ${b.category}`}
                        className="p-1 text-muted-foreground"
                        onClick={() => update((st) => ({ ...st, budgets: st.budgets.filter((x) => x.category !== b.category) }))}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </span>
                  </div>
                  <Progress value={(sp / b.limit) * 100} over={over} />
                  <p className={cn("mt-1 text-caption", over ? "text-foreground" : "text-muted-foreground")}>
                    {over ? `Перерасход ${fmtMoney(sp - b.limit, s.currency)}` : `Осталось ${fmtMoney(b.limit - sp, s.currency)}`}
                  </p>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <Empty text="Задайте лимит, например «Кафе — 5 000 ₽», и следите, чтобы не выйти за него." />
      )}
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const n = parseNum(limit);
          if (!Number.isFinite(n) || n <= 0) return;
          update((st) => ({ ...st, budgets: [...st.budgets.filter((b) => b.category !== cat), { category: cat, limit: n }] }));
          setLimit("");
        }}
      >
        <Select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Категория" className="flex-1">
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
        <Input inputMode="decimal" placeholder="Лимит" value={limit} onChange={(e) => setLimit(e.target.value)} className="w-28" />
        <Button type="submit" size="icon" className="size-11 shrink-0" aria-label="Сохранить лимит">
          <Plus />
        </Button>
      </form>
    </Card>
  );
}
