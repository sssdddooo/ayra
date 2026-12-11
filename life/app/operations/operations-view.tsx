"use client";

import { roundMoney } from "@/lib/money";
import { useState } from "react";
import { Plus, Search, X } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import { Segmented } from "@/components/ui/segmented";
import { Stat } from "@/components/stat";
import { Empty } from "@/components/empty";
import { MonthNav, TxDays, TxForm, txTitle } from "@/components/finance";
import { useAppState, type Transaction } from "@/lib/store";
import { monthKey, todayKey } from "@/lib/date";
import { fmtMoney } from "@/lib/format";
import { monthTotals } from "@/lib/finance";

type Filter = "all" | "expense" | "income" | "transfer";

/** Все операции месяца: поиск, фильтр, правка по нажатию. */
export function OperationsView() {
  const s = useAppState();
  const [month, setMonth] = useState(monthKey(todayKey()));
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const [edit, setEdit] = useState<Transaction | null>(null);
  const cur = s.currency;
  const { income, expense } = monthTotals(s, month);

  const query = q.trim().toLowerCase();
  // при поиске ищем по всем месяцам — так проще найти «тот самый платёж»
  const list = s.transactions.filter(
    (t) =>
      (query ? true : monthKey(t.date) === month) &&
      (filter === "all" || t.type === filter) &&
      (!query ||
        txTitle(s, t).toLowerCase().includes(query) ||
        t.category.toLowerCase().includes(query) ||
        String(t.amount).includes(query)),
  );
  const sum = list.reduce((x, t) => roundMoney(x + (t.type === "income" ? t.amount : t.type === "expense" ? -t.amount : 0)), 0);

  return (
    <main>
      <PageHeader
        title="Операции"
        right={
          <Button size="sm" onClick={() => setAdding(true)}>
            <Plus /> Добавить
          </Button>
        }
      />
      <section className="space-y-3 px-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Поиск по названию, категории, сумме"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="pl-9 pr-9"
            aria-label="Поиск"
          />
          {q ? (
            <button aria-label="Очистить" className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-muted-foreground" onClick={() => setQ("")}>
              <X className="size-4" />
            </button>
          ) : null}
        </div>
        <Segmented
          variant="pills"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "Все" },
            { value: "expense", label: "Расходы" },
            { value: "income", label: "Доходы" },
            { value: "transfer", label: "Переводы" },
          ]}
        />
        {query ? (
          <p className="px-1 text-sub text-muted-foreground">
            Найдено: {list.length}
            {list.length && filter !== "transfer" ? ` · итог ${sum > 0 ? "+" : ""}${fmtMoney(sum, cur)}` : ""}
          </p>
        ) : (
          <>
            <MonthNav month={month} onChange={setMonth} />
            <div className="grid grid-cols-3 gap-2">
              <Stat label="Доходы" value={<span className="text-headline">{fmtMoney(income, cur)}</span>} />
              <Stat label="Расходы" value={<span className="text-headline">{fmtMoney(expense, cur)}</span>} />
              <Stat
                label="Разница"
                value={
                  <span className="text-headline">
                    {income - expense > 0 ? "+" : ""}
                    {fmtMoney(income - expense, cur)}
                  </span>
                }
              />
            </div>
          </>
        )}
        <Card>
          {list.length ? (
            <TxDays s={s} list={list} onEdit={setEdit} />
          ) : (
            <Empty
              text={query ? "Ничего не нашлось." : "Операций за этот месяц нет."}
              action={
                query ? undefined : (
                  <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
                    <Plus /> Добавить операцию
                  </Button>
                )
              }
            />
          )}
        </Card>
        {list.length ? <p className="px-1 text-caption text-muted-foreground">Нажмите на операцию, чтобы изменить или удалить её.</p> : null}
      </section>

      <Sheet open={adding} onClose={() => setAdding(false)} title="Новая операция">
        {adding ? <TxForm s={s} onDone={() => setAdding(false)} /> : null}
      </Sheet>
      <Sheet open={!!edit} onClose={() => setEdit(null)} title="Операция">
        {edit ? <TxForm key={edit.id} s={s} initial={edit} onDone={() => setEdit(null)} /> : null}
      </Sheet>
    </main>
  );
}
