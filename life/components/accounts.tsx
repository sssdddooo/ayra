"use client";

import { useState } from "react";
import { CreditCard, Pencil, Plus, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Component as CardCarousel } from "@/components/ui/3d-card-carousel";
import { update, type State } from "@/lib/store";
import { fmtMoney, parseNum, uid } from "@/lib/format";
import { accountBalance } from "@/lib/finance";

// ---------------------------------------------------------------- счета (3D-карточки)
export function Accounts({ s }: { s: State }) {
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
    cvv: String(s.transactions.filter((t) => t.accountId === a.id || t.toAccountId === a.id).length),
    // AYRA 2.0: свои монохромные узоры вместо видео со сторонних серверов (работает без интернета)
    video: "",
    pattern: a.video,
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
                  const uses = (t: { accountId: string; toAccountId?: string }) => t.accountId === acc.id || t.toAccountId === acc.id;
                  const n = s.transactions.filter(uses).length;
                  if (!confirm(`Удалить счёт «${acc.name}»${n ? ` и ${n} операций по нему` : ""}?`)) return;
                  update((st) => ({
                    ...st,
                    accounts: st.accounts.filter((a) => a.id !== acc.id),
                    transactions: st.transactions.filter((t) => !uses(t)),
                    recurring: st.recurring.filter((r) => r.accountId !== acc.id),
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
