
"use client";

import { useState } from "react";
import Link from "next/link";

import {
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
} from "lucide-react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Money } from "@/components/ui/money";
import { Segmented } from "@/components/ui/segmented";
import { CategoryIcon } from "@/components/finance";

import {
  daysUntil,
  plural,
  type PlannedItem,
} from "@/lib/finance";

import { sumMoney } from "@/lib/money";
import { shortDate } from "@/lib/date";
import { cn } from "@/lib/utils";

/* ==========================================================
   AYRA LIFE 3.0
   ARCHITECTURAL INTELLIGENCE
   Stage 4.4.1 — Financial Timeline
   ========================================================== */

type TimelineFilter =
  | "all"
  | "expense"
  | "income";

type FinancialTimelineProps = {
  items: PlannedItem[];
  currency: string;
  until: string;
  ready: boolean;
  onEdit: (item: PlannedItem) => void;
  onPay: (item: PlannedItem) => void;
};

const MONTHS = [
  "ЯНВ", "ФЕВ", "МАР", "АПР",
  "МАЙ", "ИЮН", "ИЮЛ", "АВГ",
  "СЕН", "ОКТ", "НОЯ", "ДЕК",
];

const FILTERS: {
  value: TimelineFilter;
  label: string;
}[] = [
  { value: "all", label: "Все" },
  { value: "expense", label: "Расходы" },
  { value: "income", label: "Доходы" },
];

/* 01 — DATE STATUS */

function dateStatus(item: PlannedItem) {
  const d = daysUntil(item.date);

  if (item.overdue || d < 0) {
    return "Просрочено";
  }

  if (d === 0) return "Сегодня";
  if (d === 1) return "Завтра";

  return `Через ${d} ${plural(
    d,
    "день",
    "дня",
    "дней"
  )}`;
}

/* ==========================================================
   02 — FINANCIAL TIMELINE
   ========================================================== */

export function FinancialTimeline({
  items,
  currency,
  until,
  ready,
  onEdit,
  onPay,
}: FinancialTimelineProps) {
  const [filter, setFilter] =
    useState<TimelineFilter>("all");

  const [expanded, setExpanded] =
    useState(false);

  const ordered = [...items].sort(
    (a, b) => a.date.localeCompare(b.date)
  );

  const expenses = sumMoney(
    ordered
      .filter((p) => p.type === "expense")
      .map((p) => p.amount)
  );

  const income = sumMoney(
    ordered
      .filter((p) => p.type === "income")
      .map((p) => p.amount)
  );

  const overdue = ordered.filter(
    (p) => p.overdue || daysUntil(p.date) < 0
  ).length;

  const filtered = ordered.filter(
    (p) => filter === "all" || p.type === filter
  );

  const visible = expanded
    ? filtered
    : filtered.slice(0, 5);

  return (
    <Card
      variant="editorial"
      padding="none"
      className="min-w-0 space-y-5 py-5"
      aria-busy={!ready}
    >
      {/* 03 — SECTION IDENTITY */}

      <div className="flex items-center justify-between gap-2">
        <p className="ayra-editorial">
          04 / Financial Timeline
        </p>

        <span className="shrink-0 text-caption text-ink-3">
          14 дней
        </span>
      </div>

      <div className="flex items-center justify-between gap-3">
        <h2 className="min-w-0 text-title font-semibold">
          Ближайшие платежи
        </h2>

        <CalendarDays
          aria-hidden="true"
          className="size-5 shrink-0 text-ink-3"
        />
      </div>

      {!ready ? (
        <div
          role="status"
          aria-label="Загрузка платежей"
          className="space-y-3"
        >
          <div className="skeleton h-10 w-2/3 rounded-field" />
          <div className="skeleton h-20 rounded-card" />
        </div>
      ) : ordered.length === 0 ? (
        /* 04 — EMPTY STATE */

        <div className="rounded-card border border-line-soft bg-card p-5">
          <CalendarDays
            aria-hidden="true"
            className="mb-3 size-7 text-ink-3"
          />

          <p className="text-headline font-semibold">
            Нет ближайших платежей
          </p>

          <p className="mt-2 text-sub text-ink-3">
            До {shortDate(until)} нет
            запланированных операций
            или неоплаченных обязательств
            в этом списке.
          </p>
        </div>
      ) : (
        <>
          {/* 05 — FINANCIAL SUMMARY */}

          <div className="min-w-0 space-y-2">
            <p className="text-sub text-ink-3">
              Предстоящие и просроченные расходы
            </p>

            <div className="min-w-0 overflow-x-auto no-scrollbar">
              <Money
                value={expenses}
                currency={currency}
                size="xl"
                variant="editorial"
                adaptive
              />
            </div>

            <div className="flex flex-wrap justify-between gap-2 text-caption text-ink-3">
              <span>
                {ordered.length}{" "}
                {plural(
                  ordered.length,
                  "операция",
                  "операции",
                  "операций"
                )}
              </span>

              <span>
                До {shortDate(until)}
              </span>
            </div>
          </div>

          <div className="grid min-w-0 grid-cols-2 gap-3 border-y border-line py-4">
            <div className="min-w-0 space-y-2">
              <p className="text-caption text-ink-3">
                Ожидаемые доходы
              </p>

              <div className="min-w-0 overflow-x-auto no-scrollbar">
                <Money
                  value={income}
                  currency={currency}
                  size="m"
                  sign
                  adaptive
                />
              </div>
            </div>

            <div className="min-w-0 space-y-2">
              <p className="text-caption text-ink-3">
                Просрочено
              </p>

              <p className="num text-money-m font-semibold">
                {overdue}
              </p>
            </div>
          </div>

          {/* 06 — FILTERS */}

          <Segmented<TimelineFilter>
            value={filter}
            options={FILTERS}
            variant="box"
            onChange={(value) => {
              setFilter(value);
              setExpanded(false);
            }}
          />

          {/* 07 — TIMELINE */}

          {visible.length ? (
            <ul className="divide-y divide-line">
              {visible.map((item) => (
                <TimelineRow
                  key={item.key}
                  item={item}
                  currency={currency}
                  onEdit={onEdit}
                  onPay={onPay}
                />
              ))}
            </ul>
          ) : (
            <p className="py-4 text-center text-sub text-ink-3">
              Нет операций выбранного типа.
            </p>
          )}

          {filtered.length > 5 && (
            <Button
              variant="ghost"
              fullWidth
              aria-expanded={expanded}
              onClick={() =>
                setExpanded((v) => !v)
              }
            >
              {expanded
                ? "Свернуть"
                : `Показать ещё ${filtered.length - 5}`}

              <ChevronDown
                aria-hidden="true"
                className={cn(
                  "transition-transform",
                  "motion-reduce:transition-none",
                  expanded && "rotate-180"
                )}
              />
            </Button>
          )}
        </>
      )}

      {/* 08 — PLANS NAVIGATION */}

      <Link
        href="/plans/"
        className="flex min-h-11 items-center justify-between gap-3 border-t border-line pt-3 text-body font-medium"
      >
        Все планы

        <ArrowUpRight
          aria-hidden="true"
          className="size-5 shrink-0 text-ink-3"
        />
      </Link>
    </Card>
  );
}

/* ==========================================================
   09 — TIMELINE ROW
   ========================================================== */

function TimelineRow({
  item,
  currency,
  onEdit,
  onPay,
}: {
  item: PlannedItem;
  currency: string;
  onEdit: (item: PlannedItem) => void;
  onPay: (item: PlannedItem) => void;
}) {
  const day = item.date.slice(8, 10);

  const month =
    MONTHS[Number(item.date.slice(5, 7)) - 1];

  const overdue =
    item.overdue || daysUntil(item.date) < 0;

  const details = (
    <>
      <p className="break-words text-body font-semibold">
        {item.name}
      </p>

      <p
        className={cn(
          "mt-1 text-caption",
          overdue
            ? "font-semibold text-ink"
            : "text-ink-3"
        )}
      >
        {dateStatus(item)}
      </p>

      <p className="mt-1 break-words text-caption text-ink-3">
        {item.recurring
          ? "Регулярный платёж"
          : "Запланировано"}
      </p>
    </>
  );

  return (
    <li className="min-w-0 py-4">
      <div className="flex min-w-0 items-start gap-3">

        {/* DATE COLUMN */}

        <div className="w-10 shrink-0 border-r border-line pr-2 text-center">
          <time
            dateTime={item.date}
            aria-label={shortDate(item.date)}
            className="block"
          >
            <span className="num block text-title font-medium leading-none">
              {day}
            </span>

            <span className="mt-1 block text-[10px] text-ink-3">
              {month}
            </span>
          </time>
        </div>

        {/* TRANSACTION DETAILS */}

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-start gap-2">
            <CategoryIcon
              name={item.category}
              className="size-8 shrink-0"
            />

            {item.tx ? (
              <button
                type="button"
                aria-label={`Редактировать: ${item.name}`}
                aria-haspopup="dialog"
                className="min-h-11 min-w-0 flex-1 text-left"
                onClick={() => onEdit(item)}
              >
                {details}
              </button>
            ) : (
              <div className="min-w-0 flex-1">
                {details}
              </div>
            )}
          </div>

          {/* AMOUNT AND PAYMENT ACTION */}

          <div className="mt-3 flex min-w-0 flex-wrap items-center justify-between gap-2">
            <div className="min-w-0 max-w-full overflow-x-auto no-scrollbar">
              <Money
                value={
                  item.type === "income"
                    ? item.amount
                    : -item.amount
                }
                currency={currency}
                size="m"
                sign
                adaptive
              />
            </div>

            {item.recurring ? (
              <Button
                variant="secondary"
                size="sm"
                className="min-h-11 shrink-0"
                aria-label={
                  item.type === "income"
                    ? `Подтвердить поступление: ${item.name}`
                    : `Подтвердить оплату: ${item.name}`
                }
                onClick={() => onPay(item)}
              >
                {item.type === "income"
                  ? "Пришло"
                  : "Оплатил"}
              </Button>
            ) : item.tx ? (
              <Button
                variant="ghost"
                size="sm"
                className="min-h-11 shrink-0"
                onClick={() => onEdit(item)}
              >
                Изменить
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </li>
  );
}

/* ==========================================================
   END — FINANCIAL TIMELINE
   ========================================================== */
