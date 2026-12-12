"use client";

import { useEffect, useState } from "react";
import { Plus, Search, SlidersHorizontal, X } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import { Segmented } from "@/components/ui/segmented";
import { Stat } from "@/components/stat";
import { Empty } from "@/components/empty";
import { MonthNav, TxDays, TxForm, txTitle } from "@/components/finance";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, useAppState, type State, type Transaction } from "@/lib/store";
import { monthLabel, shortDate, todayKey } from "@/lib/date";
import { fmtMoney } from "@/lib/format";
import { activeCount, emptyFilter, filterTransactions, listTotals, type PeriodMode, type TxFilter } from "@/lib/filters";
import { cn } from "@/lib/utils";

/** Операции: поиск, фильтры по типу, счёту, категории и датам; итоги по отобранному; правка по нажатию. */
export function OperationsView() {
  const s = useAppState();
  const [f, setF] = useState<TxFilter>(() => emptyFilter());
  const [filters, setFilters] = useState(false);
  const [adding, setAdding] = useState(false);
  const [edit, setEdit] = useState<Transaction | null>(null);
  const cur = s.currency;
  const set = (patch: Partial<TxFilter>) => setF((x) => ({ ...x, ...patch }));

  // Переход из шторки счёта: /operations/?account=ID — все операции этого счёта за всё время
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("account");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- одноразовое чтение адреса после загрузки
    if (id) setF((x) => ({ ...x, account: id, period: "all" }));
  }, []);

  const list = filterTransactions(s, f, (t) => txTitle(s, t));
  const tot = listTotals(list);
  const searching = !!f.query.trim();
  const n = activeCount(f);
  const chips = filterChips(s, f);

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
      <section className="space-y-[var(--panel-gap)] px-[var(--page-gutter)]">
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
            <Input
              placeholder="Название, заметка, сумма"
              value={f.query}
              onChange={(e) => set({ query: e.target.value })}
              className="pl-9 pr-10"
              aria-label="Поиск"
              enterKeyHint="search"
            />
            {f.query ? (
              <button
                aria-label="Очистить поиск"
                className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center text-ink-3"
                onClick={() => set({ query: "" })}
              >
                <X className="size-4" />
              </button>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => setFilters(true)}
            aria-label={n ? `Фильтры, включено: ${n}` : "Фильтры"}
            className={cn(
              "relative grid size-12 shrink-0 place-items-center rounded-field",
              n ? "bg-ink text-bg" : "bg-surface text-ink",
            )}
          >
            <SlidersHorizontal className="size-5" />
            {n ? (
              <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-bg text-[11px] font-bold text-ink ring-2 ring-ink">
                {n}
              </span>
            ) : null}
          </button>
        </div>

        <Segmented
          variant="pills"
          value={f.type}
          onChange={(type) => set({ type, category: type === "transfer" ? "" : f.category })}
          options={[
            { value: "all", label: "Все" },
            { value: "expense", label: "Расходы" },
            { value: "income", label: "Доходы" },
            { value: "transfer", label: "Переводы" },
          ]}
        />

        {chips.length ? (
          <div className="no-scrollbar -mx-[var(--page-gutter)] flex gap-1.5 overflow-x-auto px-[var(--page-gutter)]" data-no-swipe>
            {chips.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => set(c.clear)}
                className="flex h-9 shrink-0 items-center gap-1 rounded-full bg-surface-2 pl-3.5 pr-2.5 text-sub font-medium"
                aria-label={`Убрать фильтр: ${c.label}`}
              >
                {c.label}
                <X className="size-3.5 text-ink-3" />
              </button>
            ))}
            <button type="button" className="h-9 shrink-0 px-2 text-sub text-ink-3" onClick={() => setF({ ...emptyFilter(), query: f.query })}>
              Сбросить
            </button>
          </div>
        ) : null}

        {f.period === "month" && !searching ? <MonthNav month={f.month} onChange={(month) => set({ month })} /> : null}

        {searching ? (
          <p className="px-1 text-sub text-ink-3">
            Найдено: {list.length}
            {f.period === "month" ? " · по всем датам" : ""}
          </p>
        ) : null}

        <div className="grid grid-cols-3 gap-2">
          <Stat label="Доходы" value={<span className="text-headline">{fmtMoney(tot.income, cur)}</span>} />
          <Stat label="Расходы" value={<span className="text-headline">{fmtMoney(tot.expense, cur)}</span>} />
          <Stat
            label="Разница"
            value={
              <span className="text-headline">
                {tot.net > 0 ? "+" : ""}
                {fmtMoney(tot.net, cur)}
              </span>
            }
          />
        </div>
        {tot.planned || f.type === "transfer" ? (
          <p className="px-1 text-caption text-ink-3">
            {f.type === "transfer" ? "Переводы не считаются ни доходом, ни расходом. " : ""}
            {tot.planned ? `Запланированных операций: ${tot.planned} — войдут в итоги в свой день.` : ""}
          </p>
        ) : null}

        <Card>
          {list.length ? (
            <TxDays s={s} list={list} onEdit={setEdit} />
          ) : (
            <Empty
              text={searching || n || f.type !== "all" ? "По этим условиям ничего не нашлось." : "Операций за этот месяц нет."}
              action={
                searching || n ? (
                  <Button size="sm" variant="secondary" onClick={() => setF(emptyFilter())}>
                    Сбросить фильтры
                  </Button>
                ) : (
                  <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
                    <Plus /> Добавить операцию
                  </Button>
                )
              }
            />
          )}
        </Card>
        {list.length ? <p className="px-1 text-caption text-ink-3">Нажмите на операцию, чтобы изменить или удалить её.</p> : null}
      </section>

      <Sheet open={filters} onClose={() => setFilters(false)} title="Фильтры">
        <FilterForm s={s} f={f} onApply={(x) => (setF(x), setFilters(false))} />
      </Sheet>
      <Sheet open={adding} onClose={() => setAdding(false)} title="Новая операция">
        {adding ? <TxForm s={s} onDone={() => setAdding(false)} /> : null}
      </Sheet>
      <Sheet open={!!edit} onClose={() => setEdit(null)} title="Операция">
        {edit ? <TxForm key={edit.id} s={s} initial={edit} onDone={() => setEdit(null)} /> : null}
      </Sheet>
    </main>
  );
}

function filterChips(s: State, f: TxFilter) {
  const out: { key: string; label: string; clear: Partial<TxFilter> }[] = [];
  if (f.account) out.push({ key: "a", label: s.accounts.find((a) => a.id === f.account)?.name ?? "Счёт", clear: { account: "" } });
  if (f.category) out.push({ key: "c", label: f.category, clear: { category: "" } });
  if (f.period === "week") out.push({ key: "p", label: "7 дней", clear: { period: "month" } });
  if (f.period === "all") out.push({ key: "p", label: "Всё время", clear: { period: "month" } });
  if (f.period === "custom") out.push({ key: "p", label: `${shortDate(f.from)} – ${shortDate(f.to)}`, clear: { period: "month" } });
  return out;
}

/** Шторка фильтров: правки применяются по кнопке, чтобы список не прыгал при каждом выборе. */
function FilterForm({ s, f, onApply }: { s: State; f: TxFilter; onApply: (f: TxFilter) => void }) {
  const [d, setD] = useState(f);
  const used = new Set(s.transactions.filter((t) => t.type !== "transfer").map((t) => t.category));
  const cats = [...new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES])].filter((c) => used.has(c) || c === d.category);
  const today = todayKey();
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onApply(d);
      }}
    >
      <Field label="Период">
        <Segmented<PeriodMode>
          value={d.period}
          onChange={(period) => setD({ ...d, period })}
          options={[
            { value: "month", label: "Месяц" },
            { value: "week", label: "7 дней" },
            { value: "custom", label: "Даты" },
            { value: "all", label: "Всё" },
          ]}
        />
      </Field>
      {d.period === "month" ? (
        <p className="-mt-2 text-caption text-ink-3">{monthLabel(d.month)} — месяц переключается стрелками на экране.</p>
      ) : null}
      {d.period === "custom" ? (
        <div className="grid grid-cols-2 gap-2">
          <Field label="С">
            <Input type="date" value={d.from} max={today} onChange={(e) => setD({ ...d, from: e.target.value || d.from })} />
          </Field>
          <Field label="По">
            <Input type="date" value={d.to} onChange={(e) => setD({ ...d, to: e.target.value || d.to })} />
          </Field>
        </div>
      ) : null}
      <Field label="Счёт">
        <Select value={d.account} onChange={(e) => setD({ ...d, account: e.target.value })}>
          <option value="">Все счета</option>
          {s.accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Категория">
        <Select value={d.category} onChange={(e) => setD({ ...d, category: e.target.value })} disabled={d.type === "transfer"}>
          <option value="">Все категории</option>
          {cats.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
      </Field>
      <div className="grid grid-cols-2 gap-2 pt-1">
        <Button variant="secondary" onClick={() => setD({ ...emptyFilter(), query: d.query, type: d.type, month: d.month })}>
          Сбросить
        </Button>
        <Button type="submit">Показать</Button>
      </div>
    </form>
  );
}
