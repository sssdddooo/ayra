"use client";

import { roundMoney } from "@/lib/money";
import { useState } from "react";
import { CalendarClock, Check, Minus, Pencil, PiggyBank, Plus, Repeat, Target, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Segmented } from "@/components/ui/segmented";
import { Sheet } from "@/components/ui/sheet";
import { Empty } from "@/components/empty";
import { CategoryIcon, TxForm, TxRow } from "@/components/finance";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, update, useAppState, type Recurring, type SavingGoal, type State, type Transaction } from "@/lib/store";
import { addDays, monthKey, monthLabel, shortDate, todayKey } from "@/lib/date";
import { fmtMoney, parseNum, uid } from "@/lib/format";
import { byCategory, daysUntil, futureTransactions, goalSaved, payRecurring, plural, recurringStatus } from "@/lib/finance";
import { sumMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

/** Планы: лимиты на месяц, регулярные платежи и копилки. */
export function PlansView() {
  const s = useAppState();
  return (
    <main>
      <PageHeader title="Планы" subtitle={monthLabel(monthKey(todayKey()))} />
      <section className="space-y-[var(--panel-gap)] px-[var(--page-gutter)]">
        <Goals s={s} />
        <Payments s={s} />
        <OneOff s={s} />
        <Limits s={s} />
      </section>
    </main>
  );
}

// ---------------------------------------------------------------- копилки
function Goals({ s }: { s: State }) {
  const [adding, setAdding] = useState(false);
  const [move, setMove] = useState<{ id: string; out: boolean } | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const editGoal = s.savings.find((g) => g.id === editing);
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
                  <Button size="sm" className="min-w-0 flex-1 px-3" onClick={() => setMove({ id: g.id, out: false })}>
                    <Plus /> Пополнить
                  </Button>
                  <Button size="sm" variant="secondary" className="min-w-0 flex-1 px-3" disabled={saved <= 0} onClick={() => setMove({ id: g.id, out: true })}>
                    <Minus /> Снять
                  </Button>
                  <Button size="icon" variant="ghost" className="size-10 shrink-0" aria-label={`Изменить копилку ${g.name}`} onClick={() => setEditing(g.id)}>
                    <Pencil className="text-ink-3" />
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
        {adding ? <GoalForm s={s} onDone={() => setAdding(false)} /> : null}
      </Sheet>
      <Sheet open={!!editGoal} onClose={() => setEditing(null)} title="Копилка">
        {editGoal ? <GoalForm key={editGoal.id} s={s} initial={editGoal} onDone={() => setEditing(null)} /> : null}
      </Sheet>
      <Sheet open={!!move} onClose={() => setMove(null)} title={move?.out ? "Снять из копилки" : "Пополнить копилку"}>
        {move ? <TxForm key={move.id + move.out} s={s} defaultGoal={move.id} goalOut={move.out} onDone={() => setMove(null)} /> : null}
      </Sheet>
    </Card>
  );
}

function GoalForm({ s, initial, onDone }: { s: State; initial?: SavingGoal; onDone: () => void }) {
  const [name, setName] = useState(initial?.name ?? "");
  const [target, setTarget] = useState(initial ? String(initial.target) : "");
  const [deadline, setDeadline] = useState(initial?.deadline ?? "");
  const [back, setBack] = useState(s.accounts[0]?.id ?? "");
  const [error, setError] = useState("");
  const saved = initial ? goalSaved(s, initial.id) : 0;
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const n = parseNum(target);
        if (!name.trim()) return setError("Назовите цель.");
        if (!Number.isFinite(n) || n <= 0) return setError("Введите сумму цели больше нуля.");
        const g: SavingGoal = { id: initial?.id ?? uid(), name: name.trim(), target: n, deadline: deadline || undefined };
        update((st) => ({
          ...st,
          savings: initial ? st.savings.map((x) => (x.id === g.id ? g : x)) : [...st.savings, g],
        }));
        onDone();
      }}
    >
      <Field label="Название">
        <Input placeholder="На что копим? Например, «Отпуск»" value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label={`Сколько нужно, ${s.currency}`}>
        <Input inputMode="decimal" placeholder="100 000" value={target} onChange={(e) => setTarget(e.target.value)} />
      </Field>
      <Field label="К какой дате (необязательно)">
        <Input type="date" value={deadline} min={todayKey()} onChange={(e) => setDeadline(e.target.value)} />
      </Field>
      {error ? <p className="text-sub text-ink-2">{error}</p> : null}
      <Button type="submit" className="w-full">
        {initial ? "Сохранить" : "Создать"}
      </Button>
      {initial ? (
        <div className="space-y-2 border-t border-line pt-4">
          {saved > 0 && s.accounts.length ? (
            <Field label={`При удалении ${fmtMoney(saved, s.currency)} вернутся на счёт`}>
              <Select value={back} onChange={(e) => setBack(e.target.value)}>
                {s.accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}
          <Button
            variant="outline"
            className="w-full"
            onClick={() => {
              const acc = s.accounts.find((a) => a.id === back);
              if (saved > 0 && !acc) return setError("Сначала добавьте счёт, куда вернуть деньги.");
              if (!confirm(saved > 0 ? `Удалить копилку? ${fmtMoney(saved, s.currency)} вернутся на «${acc!.name}».` : "Удалить копилку?")) return;
              update((st) => ({
                ...st,
                savings: st.savings.filter((x) => x.id !== initial.id),
                // деньги не исчезают: возвращаем остаток переводом на выбранный счёт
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
                          toAccountId: acc!.id,
                          goalId: initial.id,
                          date: todayKey(),
                          note: `Закрыта копилка «${initial.name}»`,
                        },
                      ]
                    : st.transactions,
              }));
              onDone();
            }}
          >
            <Trash2 /> Удалить копилку
          </Button>
        </div>
      ) : null}
    </form>
  );
}

// ---------------------------------------------------------------- регулярные платежи
function Payments({ s }: { s: State }) {
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const editR = s.recurring.find((r) => r.id === editing);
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
                <button
                  type="button"
                  className="flex min-w-0 flex-1 items-center gap-3 text-left active:opacity-70"
                  onClick={() => setEditing(r.id)}
                  aria-label={`Изменить ${r.name}`}
                >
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
                </button>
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
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty text="Добавьте подписки и счета — приложение напомнит на главной, когда платить, и учтёт их в дневном лимите." />
      )}
      {list.length ? <p className="mt-2 text-caption text-ink-3">Нажмите на платёж, чтобы изменить сумму, день или удалить его.</p> : null}
      <Sheet open={adding} onClose={() => setAdding(false)} title="Регулярный платёж">
        {adding ? <RecurringForm s={s} onDone={() => setAdding(false)} /> : null}
      </Sheet>
      <Sheet open={!!editR} onClose={() => setEditing(null)} title="Регулярный платёж">
        {editR ? <RecurringForm key={editR.id} s={s} initial={editR} onDone={() => setEditing(null)} /> : null}
      </Sheet>
    </Card>
  );
}

function RecurringForm({ s, initial, onDone }: { s: State; initial?: Recurring; onDone: () => void }) {
  const [type, setType] = useState<Recurring["type"]>(initial?.type ?? "expense");
  const [name, setName] = useState(initial?.name ?? "");
  const [amount, setAmount] = useState(initial ? String(initial.amount) : "");
  const [category, setCategory] = useState(initial?.category ?? "Подписки");
  const [accountId, setAccountId] = useState(initial?.accountId ?? s.accounts[0]?.id ?? "");
  const [day, setDay] = useState(String(initial?.day ?? new Date().getDate()));
  const [error, setError] = useState("");
  const cats = type === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const n = parseNum(amount);
        const dd = Math.round(parseNum(day));
        if (!name.trim()) return setError("Введите название.");
        if (!Number.isFinite(n) || n <= 0) return setError("Введите сумму больше нуля.");
        if (!Number.isFinite(dd) || dd < 1 || dd > 31) return setError("День месяца — число от 1 до 31.");
        if (!accountId) return setError("Сначала добавьте счёт.");
        const r: Recurring = {
          id: initial?.id ?? uid(),
          name: name.trim(),
          type,
          amount: n,
          category,
          accountId,
          day: dd,
          // отметки об оплате и дата создания сохраняются при правке
          paid: initial?.paid ?? [],
          createdAt: initial ? initial.createdAt : todayKey(),
        };
        update((st) => ({
          ...st,
          recurring: initial ? st.recurring.map((x) => (x.id === r.id ? r : x)) : [...st.recurring, r],
        }));
        onDone();
      }}
    >
      <Segmented
        value={type}
        onChange={(t) => {
          setType(t);
          setCategory(t === "expense" ? "Подписки" : "Зарплата");
          setError("");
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
      {error ? <p className="text-sub text-ink-2">{error}</p> : null}
      <Button type="submit" className="w-full">
        {initial ? "Сохранить" : "Добавить"}
      </Button>
      {initial ? (
        <Button
          variant="outline"
          className="w-full"
          onClick={() => {
            if (!confirm(`Удалить «${initial.name}»? Прошлые операции останутся.`)) return;
            update((st) => ({ ...st, recurring: st.recurring.filter((x) => x.id !== initial.id) }));
            onDone();
          }}
        >
          <Trash2 /> Удалить платёж
        </Button>
      ) : null}
    </form>
  );
}

// ---------------------------------------------------------------- разовые планы (операции с будущей датой)
function OneOff({ s }: { s: State }) {
  const [adding, setAdding] = useState(false);
  const [edit, setEdit] = useState<Transaction | null>(null);
  const list = futureTransactions(s);
  const out = sumMoney(list.filter((t) => t.type === "expense").map((t) => t.amount));
  const inc = sumMoney(list.filter((t) => t.type === "income").map((t) => t.amount));
  const cur = s.currency;
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <CalendarClock className="size-4" />
          <div>
            <CardTitle>Разовые планы</CardTitle>
            <CardDescription>
              {list.length
                ? `Впереди: ${out ? `−${fmtMoney(out, cur)}` : ""}${out && inc ? " · " : ""}${inc ? `+${fmtMoney(inc, cur)}` : ""}`
                : "Крупная покупка, отпуск, налог, ожидаемый аванс"}
            </CardDescription>
          </div>
        </div>
        <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
          <Plus /> План
        </Button>
      </CardHeader>
      {list.length ? (
        <ul className="divide-y divide-border">
          {list.map((t) => (
            <TxRow key={t.id} s={s} t={t} withDate onClick={() => setEdit(t)} />
          ))}
        </ul>
      ) : (
        <Empty text="Запишите будущую трату с датой — она не тронет баланс до своего дня, но сразу уменьшит дневной лимит, если она в этом месяце." />
      )}
      {list.length ? (
        <p className="mt-2 text-caption text-ink-3">
          В свой день план станет обычной операцией. Если оплатили раньше — откройте его и поставьте сегодняшнюю дату.
        </p>
      ) : null}
      <Sheet open={adding} onClose={() => setAdding(false)} title="Разовый план">
        {adding ? (
          <TxForm s={s} draft={{ type: "expense", date: addDays(todayKey(), 7) }} submitLabel="Запланировать" onDone={() => setAdding(false)} />
        ) : null}
      </Sheet>
      <Sheet open={!!edit} onClose={() => setEdit(null)} title="Разовый план">
        {edit ? <TxForm key={edit.id} s={s} initial={edit} onDone={() => setEdit(null)} /> : null}
      </Sheet>
    </Card>
  );
}

// ---------------------------------------------------------------- лимиты по категориям
function Limits({ s }: { s: State }) {
  const [cat, setCat] = useState(EXPENSE_CATEGORIES[0]);
  const [limit, setLimit] = useState("");
  const month = monthKey(todayKey());
  // только наступившие расходы месяца, в копейках (как везде в приложении)
  const spentMap = new Map(byCategory(s, month));
  const spent = (c: string) => spentMap.get(c) ?? 0;
  const totalLimit = sumMoney(s.budgets.map((b) => b.limit));
  const totalSpent = sumMoney(s.budgets.map((b) => spent(b.category)));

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
                    <button
                      type="button"
                      className="-my-2 inline-flex h-10 items-center font-medium underline decoration-ink-4 decoration-dotted underline-offset-4"
                      onClick={() => {
                        setCat(b.category);
                        setLimit(String(b.limit));
                      }}
                      aria-label={`Изменить лимит ${b.category}`}
                    >
                      {b.category}
                    </button>
                    <span className="flex items-center gap-1">
                      <span className={cn("num", over ? "text-foreground" : "text-muted-foreground")}>
                        {fmtMoney(sp, s.currency)} / {fmtMoney(b.limit, s.currency)}
                      </span>
                      <button
                        aria-label={`Убрать лимит ${b.category}`}
                        className="grid size-9 place-items-center text-muted-foreground"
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
      {s.budgets.length ? <p className="mt-3 text-caption text-ink-3">Нажмите на название категории, чтобы изменить лимит.</p> : null}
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
        <Button type="submit" size="icon" className="size-12 shrink-0" aria-label="Сохранить лимит">
          <Plus />
        </Button>
      </form>
    </Card>
  );
}
