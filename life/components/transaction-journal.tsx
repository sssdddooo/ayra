
"use client";

import Link from "next/link";

import {
  ArrowUpRight,
  List,
  ReceiptText,
} from "lucide-react";

import { Card } from "@/components/ui/card";
import { Money } from "@/components/ui/money";
import { TxRow } from "@/components/finance";

import {
  type State,
  type Transaction,
} from "@/lib/store";

import {
  todayKey,
  addDays,
  shortDate,
  weekday,
} from "@/lib/date";

import { sumMoney } from "@/lib/money";
import { plural } from "@/lib/finance";

/* ==========================================================
   AYRA LIFE 3.0
   ARCHITECTURAL INTELLIGENCE

   Stage 4.6.1 — Transaction Journal
   ========================================================== */

type TransactionJournalProps = {
  s: State;
  ready: boolean;
  onEdit: (transaction: Transaction) => void;
};

const PREVIEW_LIMIT = 5;

/* ==========================================================
   01 — DATE LABEL
   ========================================================== */

function journalDate(
  date: string,
  today: string
) {
  if (date === today) {
    return "Сегодня";
  }

  if (date === addDays(today, -1)) {
    return "Вчера";
  }

  return `${weekday(date)}, ${shortDate(date)}`;
}

/* ==========================================================
   02 — TRANSACTION JOURNAL
   ========================================================== */

export function TransactionJournal({
  s,
  ready,
  onEdit,
}: TransactionJournalProps) {
  const today = todayKey();

  // Future transactions remain in Financial Timeline.

  const actual = s.transactions
    .filter((t) => t.date <= today)
    .sort((a, b) =>
      b.date.localeCompare(a.date)
    );

  const recent = actual.slice(
    0,
    PREVIEW_LIMIT
  );

  const groups = new Map<
    string,
    Transaction[]
  >();

  for (const transaction of recent) {
    const group =
      groups.get(transaction.date) ?? [];

    group.push(transaction);

    groups.set(
      transaction.date,
      group
    );
  }

  return (
    <Card
      variant="editorial"
      padding="none"
      className="min-w-0 space-y-5 py-5"
      aria-busy={!ready}
    >
      {/* 03 — SECTION IDENTITY */}

      <div className="flex items-center justify-between gap-3">
        <p className="ayra-editorial">
          06 / Transaction Journal
        </p>

        <List
          aria-hidden="true"
          className="size-5 shrink-0 text-ink-3"
        />
      </div>

      <div className="space-y-2">
        <h2 className="text-title font-semibold">
          Последние операции
        </h2>

        {ready && recent.length > 0 ? (
          <p className="text-sub text-ink-3">
            Показано {recent.length} из{" "}
            {actual.length}
          </p>
        ) : null}
      </div>

      {/* 04 — LOADING STATE */}

      {!ready ? (
        <div
          role="status"
          aria-label="Загрузка операций"
          className="space-y-3"
        >
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="flex items-center gap-3"
            >
              <div className="skeleton size-11 shrink-0 rounded-field" />

              <div className="min-w-0 flex-1 space-y-2">
                <div className="skeleton h-4 w-2/3 rounded-field" />
                <div className="skeleton h-3 w-1/2 rounded-field" />
              </div>

              <div className="skeleton h-5 w-16 rounded-field" />
            </div>
          ))}
        </div>
      ) : recent.length === 0 ? (
        /* 05 — EMPTY STATE */

        <div className="space-y-3 rounded-card border border-line-soft bg-card p-5">
          <ReceiptText
            aria-hidden="true"
            className="size-7 text-ink-3"
          />

          <h3 className="text-headline font-semibold">
            Пока нет операций
          </h3>

          <p className="text-sub text-ink-3">
            Добавьте первый расход,
            доход или перевод через
            быстрые действия выше.
          </p>
        </div>
      ) : (
        /* 06 — DATE GROUPS */

        <div className="min-w-0 space-y-5">
          {Array.from(groups.entries()).map(
            ([date, items]) => (
              <JournalDay
                key={date}
                s={s}
                date={date}
                today={today}
                items={items}
                allDayItems={actual.filter(
                  (t) => t.date === date
                )}
                onEdit={onEdit}
              />
            )
          )}
        </div>
      )}

      {/* 07 — FULL JOURNAL NAVIGATION */}

      <Link
        href="/operations/"
        className="flex min-h-11 items-center justify-between gap-3 border-t border-line pt-3 text-body font-medium"
      >
        Все операции

        <ArrowUpRight
          aria-hidden="true"
          className="size-5 shrink-0 text-ink-3"
        />
      </Link>
    </Card>
  );
}

/* ==========================================================
   08 — JOURNAL DAY
   ========================================================== */

function JournalDay({
  s,
  date,
  today,
  items,
  allDayItems,
  onEdit,
}: {
  s: State;
  date: string;
  today: string;
  items: Transaction[];
  allDayItems: Transaction[];
  onEdit: (transaction: Transaction) => void;
}) {
  // Full-day totals, not only visible records.
  // Transfers are excluded from income and expenses.

  const income = sumMoney(
    allDayItems
      .filter((t) => t.type === "income")
      .map((t) => t.amount)
  );

  const expense = sumMoney(
    allDayItems
      .filter((t) => t.type === "expense")
      .map((t) => t.amount)
  );

  const net = sumMoney([
    income,
    -expense,
  ]);

  const remaining =
    allDayItems.length - items.length;

  return (
    <section className="min-w-0 space-y-3">

      {/* 09 — DATE HEADER */}

      <div className="min-w-0 space-y-2 border-b border-line pb-3">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
          <h3
            className="text-headline font-semibold"
            suppressHydrationWarning
          >
            {journalDate(date, today)}
          </h3>

          <div className="min-w-0 max-w-full overflow-x-auto no-scrollbar">
            <Money
              value={net}
              currency={s.currency}
              size="m"
              variant="editorial"
              adaptive
              sign
            />
          </div>
        </div>

        <div className="flex flex-wrap justify-between gap-2 text-caption text-ink-3">
          <time dateTime={date}>
            {shortDate(date)}
          </time>

          <span>
            Итог за весь день
          </span>
        </div>

        {/* 10 — DAILY FINANCIAL SUMMARY */}

        <div className="grid min-w-0 grid-cols-2 gap-3 rounded-field border border-line-soft bg-card p-3">
          <div className="min-w-0 space-y-1">
            <p className="text-caption text-ink-3">
              Доходы
            </p>

            <div className="min-w-0 overflow-x-auto no-scrollbar">
              <Money
                value={income}
                currency={s.currency}
                size="body"
                adaptive
                sign
              />
            </div>
          </div>

          <div className="min-w-0 space-y-1">
            <p className="text-caption text-ink-3">
              Расходы
            </p>

            <div className="min-w-0 overflow-x-auto no-scrollbar">
              <Money
                value={-expense}
                currency={s.currency}
                size="body"
                adaptive
              />
            </div>
          </div>
        </div>
      </div>

      {/* 11 — EXISTING TRANSACTION ROWS */}

      <ul className="min-w-0 divide-y divide-line">
        {items.map((transaction) => (
          <TxRow
            key={transaction.id}
            s={s}
            t={transaction}
            onClick={() =>
              onEdit(transaction)
            }
          />
        ))}
      </ul>

      {/* 12 — ADDITIONAL RECORDS */}

      {remaining > 0 ? (
        <p className="text-caption text-ink-3">
          Ещё {remaining}{" "}
          {plural(
            remaining,
            "операция",
            "операции",
            "операций"
          )}{" "}
          за этот день в полном журнале.
        </p>
      ) : null}
    </section>
  );
}

/* ==========================================================
   AYRA LIFE 3.0
   END — TRANSACTION JOURNAL
   ========================================================== */
