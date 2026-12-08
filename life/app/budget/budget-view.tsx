"use client";

import { useState } from "react";
import { Sheet } from "@/components/ui/sheet";
import { ChevronLeft, ChevronRight, Plus, Trash2, PiggyBank, CreditCard, Pencil } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Segmented } from "@/components/ui/segmented";
import { Stat } from "@/components/stat";
import { Donut, PairBars, SERIES } from "@/components/charts";
import { Component as CardCarousel, CARD_VIDEOS } from "@/components/ui/3d-card-carousel";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  update,
  useAppState,
  type State,
  type TxType,
} from "@/lib/store";
import { lastMonths, monthKey, monthLabel, monthShort, shortDate, todayKey, weekday } from "@/lib/date";
import { fmtMoney, parseNum, uid } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Empty } from "@/components/empty";
import { C } from "@/lib/colors";

export function accountBalance(s: State, id: string) {
  const a = s.accounts.find((x) => x.id === id);
  return s.transactions
    .filter((t) => t.accountId === id)
    .reduce((sum, t) => sum + (t.type === "income" ? t.amount : -t.amount), a?.start ?? 0);
}

export function monthTotals(s: State, m: string) {
  let income = 0;
  let expense = 0;
  for (const t of s.transactions) {
    if (monthKey(t.date) !== m) continue;
    if (t.type === "income") income += t.amount;
    else expense += t.amount;
  }
  return { income, expense };
}

function shiftMonth(m: string, dir: number) {
  const [y, mm] = m.split("-").map(Number);
  const d = new Date(y, mm - 1 + dir, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function BudgetView() {
  const s = useAppState();
  const [month, setMonth] = useState(monthKey(todayKey()));
  const cur = s.currency;
  const { income, expense } = monthTotals(s, month);
  const total = s.accounts.reduce((sum, a) => sum + accountBalance(s, a.id), 0);
  const [adding, setAdding] = useState(false);

  return (
    <main>
      <PageHeader
        title="Бюджет"
        subtitle={`Всего на счетах: ${fmtMoney(total, cur)}`}
        right={
          <Button size="sm" onClick={() => setAdding(true)}>
            <Plus /> Операция
          </Button>
        }
      />
      <Sheet open={adding} onClose={() => setAdding(false)} title="Новая операция">
        <AddTransaction s={s} onDone={() => setAdding(false)} />
      </Sheet>
      <section className="space-y-3 px-4">
        <Accounts s={s} />

        <div className="flex items-center justify-between">
          <Button variant="ghost" size="icon" aria-label="Предыдущий месяц" onClick={() => setMonth(shiftMonth(month, -1))}>
            <ChevronLeft />
          </Button>
          <button className="text-body font-semibold" onClick={() => setMonth(monthKey(todayKey()))}>
            {monthLabel(month)}
          </button>
          <Button variant="ghost" size="icon" aria-label="Следующий месяц" onClick={() => setMonth(shiftMonth(month, 1))}>
            <ChevronRight />
          </Button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <Stat label="Доходы" value={<span className="text-headline">{fmtMoney(income, cur)}</span>} />
          <Stat label="Расходы" value={<span className="text-headline">{fmtMoney(expense, cur)}</span>} />
          <Stat
            label="Итог"
            value={
              <span className={cn("text-headline", income - expense > 0 ? "text-good" : income - expense < 0 ? "text-bad" : "")}>
                {income - expense > 0 ? "+" : ""}
                {fmtMoney(income - expense, cur)}
              </span>
            }
          />
        </div>

        <TxList s={s} month={month} onAdd={() => setAdding(true)} />
        <ByCategory s={s} month={month} />
        <Budgets s={s} month={month} />
        <History6 s={s} />
      </section>
    </main>
  );
}


// ---------------------------------------------------------------- счета (3D-карточки)
function Accounts({ s }: { s: State }) {
  const [active, setActive] = useState(0);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [start, setStart] = useState("");
  const [rename, setRename] = useState<string | null>(null);
  const acc = s.accounts[Math.min(active, s.accounts.length - 1)];

  const cards = s.accounts.map((a) => ({
    name: a.name,
    brand: a.name,
    number: fmtMoney(accountBalance(s, a.id), s.currency),
    cvv: String(s.transactions.filter((t) => t.accountId === a.id).length),
    // в режиме экономии энергии карты без видео
    video: s.saver ? "" : CARD_VIDEOS[a.video % CARD_VIDEOS.length],
  }));

  return (
    <Card className="overflow-hidden p-0">
      {cards.length ? (
        <div className="mono-video relative h-[250px]" data-no-swipe>
          <CardCarousel cards={cards} metaLabel="Операций" onActiveChange={setActive} />
        </div>
      ) : null}
      <div className="space-y-3 p-4">
        {acc ? (
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-sub text-muted-foreground">
                <CreditCard className="size-3.5" /> {acc.name}
              </p>
              <p className="num text-display font-bold tracking-tight">{fmtMoney(accountBalance(s, acc.id), s.currency)}</p>
            </div>
            <div className="flex shrink-0">
            <Button variant="ghost" size="icon" aria-label="Переименовать счёт" onClick={() => setRename(acc.name)}>
              <Pencil className="text-muted-foreground" />
            </Button>
            {s.accounts.length > 1 ? (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Удалить счёт"
                onClick={() => {
                  const n = s.transactions.filter((t) => t.accountId === acc.id).length;
                  if (!confirm(`Удалить счёт «${acc.name}»${n ? ` и ${n} операций по нему` : ""}?`)) return;
                  update((st) => ({
                    ...st,
                    accounts: st.accounts.filter((a) => a.id !== acc.id),
                    transactions: st.transactions.filter((t) => t.accountId !== acc.id),
                  }));
                  setActive(0);
                }}
              >
                <Trash2 className="text-muted-foreground" />
              </Button>
            ) : null}
            </div>
          </div>
        ) : null}
        {acc && rename != null ? (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const n = rename.trim();
              if (!n) return;
              update((st) => ({ ...st, accounts: st.accounts.map((a) => (a.id === acc.id ? { ...a, name: n } : a)) }));
              setRename(null);
            }}
          >
            <Input autoFocus value={rename} onChange={(e) => setRename(e.target.value)} aria-label="Название счёта" />
            <Button type="submit" className="shrink-0">
              Сохранить
            </Button>
          </form>
        ) : null}
        {cards.length > 1 ? (
          <p className="text-caption text-muted-foreground">Листайте карты вверх-вниз, чтобы выбрать счёт.</p>
        ) : null}
        {adding ? (
          <form
            className="grid grid-cols-2 gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const n = name.trim();
              if (!n) return;
              const st0 = parseNum(start);
              update((st) => ({
                ...st,
                accounts: [
                  ...st.accounts,
                  { id: uid(), name: n, start: Number.isFinite(st0) ? st0 : 0, video: st.accounts.length },
                ],
              }));
              setName("");
              setStart("");
              setAdding(false);
            }}
          >
            <Input placeholder="Название счёта" value={name} onChange={(e) => setName(e.target.value)} className="col-span-2" />
            <Input
              placeholder="Начальный остаток"
              inputMode="decimal"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              className="col-span-2"
            />
            <Button type="button" variant="secondary" onClick={() => setAdding(false)}>
              Отмена
            </Button>
            <Button type="submit">Добавить</Button>
          </form>
        ) : (
          <Button variant="secondary" className="w-full" onClick={() => setAdding(true)}>
            <Plus /> Новый счёт
          </Button>
        )}
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------- новая операция
export function AddTransaction({ s, onDone }: { s: State; onDone?: () => void }) {
  const [type, setType] = useState<TxType>("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [accountId, setAccountId] = useState(s.accounts[0]?.id ?? "");
  const [date, setDate] = useState(todayKey());
  const [note, setNote] = useState("");
  const cats = type === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  const acc = s.accounts.some((a) => a.id === accountId) ? accountId : s.accounts[0]?.id;

  return (
    <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          const n = parseNum(amount);
          if (!Number.isFinite(n) || n <= 0 || !acc) return;
          update((st) => ({
            ...st,
            transactions: [
              ...st.transactions,
              { id: uid(), type, amount: n, category, accountId: acc, date, note: note.trim() || undefined },
            ],
          }));
          setAmount("");
          setNote("");
          onDone?.();
        }}
      >
        <Segmented
          value={type}
          onChange={(t) => {
            setType(t);
            setCategory((t === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES)[0]);
          }}
          options={[
            { value: "expense", label: "Расход" },
            { value: "income", label: "Доход" },
          ]}
        />
        <Input
          inputMode="decimal"
          placeholder={`Сумма, ${s.currency}`}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="h-12 text-title font-semibold"
        />
        <div className="grid grid-cols-2 gap-2">
          <Select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Категория">
            {cats.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
          <Select value={acc} onChange={(e) => setAccountId(e.target.value)} aria-label="Счёт">
            {s.accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value || todayKey())} aria-label="Дата" />
          <Input placeholder="Заметка" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <Button type="submit" className="w-full">
          <Plus /> Добавить
        </Button>
      </form>
  );
}

// ---------------------------------------------------------------- расходы по категориям
function ByCategory({ s, month }: { s: State; month: string }) {
  const sums = new Map<string, number>();
  for (const t of s.transactions)
    if (t.type === "expense" && monthKey(t.date) === month) sums.set(t.category, (sums.get(t.category) ?? 0) + t.amount);
  const sorted = [...sums.entries()].sort((a, b) => b[1] - a[1]);
  // Больше 6 цветов глаз уже не различает — остальное складываем в «Прочее».
  const top = sorted.slice(0, 6);
  const rest = sorted.slice(6).reduce((x, [, v]) => x + v, 0);
  const data = top.map(([name, value], i) => ({ name, value, color: SERIES[i] }));
  if (rest) data.push({ name: "Прочее", value: rest, color: "#36363a" });
  const total = sorted.reduce((x, [, v]) => x + v, 0);

  return (
    <Card>
      <CardTitle className="mb-3">Куда уходят деньги</CardTitle>
      {data.length ? (
        <Donut
          data={data}
          unit={s.currency}
          center={
            <>
              <span className="text-caption text-muted-foreground">всего</span>
              <span className="num text-body font-semibold">{fmtMoney(total, s.currency)}</span>
            </>
          }
        />
      ) : (
        <Empty text="Расходов в этом месяце пока нет." />
      )}
    </Card>
  );
}

// ---------------------------------------------------------------- лимиты (планирование)
function Budgets({ s, month }: { s: State; month: string }) {
  const [cat, setCat] = useState(EXPENSE_CATEGORIES[0]);
  const [limit, setLimit] = useState("");
  const spent = (c: string) =>
    s.transactions
      .filter((t) => t.type === "expense" && t.category === c && monthKey(t.date) === month)
      .reduce((x, t) => x + t.amount, 0);
  const totalLimit = s.budgets.reduce((x, b) => x + b.limit, 0);
  const totalSpent = s.budgets.reduce((x, b) => x + spent(b.category), 0);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <PiggyBank className="size-4 text-d-money" />
          <div>
            <CardTitle>План на месяц</CardTitle>
            <CardDescription>Лимиты по категориям расходов</CardDescription>
          </div>
        </div>
      </CardHeader>
      {s.budgets.length ? (
        <>
          <div className="mb-3 rounded-lg border border-white/10 bg-white/[0.03] p-3">
            <div className="mb-1.5 flex justify-between text-sub">
              <span className="text-muted-foreground">Потрачено из плана</span>
              <span className="num font-medium">
                {fmtMoney(totalSpent, s.currency)} / {fmtMoney(totalLimit, s.currency)}
              </span>
            </div>
            <Progress value={(totalSpent / totalLimit) * 100} color={totalSpent > totalLimit ? C.bad : C.money} />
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
                      <span className={cn("num", over ? "text-bad" : "text-muted-foreground")}>
                        {fmtMoney(sp, s.currency)} / {fmtMoney(b.limit, s.currency)}
                        {over ? " · перерасход" : ""}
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
                  <Progress value={(sp / b.limit) * 100} color={over ? C.bad : C.money} />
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

// ---------------------------------------------------------------- 6 месяцев
function History6({ s }: { s: State }) {
  const months = lastMonths(6);
  const data = months.map((m) => {
    const t = monthTotals(s, m);
    return { label: monthShort(m), hint: monthLabel(m), value: null, a: t.income, b: t.expense };
  });
  if (!data.some((d) => d.a || d.b)) return null;
  return (
    <Card>
      <CardTitle className="mb-3">Доходы и расходы за полгода</CardTitle>
      <PairBars
        data={data}
        a={{ name: "Доходы", color: "#f4f4f2" }}
        b={{ name: "Расходы", color: "#6e6e73" }}
        unit={s.currency}
      />
    </Card>
  );
}

// ---------------------------------------------------------------- список операций
function TxList({ s, month, onAdd }: { s: State; month: string; onAdd: () => void }) {
  const list = s.transactions
    .filter((t) => monthKey(t.date) === month)
    .sort((a, b) => b.date.localeCompare(a.date));
  const byDay = new Map<string, typeof list>();
  for (const t of list) byDay.set(t.date, [...(byDay.get(t.date) ?? []), t]);

  return (
    <Card>
      <CardTitle className="mb-2">Операции</CardTitle>
      {!list.length ? (
        <Empty
          text="Операций за этот месяц пока нет."
          action={
            <Button size="sm" variant="secondary" onClick={onAdd}>
              <Plus /> Добавить операцию
            </Button>
          }
        />
      ) : null}
      {[...byDay.entries()].map(([day, items]) => (
        <div key={day} className="mb-2">
          <p className="py-1 text-caption text-muted-foreground">
            {weekday(day)}, {shortDate(day)}
          </p>
          <ul className="divide-y divide-border">
            {items.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-body">{t.note || t.category}</p>
                  <p className="truncate text-caption text-muted-foreground">
                    {t.note ? `${t.category} · ` : ""}
                    {s.accounts.find((a) => a.id === t.accountId)?.name}
                  </p>
                </div>
                <span className={cn("num text-body font-medium", t.type === "income" ? "text-good" : "")}>
                  {t.type === "income" ? "+" : "−"}
                  {fmtMoney(t.amount, s.currency)}
                </span>
                <button
                  aria-label="Удалить операцию"
                  className="p-1.5 text-muted-foreground"
                  onClick={() => update((st) => ({ ...st, transactions: st.transactions.filter((x) => x.id !== t.id) }))}
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </Card>
  );
}
