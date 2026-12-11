"use client";

import { useState } from "react";
import { ChevronRight, CreditCard, LayoutList, Pencil, Plus, Trash2, WalletCards } from "lucide-react";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import { Money } from "@/components/ui/money";
import { Component as CardCarousel } from "@/components/ui/3d-card-carousel";
import { update, type Account, type State } from "@/lib/store";
import { fmtMoney, parseNum, uid } from "@/lib/format";
import { accountBalance } from "@/lib/finance";
import { cn } from "@/lib/utils";

/**
 * Счета на главной. По умолчанию — компактный список (имя и баланс),
 * по кнопке — 3D-карты. Нажатие на счёт открывает шторку с действиями.
 */
export function Accounts({ s }: { s: State }) {
  const [active, setActive] = useState(0);
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const cardsView = s.accountsView === "cards";
  const acc = s.accounts[Math.min(active, s.accounts.length - 1)];
  const opened = s.accounts.find((a) => a.id === open) ?? null;

  const cards = s.accounts.map((a) => ({
    name: a.name,
    brand: a.name,
    number: fmtMoney(accountBalance(s, a.id), s.currency),
    cvv: String(s.transactions.filter((t) => t.accountId === a.id || t.toAccountId === a.id).length),
    // AYRA 2.0: свои монохромные узоры вместо видео со сторонних серверов (работает без интернета)
    video: "",
    pattern: a.video,
  }));

  return (
    <Card className={cn(cardsView && "overflow-hidden p-0")}>
      <div className={cn("mb-1 flex items-center justify-between", cardsView && "px-5 pt-5")}>
        <CardTitle>Счета</CardTitle>
        {s.accounts.length ? (
          <button
            type="button"
            className="-mr-2 flex h-10 items-center gap-1.5 rounded-field px-2 text-sub text-ink-3 active:bg-surface"
            onClick={() => update((st) => ({ ...st, accountsView: cardsView ? "list" : "cards" }))}
          >
            {cardsView ? <LayoutList className="size-4" /> : <WalletCards className="size-4" />}
            {cardsView ? "Списком" : "Картами"}
          </button>
        ) : null}
      </div>

      {cardsView ? (
        <>
          {cards.length ? (
            <div className="mono-video relative h-[250px]" data-no-swipe>
              <CardCarousel cards={cards} metaLabel="Операций" onActiveChange={setActive} />
            </div>
          ) : null}
          {acc ? (
            <button
              type="button"
              onClick={() => setOpen(acc.id)}
              className="flex w-full items-center justify-between gap-3 px-5 pt-3 text-left active:opacity-70"
            >
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-sub text-ink-3">
                  <CreditCard className="size-3.5" /> {acc.name}
                </p>
                <Money value={accountBalance(s, acc.id)} currency={s.currency} size="l" />
              </div>
              <ChevronRight className="size-5 shrink-0 text-ink-3" />
            </button>
          ) : null}
          {cards.length > 1 ? <p className="px-5 pt-1 text-caption text-ink-3">Листайте карты вверх-вниз, чтобы выбрать счёт.</p> : null}
        </>
      ) : (
        <ul className="divide-y divide-border">
          {s.accounts.map((a) => {
            const b = accountBalance(s, a.id);
            return (
              <li key={a.id}>
                <button type="button" onClick={() => setOpen(a.id)} className="flex w-full items-center gap-3 py-3 text-left active:opacity-70">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface">
                    <CreditCard className="size-[18px] text-ink-2" />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-body">{a.name}</span>
                  <span className={cn("num shrink-0 text-body font-semibold", b < 0 && "underline decoration-ink-4 underline-offset-4")}>
                    {fmtMoney(b, s.currency)}
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-ink-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className={cn("pt-3", cardsView && "px-5 pb-5")}>
        {adding ? (
          <NewAccount onDone={() => setAdding(false)} />
        ) : (
          <Button variant="secondary" className="w-full" onClick={() => setAdding(true)}>
            <Plus /> Новый счёт
          </Button>
        )}
      </div>

      <Sheet open={!!opened} onClose={() => setOpen(null)} title={opened?.name ?? "Счёт"}>
        {opened ? (
          <AccountActions
            key={opened.id}
            s={s}
            acc={opened}
            onDone={() => {
              setOpen(null);
              setActive(0);
            }}
          />
        ) : null}
      </Sheet>
    </Card>
  );
}

function NewAccount({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState("");
  const [start, setStart] = useState("");
  return (
    <form
      className="grid grid-cols-2 gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const n = name.trim();
        if (!n) return;
        const st0 = parseNum(start);
        update((st) => ({
          ...st,
          accounts: [...st.accounts, { id: uid(), name: n, start: Number.isFinite(st0) ? st0 : 0, video: st.accounts.length }],
        }));
        onDone();
      }}
    >
      <Input autoFocus placeholder="Название счёта" value={name} onChange={(e) => setName(e.target.value)} className="col-span-2" />
      <Input
        placeholder="Начальный остаток"
        inputMode="decimal"
        value={start}
        onChange={(e) => setStart(e.target.value)}
        className="col-span-2"
      />
      <Button variant="secondary" onClick={onDone}>
        Отмена
      </Button>
      <Button type="submit">Добавить</Button>
    </form>
  );
}

/** Шторка счёта: баланс, число операций, переименование, удаление. */
function AccountActions({ s, acc, onDone }: { s: State; acc: Account; onDone: () => void }) {
  const [name, setName] = useState(acc.name);
  const uses = (t: { accountId: string; toAccountId?: string }) => t.accountId === acc.id || t.toAccountId === acc.id;
  const n = s.transactions.filter(uses).length;
  return (
    <div className="space-y-4">
      <div>
        <p className="text-sub text-ink-3">Баланс на сегодня</p>
        <Money value={accountBalance(s, acc.id)} currency={s.currency} size="l" />
        <p className="mt-1 text-caption text-ink-3">
          Начальный остаток {fmtMoney(acc.start, s.currency)} · операций: {n}
        </p>
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const v = name.trim();
          if (!v || v === acc.name) return;
          update((st) => ({ ...st, accounts: st.accounts.map((a) => (a.id === acc.id ? { ...a, name: v } : a)) }));
          onDone();
        }}
      >
        <Input value={name} onChange={(e) => setName(e.target.value)} aria-label="Название счёта" />
        <Button type="submit" variant="secondary" className="shrink-0">
          <Pencil /> Сохранить
        </Button>
      </form>
      {s.accounts.length > 1 ? (
        <Button
          variant="outline"
          className="w-full"
          onClick={() => {
            if (!confirm(`Удалить счёт «${acc.name}»${n ? ` и ${n} операций по нему` : ""}?`)) return;
            update((st) => ({
              ...st,
              accounts: st.accounts.filter((a) => a.id !== acc.id),
              transactions: st.transactions.filter((t) => !uses(t)),
              recurring: st.recurring.filter((r) => r.accountId !== acc.id),
            }));
            onDone();
          }}
        >
          <Trash2 /> Удалить счёт
        </Button>
      ) : (
        <p className="text-caption text-ink-3">Это единственный счёт — его нельзя удалить.</p>
      )}
    </div>
  );
}
