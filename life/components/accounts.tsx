
"use client";

import { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";

import {
  Banknote,
  ChevronRight,
  CreditCard,
  Landmark,
  Plus,
  Trash2,
  Wallet,
} from "lucide-react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Field,
  Input,
  Select,
} from "@/components/ui/input";

import { Segmented } from "@/components/ui/segmented";
import { TxRow } from "@/components/finance";
import { Sheet } from "@/components/ui/sheet";
import { Money } from "@/components/ui/money";

import {
  update,
  type Account,
  type AccountKind,
  type State,
} from "@/lib/store";

import {
  ACCOUNT_KINDS,
  accountKind,
  accountUses,
  deleteAccountDrop,
  deleteAccountMove,
} from "@/lib/accounts";

import {
  fmtMoney,
  parseNum,
  uid,
} from "@/lib/format";

import {
  accountBalance,
  totalOnAccounts,
  plural,
} from "@/lib/finance";

import { cn } from "@/lib/utils";

/* ==========================================================
   AYRA LIFE 3.0
   ARCHITECTURAL INTELLIGENCE

   Stage 4.5 — Architectural Wallet
   ========================================================== */

const CardCarousel = dynamic(
  () =>
    import(
      "@/components/ui/3d-card-carousel"
    ).then((m) => m.Component),
  {
    ssr: false,
    loading: () => (
      <div className="skeleton h-full w-full" />
    ),
  }
);

type WalletView = "list" | "cards";

const WALLET_VIEWS: {
  value: WalletView;
  label: string;
}[] = [
  {
    value: "list",
    label: "Список",
  },
  {
    value: "cards",
    label: "Карты",
  },
];

/* ==========================================================
   01 — ARCHITECTURAL WALLET
   ========================================================== */

export function Accounts({
  s,
}: {
  s: State;
}) {
  const [active, setActive] =
    useState(0);

  const [adding, setAdding] =
    useState(false);

  const [open, setOpen] =
    useState<string | null>(null);

  const cardsView =
    s.accountsView === "cards";

  const view: WalletView =
    cardsView ? "cards" : "list";

  const total = totalOnAccounts(s);

  const acc =
    s.accounts[
      Math.min(
        active,
        s.accounts.length - 1
      )
    ];

  const opened =
    s.accounts.find(
      (a) => a.id === open
    ) ?? null;

  /* Existing local monochrome card patterns */

  const cards = s.accounts.map((a) => ({
    name: a.name,
    brand: a.name,

    number: fmtMoney(
      accountBalance(s, a.id),
      s.currency
    ),

    cvv: String(
      s.transactions.filter(
        (t) =>
          t.accountId === a.id ||
          t.toAccountId === a.id
      ).length
    ),

    video: "",
    pattern: a.video,
  }));

  return (
    <Card
      variant="editorial"
      padding="none"
      className="min-w-0 space-y-5 py-5"
    >
      {/* 02 — SECTION IDENTITY */}

      <div className="flex items-center justify-between gap-3">
        <p className="ayra-editorial">
          05 / Architectural Wallet
        </p>

        <Wallet
          aria-hidden="true"
          className="size-5 shrink-0 text-ink-3"
        />
      </div>

      <h2 className="text-title font-semibold">
        Мои счета
      </h2>

      {/* 03 — TOTAL BALANCE */}

      <div className="min-w-0 space-y-2">
        <p className="text-sub text-ink-3">
          Общий баланс счетов
        </p>

        <div
          className="min-w-0 overflow-x-auto no-scrollbar"
          data-no-swipe
        >
          <Money
            value={total}
            currency={s.currency}
            size="xl"
            variant="editorial"
            adaptive
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-caption text-ink-3">
          <span>
            {s.accounts.length}{" "}
            {plural(
              s.accounts.length,
              "счёт",
              "счёта",
              "счетов"
            )}
          </span>

          <span>
            Без учёта копилок
          </span>
        </div>
      </div>

      {/* 04 — VIEW CONTROL */}

      {s.accounts.length > 0 ? (
        <Segmented<WalletView>
          value={view}
          options={WALLET_VIEWS}
          variant="box"
          label="Вид счетов"
          animated={!s.saver}
          onChange={(value) => {
            update((st) => ({
              ...st,
              accountsView: value,
            }));
          }}
        />
      ) : null}

      {/* 05 — EMPTY STATE */}

      {s.accounts.length === 0 ? (
        <div className="rounded-card border border-line-soft bg-card p-5">
          <Wallet
            aria-hidden="true"
            className="mb-3 size-7 text-ink-3"
          />

          <p className="text-headline font-semibold">
            Нет счетов
          </p>

          <p className="mt-2 text-sub text-ink-3">
            Добавьте первый счёт,
            чтобы учитывать деньги
            и финансовые операции.
          </p>
        </div>
      ) : cardsView ? (
        /* 06 — ARCHITECTURAL CARDS */

        <div className="min-w-0 space-y-3">
          <div
            className="mono-video relative h-[250px] min-w-0 overflow-hidden rounded-card"
            data-no-swipe
          >
            <CardCarousel
              cards={cards}
              metaLabel="Операций"
              onActiveChange={setActive}
            />
          </div>

          {acc ? (
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={`Открыть счёт: ${acc.name}`}
              onClick={() =>
                setOpen(acc.id)
              }
              className="flex min-h-11 w-full min-w-0 items-center gap-3 rounded-card border border-line-soft bg-card p-4 text-left active:bg-surface"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-field bg-surface">
                <KindIcon
                  kind={accountKind(acc)}
                  className="size-5 text-ink-2"
                />
              </span>

              <span className="min-w-0 flex-1 space-y-1">
                <span className="block break-words text-body font-semibold">
                  {acc.name}
                </span>

                <span className="block text-caption text-ink-3">
                  {kindLabel(
                    accountKind(acc)
                  )}
                </span>

                <span className="block min-w-0 overflow-x-auto no-scrollbar">
                  <Money
                    value={accountBalance(
                      s,
                      acc.id
                    )}
                    currency={s.currency}
                    size="l"
                    variant="editorial"
                    adaptive
                  />
                </span>
              </span>

              <ChevronRight
                aria-hidden="true"
                className="size-5 shrink-0 text-ink-3"
              />
            </button>
          ) : null}

          {cards.length > 1 ? (
            <div className="flex items-center justify-between gap-3">
              <p className="text-caption text-ink-3">
                Листайте карты вверх-вниз
              </p>

              <span className="num shrink-0 text-caption text-ink-3">
                {Math.min(
                  active + 1,
                  cards.length
                )}{" "}
                / {cards.length}
              </span>
            </div>
          ) : null}
        </div>
      ) : (
        /* 07 — ARCHITECTURAL LIST */

        <ul className="divide-y divide-line border-y border-line">
          {s.accounts.map((a) => (
            <AccountRow
              key={a.id}
              account={a}
              balance={accountBalance(
                s,
                a.id
              )}
              currency={s.currency}
              onOpen={() =>
                setOpen(a.id)
              }
            />
          ))}
        </ul>
      )}

      {/* 08 — ADD ACCOUNT */}

      <Button
        variant="outline"
        fullWidth
        aria-haspopup="dialog"
        onClick={() => setAdding(true)}
      >
        <Plus aria-hidden="true" />
        Новый счёт
      </Button>

      {/* 09 — NEW ACCOUNT SHEET */}

      <Sheet
        open={adding}
        onClose={() => setAdding(false)}
        title="Новый счёт"
        variant="editorial"
        eyebrow="Architectural Wallet"
        description="Добавьте счёт для учёта денег."
      >
        {adding ? (
          <NewAccount
            currency={s.currency}
            onDone={() =>
              setAdding(false)
            }
          />
        ) : null}
      </Sheet>

      {/* 10 — ACCOUNT DETAILS SHEET */}

      <Sheet
        open={!!opened}
        onClose={() => setOpen(null)}
        title={opened?.name ?? "Счёт"}
        variant="editorial"
        eyebrow="Account Details"
      >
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

/* ==========================================================
   11 — ACCOUNT ROW
   ========================================================== */

function AccountRow({
  account,
  balance,
  currency,
  onOpen,
}: {
  account: Account;
  balance: number;
  currency: string;
  onOpen: () => void;
}) {
  return (
    <li className="min-w-0">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`Открыть счёт: ${account.name}, ${fmtMoney(balance, currency)}`}
        onClick={onOpen}
        className="flex min-h-16 w-full min-w-0 items-center gap-3 py-4 text-left active:opacity-70"
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-field border border-line-soft bg-card">
          <KindIcon
            kind={accountKind(account)}
            className="size-5 text-ink-2"
          />
        </span>

        <span className="min-w-0 flex-1 space-y-1">
          <span className="block break-words text-body font-semibold">
            {account.name}
          </span>

          <span className="block text-caption text-ink-3">
            {kindLabel(
              accountKind(account)
            )}
          </span>

          <span
            className={cn(
              "block min-w-0 overflow-x-auto no-scrollbar",
              balance < 0 &&
                "underline decoration-ink-3 underline-offset-4"
            )}
          >
            <Money
              value={balance}
              currency={currency}
              size="m"
              variant="editorial"
              adaptive
            />
          </span>
        </span>

        <ChevronRight
          aria-hidden="true"
          className="size-4 shrink-0 text-ink-3"
        />
      </button>
    </li>
  );
}

/* ==========================================================
   12 — ACCOUNT KIND

   Public export preserved.
   ========================================================== */

export function KindIcon({
  kind,
  className,
}: {
  kind: AccountKind;
  className?: string;
}) {
  const I = {
    card: CreditCard,
    cash: Banknote,
    savings: Landmark,
    other: Wallet,
  }[kind];

  return (
    <I
      aria-hidden="true"
      className={className}
    />
  );
}

const kindLabel = (
  k: AccountKind
) =>
  ACCOUNT_KINDS.find(
    (x) => x.value === k
  )?.label ?? "Счёт";

/* ==========================================================
   13 — NEW ACCOUNT
   ========================================================== */

function NewAccount({
  currency,
  onDone,
}: {
  currency: string;
  onDone: () => void;
}) {
  const [name, setName] =
    useState("");

  const [start, setStart] =
    useState("");

  const [kind, setKind] =
    useState<AccountKind>("card");

  const [error, setError] =
    useState("");

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();

        const n = name.trim();

        if (!n) {
          setError(
            "Введите название счёта."
          );
          return;
        }

        const st0 = parseNum(
          start || "0"
        );

        if (!Number.isFinite(st0)) {
          setError(
            "Начальный остаток должен быть числом."
          );
          return;
        }

        update((st) => ({
          ...st,

          accounts: [
            ...st.accounts,
            {
              id: uid(),
              name: n,
              start: st0,
              video: st.accounts.length,
              kind,
            },
          ],
        }));

        onDone();
      }}
    >
      <div className="space-y-2">
        <p className="ayra-editorial">
          Тип счёта
        </p>

        <Segmented<AccountKind>
          variant="pills"
          value={kind}
          onChange={setKind}
          options={ACCOUNT_KINDS}
          label="Тип нового счёта"
        />
      </div>

      <Field label="Название">
        <Input
          placeholder="Например, Основной счёт"
          value={name}
          required
          onChange={(e) => {
            setName(e.target.value);
            setError("");
          }}
        />
      </Field>

      <Field
        label={`Начальный остаток, ${currency}`}
      >
        <Input
          variant="financial"
          inputMode="decimal"
          placeholder="0"
          value={start}
          onChange={(e) => {
            setStart(
              e.target.value.replace(
                "−",
                "-"
              )
            );

            setError("");
          }}
        />
      </Field>

      <p className="text-caption text-ink-3">
        Укажите сумму, которая была
        на счёте до первой записи
        операции в AYRA.
      </p>

      {error ? (
        <p
          role="alert"
          className="rounded-field border border-line bg-surface p-3 text-sub text-ink"
        >
          {error}
        </p>
      ) : null}

      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={onDone}
        >
          Отмена
        </Button>

        <Button
          type="submit"
          disabled={!name.trim()}
        >
          Добавить
        </Button>
      </div>
    </form>
  );
}

/* ==========================================================
   14 — ACCOUNT DETAILS
   ========================================================== */

function AccountActions({
  s,
  acc,
  onDone,
}: {
  s: State;
  acc: Account;
  onDone: () => void;
}) {
  const [name, setName] =
    useState(acc.name);

  const [start, setStart] =
    useState(String(acc.start));

  const [kind, setKind] =
    useState<AccountKind>(
      accountKind(acc)
    );

  const [removing, setRemoving] =
    useState(false);

  const [moveTo, setMoveTo] =
    useState(
      s.accounts.find(
        (a) => a.id !== acc.id
      )?.id ?? ""
    );

  const [error, setError] =
    useState("");

  const n = accountUses(
    s,
    acc.id
  );

  const balance = accountBalance(
    s,
    acc.id
  );

  const history = s.transactions
    .filter(
      (t) =>
        t.accountId === acc.id ||
        t.toAccountId === acc.id
    )
    .sort((a, b) =>
      b.date.localeCompare(a.date)
    )
    .slice(0, 5);

  const others =
    s.accounts.filter(
      (a) => a.id !== acc.id
    );

  const target =
    others.find(
      (a) => a.id === moveTo
    );

  return (
    <div className="min-w-0 space-y-6">

      {/* 15 — BALANCE */}

      <div className="min-w-0 space-y-3 rounded-card border border-line-soft bg-card p-5">
        <div className="flex items-center justify-between gap-2">
          <p className="ayra-editorial">
            Баланс на сегодня
          </p>

          <KindIcon
            kind={accountKind(acc)}
            className="size-5 shrink-0 text-ink-3"
          />
        </div>

        <div className="min-w-0 overflow-x-auto no-scrollbar">
          <Money
            value={balance}
            currency={s.currency}
            size="xl"
            variant="editorial"
            adaptive
          />
        </div>

        <div className="flex flex-wrap justify-between gap-2 text-caption text-ink-3">
          <span>
            {kindLabel(
              accountKind(acc)
            )}
          </span>

          <span>
            {n}{" "}
            {plural(
              n,
              "операция",
              "операции",
              "операций"
            )}
          </span>
        </div>
      </div>

      {/* 16 — EDIT ACCOUNT */}

      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();

          const v = name.trim();

          const st0 = parseNum(
            start || "0"
          );

          if (!v) {
            setError(
              "Введите название."
            );
            return;
          }

          if (!Number.isFinite(st0)) {
            setError(
              "Начальный остаток — число, например 12 500 или −3000."
            );
            return;
          }

          update((st) => ({
            ...st,

            accounts: st.accounts.map(
              (a) =>
                a.id === acc.id
                  ? {
                      ...a,
                      name: v,
                      start: st0,
                      kind,
                    }
                  : a
            ),
          }));

          onDone();
        }}
      >
        <p className="ayra-editorial">
          Настройки счёта
        </p>

        <Segmented<AccountKind>
          variant="pills"
          value={kind}
          onChange={setKind}
          options={ACCOUNT_KINDS}
          label="Тип счёта"
        />

        <Field label="Название">
          <Input
            value={name}
            required
            onChange={(e) => {
              setName(e.target.value);
              setError("");
            }}
          />
        </Field>

        <Field
          label={`Начальный остаток, ${s.currency}`}
        >
          <Input
            inputMode="decimal"
            value={start}
            onChange={(e) => {
              setStart(
                e.target.value.replace(
                  "−",
                  "-"
                )
              );

              setError("");
            }}
          />
        </Field>

        <p className="text-caption text-ink-3">
          Сколько было на счёте до
          первой записи. Если баланс
          расходится с банком —
          поправьте здесь.
        </p>

        {error ? (
          <p
            role="alert"
            className="rounded-field border border-line bg-surface p-3 text-sub text-ink"
          >
            {error}
          </p>
        ) : null}

        <Button
          type="submit"
          fullWidth
        >
          Сохранить
        </Button>
      </form>

      {/* 17 — ACCOUNT HISTORY */}

      {history.length ? (
        <div className="space-y-3 border-t border-line pt-5">
          <p className="ayra-editorial">
            Account History
          </p>

          <div className="flex items-center justify-between gap-2">
            <h3 className="min-w-0 text-headline font-semibold">
              Последние операции
            </h3>

            <Link
              href={`/operations/?account=${acc.id}`}
              className="flex min-h-11 shrink-0 items-center text-sub text-ink-3"
              onClick={onDone}
            >
              Все

              <ChevronRight
                aria-hidden="true"
                className="size-4"
              />
            </Link>
          </div>

          <ul className="divide-y divide-line">
            {history.map((t) => (
              <TxRow
                key={t.id}
                s={s}
                t={t}
                withDate
              />
            ))}
          </ul>
        </div>
      ) : null}

      {/* 18 — ACCOUNT MANAGEMENT */}

      <div className="space-y-3 border-t border-line pt-5">
        <p className="ayra-editorial">
          Управление счётом
        </p>

        {others.length === 0 ? (
          <p className="text-caption text-ink-3">
            Это единственный счёт —
            его нельзя удалить.
          </p>
        ) : !removing ? (
          <Button
            variant="outline"
            fullWidth
            onClick={() =>
              setRemoving(true)
            }
          >
            <Trash2 aria-hidden="true" />
            Удалить счёт
          </Button>
        ) : (
          <div className="space-y-4 rounded-card border border-line bg-card p-4">
            <p className="break-words text-headline font-semibold">
              Удалить «{acc.name}»?
            </p>

            {n || balance ? (
              <>
                <Field label="Перенести баланс и операции на счёт">
                  <Select
                    value={moveTo}
                    onChange={(e) =>
                      setMoveTo(
                        e.target.value
                      )
                    }
                  >
                    {others.map((a) => (
                      <option
                        key={a.id}
                        value={a.id}
                      >
                        {a.name}
                      </option>
                    ))}
                  </Select>
                </Field>

                <div className="space-y-2 rounded-field bg-surface p-3">
                  <p className="text-sub text-ink-3">
                    Будет перенесено
                  </p>

                  <div className="min-w-0 overflow-x-auto no-scrollbar">
                    <Money
                      value={balance}
                      currency={s.currency}
                      size="l"
                      adaptive
                    />
                  </div>

                  <p className="break-words text-caption text-ink-3">
                    {n}{" "}
                    {plural(
                      n,
                      "операция",
                      "операции",
                      "операций"
                    )}{" "}
                    перейдут на
                    «{target?.name}».
                    Общий капитал
                    не изменится.
                  </p>
                </div>

                <Button
                  fullWidth
                  disabled={!target}
                  onClick={() => {
                    if (!target) return;

                    update((st) =>
                      deleteAccountMove(
                        st,
                        acc.id,
                        moveTo
                      )
                    );

                    onDone();
                  }}
                >
                  Перенести и удалить
                </Button>

                <Button
                  variant="ghost"
                  fullWidth
                  className="h-auto min-h-11 whitespace-normal py-3 text-ink-3"
                  onClick={() => {
                    if (
                      !confirm(
                        `Удалить счёт вместе с его доходами и расходами? Капитал уменьшится на ${fmtMoney(balance, s.currency)}. Переводы в копилки и на другие счета останутся.`
                      )
                    ) {
                      return;
                    }

                    update((st) =>
                      deleteAccountDrop(
                        st,
                        acc.id
                      )
                    );

                    onDone();
                  }}
                >
                  Удалить вместе
                  с доходами и расходами
                </Button>
              </>
            ) : (
              <Button
                fullWidth
                onClick={() => {
                  update((st) =>
                    deleteAccountDrop(
                      st,
                      acc.id
                    )
                  );

                  onDone();
                }}
              >
                Удалить пустой счёт
              </Button>
            )}

            <Button
              variant="secondary"
              fullWidth
              onClick={() =>
                setRemoving(false)
              }
            >
              Отмена
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ==========================================================
   AYRA LIFE 3.0
   END — ARCHITECTURAL WALLET
   ========================================================== */
