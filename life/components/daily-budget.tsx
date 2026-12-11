
"use client";

import { useId, useState } from "react";
import Link from "next/link";

import {
  ChevronDown,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowRight,
} from "lucide-react";

import {
  Card,
  CardTitle,
} from "@/components/ui/card";

import {
  Button,
  buttonVariants,
} from "@/components/ui/button";

import { Money } from "@/components/ui/money";
import { Progress } from "@/components/ui/progress";

import type { State } from "@/lib/store";

import {
  dailyBudget,
  plural,
} from "@/lib/finance";

import { fmtMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

/* ==========================================================
   AYRA LIFE 3.0
   ARCHITECTURAL INTELLIGENCE

   Dashboard / Stage 4.2
   Daily Control — Orbit

   Financial calculations remain in lib/finance.ts.
   ========================================================== */

type DailyBudgetProps = {
  s: State;
  onIncome: () => void;
};

/* ==========================================================
   01 — DAILY CONTROL
   ========================================================== */

export function DailyBudget({
  s,
  onIncome,
}: DailyBudgetProps) {
  const [how, setHow] = useState(false);

  const explanationId = useId();

  const b = dailyBudget(s);

  const cur = s.currency;

  /* ========================================================
     02 — EMPTY STATE

     Existing behavior preserved.
     ======================================================== */

  if (!b.hasBase) {
    return (
      <Card
        variant="editorial"
        padding="none"
        className="space-y-4 py-5"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="ayra-editorial">
            02 / Daily Control
          </p>

          <span className="text-caption text-ink-3">
            ORBIT
          </span>
        </div>

        <CardTitle className="text-title">
          Дневной бюджет
        </CardTitle>

        <div className="rounded-card border border-line-soft bg-card p-5">
          <div
            className="mx-auto w-28 opacity-60"
            aria-hidden="true"
          >
            <Progress
              variant="orbit"
              value={0}
              size="default"
              animated={false}
            />
          </div>

          <p className="mt-4 text-headline font-medium">
            Настройте дневной бюджет
          </p>

          <p className="mt-2 text-sub text-ink-3">
            Запишите доход этого месяца
            или добавьте регулярную
            зарплату в «Планах» — и AYRA
            посчитает, сколько можно
            тратить каждый день, чтобы
            дотянуть до конца месяца.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-2 min-[380px]:grid-cols-2">
            <Button
              fullWidth
              onClick={onIncome}
            >
              Записать доход
            </Button>

            <Link
              href="/plans/"
              className={cn(
                buttonVariants({
                  variant: "secondary",
                }),
                "w-full"
              )}
            >
              Открыть планы
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  /* ========================================================
     03 — EXISTING FINANCIAL VALUES

     Only the visual percentage is calculated here.
     No changes to the financial algorithm.
     ======================================================== */

  const over = b.leftToday < 0;

  const usedPct =
    b.limit > 0
      ? (b.spentToday / b.limit) * 100
      : b.spentToday > 0
        ? 100
        : 0;

  const displayPct = Math.max(
    0,
    Math.round(usedPct)
  );

  const remaining = over
    ? -b.leftToday
    : b.leftToday;

  const forecastNegative =
    b.forecast < 0;

  const forecastValue =
    forecastNegative
      ? -b.forecast
      : b.forecast;

  /* ========================================================
     04 — MAIN COMPOSITION
     ======================================================== */

  return (
    <Card
      variant="editorial"
      padding="none"
      className="min-w-0 space-y-5 py-5"
    >
      {/* Section identity */}

      <div className="flex items-center justify-between gap-2">
        <p className="ayra-editorial">
          02 / Daily Control
        </p>

        <span className="text-caption text-ink-3">
          ORBIT
        </span>
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <CardTitle className="text-title">
          Дневной бюджет
        </CardTitle>

        <p className="text-caption text-ink-3">
          ещё {b.daysLeft}{" "}
          {plural(
            b.daysLeft,
            "день",
            "дня",
            "дней"
          )}
        </p>
      </div>

      {/* ====================================================
          05 — ORBIT FINANCIAL INSTRUMENT
          ==================================================== */}

      <div className="flex min-w-0 flex-col items-center">

        <div
          className="relative w-full max-w-[272px]"
        >
          {/*
           * Progress handles visual normalization,
           * overflow pattern and reduced motion.
           *
           * The actual financial value remains
           * available independently of the ring.
           */}

          <div aria-hidden="true">
            <Progress
              value={usedPct}
              over={over}
              variant="orbit"
              size="lg"
              showValue={false}
              animated={!s.saver}
              className="mx-auto w-full max-w-none"
            />
          </div>

          <div
            className={[
              "pointer-events-none absolute inset-0",
              "flex min-w-0 flex-col",
              "items-center justify-center",
              "gap-1 px-[18%] text-center",
            ].join(" ")}
          >
            <p className="ayra-editorial tracking-[0.08em]">
              {over
                ? "Перерасход"
                : "Доступно сегодня"}
            </p>

            <div className="max-w-full">
              <Money
                value={remaining}
                currency={cur}
                size="l"
                cents="never"
                variant="editorial"
                adaptive
                className="max-w-full"
              />
            </div>

            <p className="num text-caption text-ink-3">
              {b.limit > 0
                ? `${displayPct}% лимита`
                : "Лимит отсутствует"}
            </p>
          </div>
        </div>

        {over && (
          <p className="mt-2 text-center text-sub font-medium">
            Сегодняшний лимит превышен
          </p>
        )}
      </div>

      {/* ====================================================
          06 — DAILY FINANCIAL METRICS
          ==================================================== */}

      <div className="grid min-w-0 grid-cols-2 gap-3">
        <BudgetMetric
          label="Лимит в день"
          value={b.limit}
          currency={cur}
          cents="never"
        />

        <BudgetMetric
          label="Потрачено"
          value={b.spentToday}
          currency={cur}
        />
      </div>

      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
        <div className="min-w-0">
          <p className="text-sub font-medium">
            Свободные деньги
          </p>

          <p className="text-caption text-ink-3">
            До конца месяца
          </p>
        </div>

        <div className="max-w-full overflow-x-auto no-scrollbar">
          <Money
            value={Math.max(0, b.free)}
            currency={cur}
            size="m"
            cents="never"
            variant="editorial"
            adaptive
          />
        </div>
      </div>

      {/* ====================================================
          07 — FINANCIAL WARNING
          ==================================================== */}

      {b.free <= 0 && (
        <div className="space-y-2 rounded-card border border-line bg-surface p-4">
          <p className="ayra-editorial">
            Финансовое внимание
          </p>

          <p className="text-sub">
            {b.free < 0
              ? "Свободных денег до конца месяца нет: расходы и платежи больше доходов на"
              : "Свободных денег до конца месяца не осталось."}
          </p>

          {b.free < 0 && (
            <div className="max-w-full overflow-x-auto no-scrollbar">
              <Money
                value={-b.free}
                currency={cur}
                size="m"
                variant="editorial"
                adaptive
              />
            </div>
          )}
        </div>
      )}

      {/* ====================================================
          08 — MONTHLY OUTLOOK
          ==================================================== */}

      <div className="space-y-4 border-t border-line pt-5">
        <p className="ayra-editorial">
          Monthly Outlook
        </p>

        <ul className="space-y-4">
          <ForecastLine
            icon={
              <ArrowUpRight
                className="size-4"
              />
            }
            label={
              `Ожидается платежей` +
              countOf(
                b.planned,
                "expense"
              )
            }
            value={
              b.plannedExpense
                ? `−${fmtMoney(
                    b.plannedExpense,
                    cur
                  )}`
                : "нет"
            }
          />

          <ForecastLine
            icon={
              <ArrowDownLeft
                className="size-4"
              />
            }
            label={
              `Ожидается поступлений` +
              countOf(
                b.planned,
                "income"
              )
            }
            value={
              b.plannedIncome
                ? `+${fmtMoney(
                    b.plannedIncome,
                    cur
                  )}`
                : "нет"
            }
          />
        </ul>

        {/* Monthly forecast */}

        <Card
          variant="surface"
          padding="default"
          className="space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="ayra-editorial">
              Прогноз
            </p>

            <ArrowRight
              aria-hidden="true"
              className="size-4 text-ink-3"
            />
          </div>

          <p className="text-sub text-ink-3">
            {forecastNegative
              ? "Не хватит до конца месяца"
              : "Остаток на конец месяца"}
          </p>

          <div className="max-w-full overflow-x-auto no-scrollbar">
            <Money
              value={forecastValue}
              currency={cur}
              size="l"
              cents="never"
              variant="editorial"
              adaptive
              sign={!forecastNegative}
            />
          </div>

          <div className="border-t border-line pt-3">
            <p className="text-caption text-ink-3">
              Обычный темп расходов
            </p>

            <p className="num mt-1 break-words text-body font-medium">
              {b.pace
                ? `≈ ${fmtMoney(
                    b.pace,
                    cur,
                    "never"
                  )} / день`
                : "Пока неизвестен"}
            </p>
          </div>
        </Card>
      </div>

      {/* ====================================================
          09 — CALCULATION TRANSPARENCY
          ==================================================== */}

      <div className="border-t border-line pt-2">
        <button
          type="button"
          onClick={() =>
            setHow((v) => !v)
          }
          aria-expanded={how}
          aria-controls={explanationId}
          className={[
            "ayra-press",
            "flex min-h-11 w-full",
            "items-center justify-between",
            "gap-3 text-left",
            "text-sub text-ink-3",
          ].join(" ")}
        >
          <span>
            Как считается
          </span>

          <ChevronDown
            aria-hidden="true"
            className={cn(
              "size-4 shrink-0",
              "transition-transform",
              "motion-reduce:transition-none",
              how && "rotate-180"
            )}
          />
        </button>

        <div
          id={explanationId}
          hidden={!how}
          className="space-y-3 pb-2 pt-2 text-caption text-ink-3"
        >
          <Explanation
            number="01"
            title="Свободно"
          >
            Доходы этого месяца минус
            расходы до вчерашнего дня,
            плюс ожидаемые поступления,
            минус ожидаемые платежи до
            конца месяца.
          </Explanation>

          <Explanation
            number="02"
            title="Лимит в день"
          >
            Свободные деньги, поделённые
            на оставшиеся дни, включая
            сегодня. Траты сегодня
            уменьшают остаток только на
            сегодня, а завтра лимит
            пересчитается.
          </Explanation>

          <Explanation
            number="03"
            title="Прогноз"
          >
            Что останется, если тратить
            в обычном темпе:{" "}
            {b.pace
              ? `≈ ${fmtMoney(
                  b.pace,
                  cur,
                  "never"
                )} в день`
              : "темп пока неизвестен"}
            . Регулярные и запланированные
            платежи в темп не входят —
            они учтены отдельно. Крупные
            разовые траты (больше пяти
            обычных) тоже не растягиваются
            на оставшиеся дни.
          </Explanation>

          <Explanation
            number="04"
            title="Переводы"
          >
            Переводы между счетами и
            в копилки не считаются ни
            доходом, ни расходом.
            Операции с будущей датой
            ждут своего дня.
          </Explanation>
        </div>
      </div>
    </Card>
  );
}

/* ==========================================================
   10 — BUDGET METRIC
   ========================================================== */

function BudgetMetric({
  label,
  value,
  currency,
  cents = "auto",
}: {
  label: string;
  value: number;
  currency: string;
  cents?: "auto" | "always" | "never";
}) {
  return (
    <div className="min-w-0 space-y-2 rounded-tile border border-line-soft bg-card p-3">
      <p className="text-caption text-ink-3">
        {label}
      </p>

      <div className="min-w-0 overflow-x-auto no-scrollbar">
        <Money
          value={value}
          currency={currency}
          size="m"
          cents={cents}
          variant="editorial"
          adaptive
        />
      </div>
    </div>
  );
}

/* ==========================================================
   11 — FORECAST LINE
   ========================================================== */

function ForecastLine({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <li className="flex min-w-0 flex-wrap items-center justify-between gap-2">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span
          aria-hidden="true"
          className={[
            "grid size-10 shrink-0",
            "place-items-center",
            "rounded-tile bg-surface",
            "text-ink-2",
          ].join(" ")}
        >
          {icon}
        </span>

        <span className="min-w-0 break-words text-sub text-ink-3">
          {label}
        </span>
      </div>

      <span className="num max-w-full break-words text-right text-body font-semibold">
        {value}
      </span>
    </li>
  );
}

/* ==========================================================
   12 — EXPLANATION
   ========================================================== */

function Explanation({
  number,
  title,
  children,
}: {
  number: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="num shrink-0 text-caption text-ink-3">
        {number}
      </span>

      <div className="min-w-0 flex-1">
        <p className="mb-1 font-semibold text-ink-2">
          {title}
        </p>

        <p>
          {children}
        </p>
      </div>
    </div>
  );
}

/* ==========================================================
   13 — EXISTING PLANNED ITEM COUNT
   ========================================================== */

const countOf = (
  list: { type: string }[],
  type: string
) => {
  const n = list.filter(
    (p) => p.type === type
  ).length;

  return n ? ` (${n})` : "";
};

/* ==========================================================
   AYRA LIFE 3.0
   END OF DAILY CONTROL / ORBIT
   ========================================================== */
