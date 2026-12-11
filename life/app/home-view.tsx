
"use client";

import { roundMoney } from "@/lib/money";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import Link from "next/link";

import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  Copy,
  Download,
  Settings2,
  Upload,
} from "lucide-react";

import { FluidType } from "@/components/ui/fluid-type";

import {
  Card,
  CardDescription,
  CardTitle,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { Select } from "@/components/ui/input";
import { SettingRow } from "@/components/ui/switch";
import { Money } from "@/components/ui/money";

import { FolderShelf } from "@/components/folder-shelf";
import { Accounts } from "@/components/accounts";

import {
  Assistant,
  DraftSheet,
  Toast,
  parsedDraft,
} from "@/components/assistant";

import {
  parseQuick,
  readAddParam,
} from "@/lib/assistant";

import {
  CategoryIcon,
  TxForm,
  TxRow,
} from "@/components/finance";

import {
  exportData,
  hasImportBackup,
  importData,
  undoImport,
  update,
  useAppState,
  useHydrated,
  type State,
  type Transaction,
  type TxType,
} from "@/lib/store";

import {
  addDays,
  monthKey,
  shortDate,
  todayKey,
  weekday,
} from "@/lib/date";

import {
  fmtMoney,
  uid,
} from "@/lib/format";

import {
  capital,
  daysUntil,
  futureTransactions,
  monthTotals,
  payRecurring,
  plural,
  totalInGoals,
  totalOnAccounts,
  upcoming,
  type PlannedItem,
} from "@/lib/finance";

import { DailyBudget } from "@/components/daily-budget";
import { MONO_GLASS } from "@/lib/colors";
import { cn } from "@/lib/utils";

/* ==========================================================
   AYRA LIFE 3.0
   ARCHITECTURAL INTELLIGENCE
   Financial Command Center

   Stage 4.3.2 — Quick Action Grid
   ========================================================== */

const CURRENCIES = [
  "₽", "$", "€", "₸", "₴",
  "Br", "сум", "₾", "֏", "£",
];

const MONTHS_SHORT = [
  "янв", "фев", "мар", "апр",
  "май", "июн", "июл", "авг",
  "сен", "окт", "ноя", "дек",
];

const MONTHS_FULL = [
  "Январь", "Февраль", "Март",
  "Апрель", "Май", "Июнь",
  "Июль", "Август", "Сентябрь",
  "Октябрь", "Ноябрь", "Декабрь",
];

const monthShort = (m: string) =>
  MONTHS_SHORT[Number(m.slice(5, 7)) - 1];

const monthFull = (m: string) =>
  MONTHS_FULL[Number(m.slice(5, 7)) - 1];

/* 01 — GREETING */

function greeting() {
  const h = new Date().getHours();

  if (h < 5) return "Доброй ночи";
  if (h < 12) return "Доброе утро";
  if (h < 18) return "Добрый день";

  return "Добрый вечер";
}

/* ==========================================================
   02 — DASHBOARD
   ========================================================== */

export function HomeView() {
  const s = useAppState();
  const ready = useHydrated();

  const [sheet, setSheet] = useState<
    null | TxType | "settings"
  >(null);

  const [edit, setEdit] =
    useState<Transaction | null>(null);

  const [toast, setToast] =
    useState<Transaction | null>(null);

  const closeToast = useCallback(
    () => setToast(null),
    []
  );

  /* 03 — SIRI / SHORTCUTS */

  const [draft, setDraft] = useState<{
    tx: Partial<Transaction>;
    note: string;
  } | null>(null);

  const handled = useRef(false);

  useEffect(() => {
    if (!ready || handled.current) return;

    handled.current = true;

    const q = readAddParam(
      window.location.search
    );

    if (q == null) return;

    const url = new URL(
      window.location.href
    );

    url.searchParams.delete("add");

    window.history.replaceState(
      null,
      "",
      url.pathname +
        url.search +
        url.hash
    );

    const p = parseQuick(q, s);

    // eslint-disable-next-line react-hooks/set-state-in-effect -- одноразовая обработка ссылки из «Команд»
    setDraft(
      p
        ? {
            tx: parsedDraft(s, p),
            note:
              `Siri услышала: «${q}». ` +
              "Если всё верно — нажмите «Записать».",
          }
        : {
            tx: {
              type: "expense",
              note: q,
            },
            note:
              `Не нашли сумму в «${q}». ` +
              "Впишите её вручную.",
          }
    );
  }, [ready, s]);

  /* 04 — FINANCIAL DATA */

  const today = todayKey();
  const m = monthKey(today);
  const cur = s.currency;

  const { income, expense } =
    monthTotals(s, m);

  const soon = comingUp(s, today);

  const recent = s.transactions
    .filter((t) => t.date <= today)
    .sort((a, b) =>
      b.date.localeCompare(a.date)
    )
    .slice(0, 5);

  const inGoals = totalInGoals(s);

  return (
    <div data-dashboard="architectural">

      {/* 05 — ARCHITECTURAL HEADER */}

      <header
        className={[
          "px-[var(--page-gutter)]",
          "pt-[calc(env(safe-area-inset-top)+18px)]",
        ].join(" ")}
      >
        <div
          className={[
            "flex items-center",
            "justify-between gap-3",
            "border-b border-line pb-4",
          ].join(" ")}
        >
          <div className="min-w-0">
            <p className="text-title font-bold tracking-tight">
              ayra.
            </p>

            <p className="ayra-editorial">
              Financial Command Center
            </p>
          </div>

          <Button
            variant="secondary"
            size="icon"
            className="size-11 shrink-0 rounded-full bg-surface"
            aria-label="Настройки"
            onClick={() =>
              setSheet("settings")
            }
          >
            <Settings2 className="size-5" />
          </Button>
        </div>

        <div className="pt-4">
          <p
            className="ayra-editorial"
            suppressHydrationWarning
          >
            {weekday(today)},{" "}
            {shortDate(today)}
          </p>

          <h1
            className="mt-1 text-headline font-medium"
            suppressHydrationWarning
          >
            {greeting()}
          </h1>
        </div>
      </header>

      {/* 06 — SIGNATURE WORDMARK */}

      <div
        className="relative my-1 h-[96px]"
        data-no-swipe
      >
        {s.saver ? (
          <p
            className={[
              "grid h-full place-items-center",
              "text-[80px] font-bold leading-none",
              "tracking-[-0.04em]",
              "text-transparent",
              "[-webkit-text-stroke:1.5px_rgba(255,255,255,0.6)]",
            ].join(" ")}
          >
            ayra
          </p>
        ) : (
          <FluidType
            lines={["ayra"]}
            colors={MONO_GLASS}
            className="font-bold tracking-[-0.04em]"
            outline="rgba(255,255,255,0.6)"
          />
        )}
      </div>

      <section
        className={[
          "min-w-0 space-y-3",
          "px-[var(--page-gutter)]",
        ].join(" ")}
      >

        {/* 07 — ARCHITECTURAL CAPITAL */}

        <CapitalOverview
          s={s}
          ready={ready}
          month={m}
          income={income}
          expense={expense}
          inGoals={inGoals}
          onAction={setSheet}
        />

        {/* 08 — DAILY CONTROL / ORBIT */}

        <DailyBudget
          s={s}
          onIncome={() =>
            setSheet("income")
          }
        />

        {/* 09 — INTELLIGENCE COMPOSER */}

        <Assistant
          s={s}
          onAdded={setToast}
        />

        {/* 10 — UPCOMING PAYMENTS */}

        {soon.length ? (
          <Card>
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <CardTitle>Скоро</CardTitle>

              <Link
                href="/plans/"
                className="flex h-10 shrink-0 items-center text-sub text-ink-3"
              >
                Планы
                <ChevronRight className="size-4" />
              </Link>
            </div>

            <ul className="divide-y divide-border">
              {soon.slice(0, 5).map((p) => {
                const d = daysUntil(p.date);

                return (
                  <li
                    key={p.key}
                    className="flex items-center gap-3 py-2.5"
                  >
                    <CategoryIcon
                      name={p.category}
                    />

                    <button
                      type="button"
                      className="min-w-0 flex-1 text-left"
                      onClick={() =>
                        p.tx
                          ? setEdit(p.tx)
                          : undefined
                      }
                      disabled={!p.tx}
                    >
                      <p className="truncate text-body">
                        {p.name}
                      </p>

                      <p
                        className={cn(
                          "truncate text-caption",
                          p.overdue
                            ? "font-semibold text-ink"
                            : "text-ink-3"
                        )}
                      >
                        {p.overdue
                          ? `просрочено · ${shortDate(p.date)}`
                          : d === 0
                            ? "сегодня"
                            : d === 1
                              ? "завтра"
                              : `через ${d} ${plural(
                                  d,
                                  "день",
                                  "дня",
                                  "дней"
                                )}`}

                        {p.tx
                          ? " · запланировано"
                          : ""}
                      </p>
                    </button>

                    <span className="num shrink-0 text-body font-semibold">
                      {p.type === "income"
                        ? "+"
                        : "−"}

                      {fmtMoney(
                        p.amount,
                        cur
                      )}
                    </span>

                    {p.recurring ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        className="shrink-0"
                        onClick={() =>
                          update((st) =>
                            payRecurring(
                              st,
                              p.recurring!,
                              monthKey(p.date),
                              uid()
                            )
                          )
                        }
                      >
                        {p.type === "income"
                          ? "Пришло"
                          : "Оплатил"}
                      </Button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </Card>
        ) : null}

        {/* 11 — ACCOUNTS */}

        <Accounts s={s} />

        {/* 12 — RECENT TRANSACTIONS */}

        <Card>
          <div className="mb-1 flex items-baseline justify-between gap-2">
            <CardTitle>
              Последние операции
            </CardTitle>

            {recent.length ? (
              <Link
                href="/operations/"
                className="flex h-10 shrink-0 items-center text-sub text-ink-3"
              >
                Все
                <ChevronRight className="size-4" />
              </Link>
            ) : null}
          </div>

          {recent.length ? (
            <ul className="divide-y divide-border">
              {recent.map((t) => (
                <TxRow
                  key={t.id}
                  s={s}
                  t={t}
                  withDate
                  onClick={() => setEdit(t)}
                />
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-sub text-ink-3">
              Пока пусто. Нажмите
              «Расход» или «Доход» выше,
              чтобы записать первую
              операцию.
            </p>
          )}
        </Card>

        {/* 13 — DOCUMENT ARCHIVE */}

        <h2 className="px-1 pt-3 text-title font-semibold tracking-tight">
          Чеки и документы
        </h2>

        {ready ? (
          <FolderShelf
            folders={s.folders}
            layout="row"
          />
        ) : (
          <div className="h-[260px]" />
        )}
      </section>

      {/* 14 — TRANSACTION SHEETS */}

      <Sheet
        open={
          sheet === "expense" ||
          sheet === "income" ||
          sheet === "transfer"
        }
        onClose={() => setSheet(null)}
        title="Новая операция"
      >
        {sheet && sheet !== "settings" ? (
          <TxForm
            key={sheet}
            s={s}
            defaultType={sheet}
            onDone={() => setSheet(null)}
          />
        ) : null}
      </Sheet>

      <Sheet
        open={!!edit}
        onClose={() => setEdit(null)}
        title="Операция"
      >
        {edit ? (
          <TxForm
            key={edit.id}
            s={s}
            initial={edit}
            onDone={() => setEdit(null)}
          />
        ) : null}
      </Sheet>

      <DraftSheet
        s={s}
        draft={draft?.tx ?? null}
        note={draft?.note}
        onClose={() => setDraft(null)}
        onSaved={setToast}
      />

      <Toast
        tx={toast}
        s={s}
        onClose={closeToast}
      />

      {/* 15 — SETTINGS */}

      <Sheet
        open={sheet === "settings"}
        onClose={() => setSheet(null)}
        title="Настройки"
      >
        <SiriSetting />

        <div className="my-4 h-px bg-border" />

        <CurrencySetting value={cur} />

        <div className="my-4 h-px bg-border" />

        <SettingRow
          title="Живой фон"
          text="Анимированные символы вместо спокойной геометрии."
          on={!!s.liveBg}
          onChange={(v) =>
            update((st) => ({
              ...st,
              liveBg: v,
            }))
          }
        />

        <div className="my-4 h-px bg-border" />

        <SettingRow
          title="Экономия энергии"
          text="Без анимаций фона и живой надписи ayra."
          on={!!s.saver}
          onChange={(v) =>
            update((st) => ({
              ...st,
              saver: v,
            }))
          }
        />

        <div className="my-4 h-px bg-border" />

        <Link
          href="/design-system/"
          className="flex items-center justify-between py-1 text-headline font-semibold"
          onClick={() => setSheet(null)}
        >
          Дизайн-система AYRA

          <ChevronRight className="size-5 text-ink-3" />
        </Link>

        <div className="my-4 h-px bg-border" />

        <DataSettings />
      </Sheet>
    </div>
  );
}

/* ==========================================================
   16 — CAPITAL OVERVIEW
   ========================================================== */

function CapitalOverview({
  s,
  ready,
  month,
  income,
  expense,
  inGoals,
  onAction,
}: {
  s: State;
  ready: boolean;
  month: string;
  income: number;
  expense: number;
  inGoals: number;
  onAction: (type: TxType) => void;
}) {
  const cur = s.currency;

  const balance = capital(s);

  const accountsBalance =
    totalOnAccounts(s);

  const difference =
    roundMoney(income - expense);

  return (
    <Card
      variant="editorial"
      padding="none"
      className="min-w-0 space-y-5 py-5"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="ayra-editorial">
          01 / Общий капитал
        </p>

        <span className="text-caption text-ink-3">
          {cur}
        </span>
      </div>

      <div
        className="min-w-0"
        aria-busy={!ready}
      >
        {ready ? (
          <div className="min-w-0 overflow-x-auto no-scrollbar">
            <Money
              value={balance}
              currency={cur}
              size="xl"
              variant="editorial"
              adaptive
            />
          </div>
        ) : (
          <div
            className="skeleton h-12 w-3/4 rounded-field"
            role="status"
            aria-label="Загрузка капитала"
          />
        )}
      </div>

      <div className="grid min-w-0 grid-cols-2 gap-3">
        <FinancialMetric
          label="На счетах"
          value={accountsBalance}
          currency={cur}
          ready={ready}
        />

        <FinancialMetric
          label="В копилках"
          value={inGoals}
          currency={cur}
          ready={ready}
        />
      </div>

      <div
        className="ayra-divider"
        aria-hidden="true"
      />

      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <p className="ayra-editorial">
            Финансы за месяц
          </p>

          <span
            className="text-caption text-ink-3"
            suppressHydrationWarning
          >
            {monthFull(month)}
          </span>
        </div>

        <div className="grid min-w-0 grid-cols-2 gap-3">
          <FinancialMetric
            label={`Доходы, ${monthShort(month)}`}
            value={income}
            currency={cur}
            ready={ready}
            sign
          />

          <FinancialMetric
            label="Расходы"
            value={-expense}
            currency={cur}
            ready={ready}
          />
        </div>

        <div
          className={[
            "flex min-w-0 flex-wrap",
            "items-center justify-between",
            "gap-2 border-t border-line pt-3",
          ].join(" ")}
        >
          <p className="text-sub text-ink-3">
            Разница
          </p>

          {ready ? (
            <div className="min-w-0 max-w-full overflow-x-auto no-scrollbar">
              <Money
                value={difference}
                currency={cur}
                size="m"
                variant="editorial"
                adaptive
                sign
              />
            </div>
          ) : (
            <div
              className="skeleton h-6 w-24 rounded-field"
              aria-hidden="true"
            />
          )}
        </div>
      </div>

      {/* NEW — QUICK ACTION GRID */}

      <QuickActionGrid
        onAction={onAction}
        disabled={!ready}
        saver={!!s.saver}
      />
    </Card>
  );
}

/* ==========================================================
   17 — FINANCIAL METRIC
   ========================================================== */

function FinancialMetric({
  label,
  value,
  currency,
  ready,
  sign = false,
}: {
  label: string;
  value: number;
  currency: string;
  ready: boolean;
  sign?: boolean;
}) {
  return (
    <div className="min-w-0 space-y-1">
      <p className="text-caption text-ink-3">
        {label}
      </p>

      {ready ? (
        <div className="min-w-0 overflow-x-auto no-scrollbar">
          <Money
            value={value}
            currency={currency}
            size="m"
            variant="editorial"
            adaptive
            sign={sign}
          />
        </div>
      ) : (
        <div
          className="skeleton h-6 w-3/4 rounded-field"
          aria-hidden="true"
        />
      )}
    </div>
  );
}

/* ==========================================================
   18 — UPCOMING ITEMS
   ========================================================== */

function comingUp(
  s: State,
  today: string
): PlannedItem[] {
  const limit = addDays(today, 14);

  const items: PlannedItem[] =
    upcoming(s, 14).map(
      ({ r, date, overdue }) => ({
        key: `r:${r.id}:${date}`,
        date,
        name: r.name,
        category: r.category,
        type: r.type,
        amount: r.amount,
        overdue,
        recurring: r,
      })
    );

  for (
    const t of futureTransactions(
      s,
      today
    )
  ) {
    if (
      t.date > limit ||
      t.type === "transfer"
    ) {
      continue;
    }

    items.push({
      key: `t:${t.id}`,
      date: t.date,
      name: t.note || t.category,
      category: t.category,
      type: t.type,
      amount: t.amount,
      overdue: false,
      tx: t,
    });
  }

  return items.sort((a, b) =>
    a.date.localeCompare(b.date)
  );
}

/* ==========================================================
   19 — QUICK ACTION GRID

   Architectural action tiles.
   Existing transaction handlers preserved.
   ========================================================== */

const QUICK_ACTIONS = [
  {
    type: "expense",
    number: "01",
    label: "Расход",
    icon: ArrowUpRight,
    primary: true,
  },
  {
    type: "income",
    number: "02",
    label: "Доход",
    icon: ArrowDownLeft,
    primary: false,
  },
  {
    type: "transfer",
    number: "03",
    label: "Перевод",
    icon: ArrowLeftRight,
    primary: false,
  },
] as const;

function QuickActionGrid({
  onAction,
  disabled = false,
  saver = false,
}: {
  onAction: (type: TxType) => void;
  disabled?: boolean;
  saver?: boolean;
}) {
  return (
    <div className="min-w-0 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="ayra-editorial">
          Быстрые действия
        </p>

        <span
          aria-hidden="true"
          className="num text-caption text-ink-3"
        >
          01 — 03
        </span>
      </div>

      <div
        role="group"
        aria-label="Добавить финансовую операцию"
        className="grid min-w-0 grid-cols-3 gap-2"
      >
        {QUICK_ACTIONS.map((action) => {
          const Icon = action.icon;

          return (
            <button
              key={action.type}
              type="button"
              disabled={disabled}
              aria-label={action.label}
              aria-haspopup="dialog"
              data-action={action.type}
              onClick={() =>
                onAction(action.type)
              }
              className={cn(
                "relative flex min-h-[104px]",
                "w-full min-w-0 flex-col",
                "items-start justify-between",
                "gap-2 rounded-tile border",
                "px-2.5 py-3",
                "min-[380px]:px-3.5",
                "text-left",
                "disabled:cursor-not-allowed",
                "disabled:opacity-40",
                "focus-visible:ring-2",
                "focus-visible:ring-ring",
                "focus-visible:ring-offset-2",
                "focus-visible:ring-offset-bg",
                !saver &&
                  "transition-[transform,background-color,opacity] duration-[var(--dur-press)] ease-[var(--ease-standard)] active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100",
                action.primary
                  ? "border-ink bg-ink text-bg active:bg-ink-2"
                  : "border-line bg-card text-ink active:bg-surface-2"
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "num text-[11px] leading-none",
                  action.primary
                    ? "text-[#555555]"
                    : "text-ink-3"
                )}
              >
                {action.number}
              </span>

              <Icon
                aria-hidden="true"
                strokeWidth={1.6}
                className="size-6 shrink-0"
              />

              <span className="max-w-full break-words text-[13px] font-semibold leading-tight">
                {action.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ==========================================================
   20 — SIRI SETTINGS
   ========================================================== */

function SiriSetting() {
  const [copied, setCopied] =
    useState(false);

  const link =
    typeof window === "undefined"
      ? ""
      : `${window.location.origin}${window.location.pathname.replace(/[^/]*$/, "")}?add=`;

  return (
    <div>
      <CardTitle>
        Записывать голосом через Siri
      </CardTitle>

      <CardDescription className="mt-1">
        Скажете «Привет, Siri, ayra» →
        назовёте трату («такси 430») →
        ayra откроется с готовой записью,
        останется проверить и нажать
        «Записать». Настраивается один
        раз в приложении «Команды».
      </CardDescription>

      <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sub">
        <li>
          Скопируйте ссылку кнопкой ниже.
        </li>

        <li>
          Откройте <b>Команды</b> →{" "}
          <b>+</b> →{" "}
          <b>Добавить действие</b> →
          найдите{" "}
          <b>«Диктовать текст»</b>,
          язык — русский.
        </li>

        <li>
          Добавьте действие{" "}
          <b>«Кодировать URL»</b>{" "}
          (в поиске — «кодир» или
          «URL Encode»): оно подготовит
          русские буквы для ссылки.
        </li>

        <li>
          Добавьте действие{" "}
          <b>«URL»</b>, вставьте ссылку
          и сразу после неё вставьте
          переменную{" "}
          <b>«Текст в кодировке URL»</b>.
        </li>

        <li>
          Добавьте действие{" "}
          <b>«Открыть URL-адреса»</b>.
        </li>

        <li>
          Назовите команду, например{" "}
          <b>«ayra»</b> и нажмите
          «Готово».
        </li>
      </ol>

      <div className="mt-3 flex gap-2">
        <code className="min-w-0 flex-1 truncate rounded-field bg-surface px-3 py-2.5 text-caption">
          {link}
        </code>

        <Button
          variant="secondary"
          className="shrink-0"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(
                link
              );

              setCopied(true);

              setTimeout(
                () => setCopied(false),
                2000
              );
            } catch {
              prompt(
                "Скопируйте ссылку:",
                link
              );
            }
          }}
        >
          {copied ? <Check /> : <Copy />}

          {copied
            ? "Готово"
            : "Копировать"}
        </Button>
      </div>

      <p className="mt-2 text-caption text-muted-foreground">
        Важно: команда открывает ayra
        в Safari. Если вы добавили ayra
        на экран «Домой», у иконки и
        у Safari на iPhone разная
        память — операции из Siri
        попадут туда, где открыт Safari.
        Чтобы всё было в одном месте,
        пользуйтесь ayra через Safari
        или переносите данные кнопками
        «Скачать / Загрузить» ниже.
      </p>
    </div>
  );
}

/* 21 — CURRENCY SETTINGS */

function CurrencySetting({
  value,
}: {
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <CardTitle>
          Валюта
        </CardTitle>

        <CardDescription className="mt-1">
          Знак в суммах.
          Пересчёта по курсу нет.
        </CardDescription>
      </div>

      <Select
        value={value}
        onChange={(e) =>
          update((st) => ({
            ...st,
            currency: e.target.value,
          }))
        }
        className="w-24 shrink-0 text-center"
        aria-label="Валюта"
      >
        {(
          CURRENCIES.includes(value)
            ? CURRENCIES
            : [value, ...CURRENCIES]
        ).map((c) => (
          <option key={c}>
            {c}
          </option>
        ))}
      </Select>
    </div>
  );
}

/* ==========================================================
   22 — DATA SETTINGS
   ========================================================== */

function DataSettings() {
  const fileInput =
    useRef<HTMLInputElement>(null);

  const [canUndo, setCanUndo] =
    useState(hasImportBackup);

  return (
    <div>
      <CardTitle>
        Резервная копия
      </CardTitle>

      <CardDescription className="mb-3 mt-1">
        Всё хранится только на этом
        устройстве. Иногда скачивайте
        копию — она пригодится при
        смене телефона. Файлы из
        папок в копию не входят.
      </CardDescription>

      <div className="grid grid-cols-2 gap-2">
        <Button
          variant="secondary"
          onClick={() => {
            const blob = new Blob(
              [exportData()],
              {
                type: "application/json",
              }
            );

            const a =
              document.createElement("a");

            a.href =
              URL.createObjectURL(blob);

            a.download =
              `ayra-${todayKey()}.json`;

            a.click();

            setTimeout(
              () =>
                URL.revokeObjectURL(
                  a.href
                ),
              1000
            );
          }}
        >
          <Download />
          Скачать
        </Button>

        <Button
          variant="secondary"
          onClick={() =>
            fileInput.current?.click()
          }
        >
          <Upload />
          Загрузить
        </Button>

        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={async (e) => {
            const f =
              e.target.files?.[0];

            e.target.value = "";

            if (!f) return;

            if (
              !confirm(
                "Заменить текущие данные данными из файла? Текущие можно будет вернуть."
              )
            ) {
              return;
            }

            try {
              const r = importData(
                await f.text()
              );

              setCanUndo(true);

              alert(
                `Готово! Загружено операций: ${r.transactions}.` +
                  (r.dropped
                    ? ` Повреждённых записей пропущено: ${r.dropped}.`
                    : "")
              );
            } catch {
              alert(
                "Не получилось прочитать файл. Нужен файл, скачанный из ayra."
              );
            }
          }}
        />
      </div>

      {canUndo ? (
        <Button
          variant="ghost"
          className="mt-2 w-full text-ink-3"
          onClick={() => {
            if (
              !confirm(
                "Вернуть данные, которые были до последней загрузки копии?"
              )
            ) {
              return;
            }

            undoImport();

            setCanUndo(false);
          }}
        >
          Вернуть данные до загрузки
        </Button>
      ) : null}
    </div>
  );
}

/* ==========================================================
   AYRA LIFE 3.0
   END OF DASHBOARD / STAGE 4.3.2
   ========================================================== */
