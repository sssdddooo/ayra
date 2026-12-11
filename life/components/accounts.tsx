"use client";

import { useState } from "react";
import Link from "next/link";
import { Banknote, ChevronRight, CreditCard, LayoutList, Landmark, Plus, Trash2, Wallet, WalletCards } from "lucide-react";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { TxRow } from "@/components/finance";
import { Sheet } from "@/components/ui/sheet";
import { Money } from "@/components/ui/money";
import dynamic from "next/dynamic";

// Этап 6: 3D-карты загружаются, только если выбран вид «Картами» (по умолчанию — список).
const CardCarousel = dynamic(() => import("@/components/ui/3d-card-carousel").then((m) => m.Component), {
  ssr: false,
  loading: () => <div className="skeleton h-full w-full" />,
});
import { update, type Account, type AccountKind, type State } from "@/lib/store";
import { ACCOUNT_KINDS, accountKind, accountUses, deleteAccountDrop, deleteAccountMove } from "@/lib/accounts";
import { fmtMoney, parseNum, uid } from "@/lib/format";
import { accountBalance, plural } from "@/lib/finance";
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
                    <KindIcon kind={accountKind(a)} className="size-[18px] text-ink-2" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-body">{a.name}</span>
                    <span className="block text-caption text-ink-3">{kindLabel(accountKind(a))}</span>
                  </span>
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

export function KindIcon({ kind, className }: { kind: AccountKind; className?: string }) {
  const I = { card: CreditCard, cash: Banknote, savings: Landmark, other: Wallet }[kind];
  return <I className={className} />;
}
const kindLabel = (k: AccountKind) => ACCOUNT_KINDS.find((x) => x.value === k)?.label ?? "Счёт";

function NewAccount({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState("");
  const [start, setStart] = useState("");
  const [kind, setKind] = useState<AccountKind>("card");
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
          accounts: [...st.accounts, { id: uid(), name: n, start: Number.isFinite(st0) ? st0 : 0, video: st.accounts.length, kind }],
        }));
        onDone();
      }}
    >
      <div className="col-span-2">
        <Segmented variant="pills" value={kind} onChange={setKind} options={ACCOUNT_KINDS} />
      </div>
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

/** Шторка счёта: баланс, тип, название, начальный остаток, последние операции, удаление без потери денег. */
function AccountActions({ s, acc, onDone }: { s: State; acc: Account; onDone: () => void }) {
  const [name, setName] = useState(acc.name);
  const [start, setStart] = useState(String(acc.start));
  const [kind, setKind] = useState<AccountKind>(accountKind(acc));
  const [removing, setRemoving] = useState(false);
  const [moveTo, setMoveTo] = useState(s.accounts.find((a) => a.id !== acc.id)?.id ?? "");
  const [error, setError] = useState("");
  const n = accountUses(s, acc.id);
  const balance = accountBalance(s, acc.id);
  const history = s.transactions
    .filter((t) => t.accountId === acc.id || t.toAccountId === acc.id)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);
  const others = s.accounts.filter((a) => a.id !== acc.id);
  const target = others.find((a) => a.id === moveTo);

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sub text-ink-3">Баланс на сегодня</p>
        <Money value={balance} currency={s.currency} size="l" />
        <p className="mt-1 text-caption text-ink-3">операций: {n}</p>
      </div>

      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const v = name.trim();
          const st0 = parseNum(start || "0");
          if (!v) return setError("Введите название.");
          if (!Number.isFinite(st0)) return setError("Начальный остаток — число, например 12 500 или −3000.");
          update((st) => ({ ...st, accounts: st.accounts.map((a) => (a.id === acc.id ? { ...a, name: v, start: st0, kind } : a)) }));
          onDone();
        }}
      >
        <Segmented variant="pills" value={kind} onChange={setKind} options={ACCOUNT_KINDS} />
        <Field label="Название">
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label={`Начальный остаток, ${s.currency}`}>
          <Input inputMode="decimal" value={start} onChange={(e) => setStart(e.target.value.replace("−", "-"))} />
        </Field>
        <p className="-mt-1 px-1 text-caption text-ink-3">
          Сколько было на счёте до первой записи. Если баланс расходится с банком — поправьте здесь.
        </p>
        {error ? <p className="text-sub text-ink-2">{error}</p> : null}
        <Button type="submit" className="w-full">
          Сохранить
        </Button>
      </form>

      {history.length ? (
        <div className="border-t border-line pt-3">
          <div className="flex items-baseline justify-between">
            <p className="text-headline font-semibold">Последние операции</p>
            <Link href={`/operations/?account=${acc.id}`} className="flex h-10 items-center text-sub text-ink-3" onClick={onDone}>
              Все <ChevronRight className="size-4" />
            </Link>
          </div>
          <ul className="divide-y divide-border">
            {history.map((t) => (
              <TxRow key={t.id} s={s} t={t} withDate />
            ))}
          </ul>
        </div>
      ) : null}

      <div className="border-t border-line pt-4">
        {others.length === 0 ? (
          <p className="text-caption text-ink-3">Это единственный счёт — его нельзя удалить.</p>
        ) : !removing ? (
          <Button variant="outline" className="w-full" onClick={() => setRemoving(true)}>
            <Trash2 /> Удалить счёт
          </Button>
        ) : (
          <div className="space-y-3">
            <p className="text-headline font-semibold">Удалить «{acc.name}»?</p>
            {n || balance ? (
              <>
                <Field label="Перенести баланс и операции на счёт">
                  <Select value={moveTo} onChange={(e) => setMoveTo(e.target.value)}>
                    {others.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Button
                  className="w-full"
                  onClick={() => {
                    update((st) => deleteAccountMove(st, acc.id, moveTo));
                    onDone();
                  }}
                >
                  Перенести и удалить
                </Button>
                <p className="px-1 text-caption text-ink-3">
                  {fmtMoney(balance, s.currency)} и {n} {plural(n, "операция", "операции", "операций")} перейдут на «{target?.name}». Общий капитал не изменится.
                </p>
                <Button
                  variant="ghost"
                  className="w-full text-ink-3"
                  onClick={() => {
                    if (!confirm(`Удалить счёт вместе с его доходами и расходами? Капитал уменьшится на ${fmtMoney(balance, s.currency)}. Переводы в копилки и на другие счета останутся.`)) return;
                    update((st) => deleteAccountDrop(st, acc.id));
                    onDone();
                  }}
                >
                  Удалить вместе с доходами и расходами
                </Button>
              </>
            ) : (
              <Button
                className="w-full"
                onClick={() => {
                  update((st) => deleteAccountDrop(st, acc.id));
                  onDone();
                }}
              >
                Удалить пустой счёт
              </Button>
            )}
            <Button variant="secondary" className="w-full" onClick={() => setRemoving(false)}>
              Отмена
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
