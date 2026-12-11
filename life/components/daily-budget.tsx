"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { Card, CardTitle } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Money } from "@/components/ui/money";
import { Progress } from "@/components/ui/progress";
import type { State } from "@/lib/store";
import { dailyBudget, plural } from "@/lib/finance";
import { fmtMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * «Сегодня»: сколько можно потратить сегодня, сколько уже потрачено, сколько дней осталось,
 * что ещё предстоит оплатить и чем закончится месяц. Всё считается в lib/finance.ts → dailyBudget.
 */
export function DailyBudget({ s, onIncome }: { s: State; onIncome: () => void }) {
  const [how, setHow] = useState(false);
  const b = dailyBudget(s);
  const cur = s.currency;

  if (!b.hasBase) {
    return (
      <Card>
        <CardTitle>Дневной бюджет</CardTitle>
        <p className="mt-2 text-sub text-ink-3">
          Запишите доход этого месяца или добавьте регулярную зарплату в «Планах» — и AYRA посчитает, сколько можно
          тратить каждый день, чтобы дотянуть до конца месяца.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={onIncome}>
            Записать доход
          </Button>
          <Link href="/plans/" className={buttonVariants({ variant: "secondary" })}>
            Открыть планы
          </Link>
        </div>
      </Card>
    );
  }

  const over = b.leftToday < 0;
  const usedPct = b.limit > 0 ? (b.spentToday / b.limit) * 100 : b.spentToday > 0 ? 100 : 0;

  return (
    <Card>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sub text-ink-3">{over ? "Сегодня сверх лимита" : "Сегодня можно потратить"}</p>
        <p className="text-caption text-ink-3">
          ещё {b.daysLeft} {plural(b.daysLeft, "день", "дня", "дней")}
        </p>
      </div>
      <Money value={over ? -b.leftToday : b.leftToday} currency={cur} size="xl" cents="never" className="mt-1" />
      <Progress value={usedPct} over={over} className="mt-3" />

      <div className="mt-4 grid grid-cols-3 gap-2">
        <Cell label="Лимит в день" value={fmtMoney(b.limit, cur, "never")} />
        <Cell label="Потрачено" value={fmtMoney(b.spentToday, cur)} />
        <Cell label="Свободно" value={fmtMoney(Math.max(0, b.free), cur, "never")} />
      </div>

      {b.free <= 0 ? (
        <p className="mt-3 rounded-tile bg-surface-2 px-3 py-2.5 text-sub">
          Свободных денег до конца месяца нет: расходы и платежи больше доходов на{" "}
          <b className="num">{fmtMoney(-b.free, cur)}</b>.
        </p>
      ) : null}

      <ul className="mt-4 space-y-2 border-t border-line pt-4 text-sub">
        <Line
          label={`Ожидается платежей${countOf(b.planned, "expense")}`}
          value={b.plannedExpense ? `−${fmtMoney(b.plannedExpense, cur)}` : "нет"}
        />
        <Line
          label={`Ожидается поступлений${countOf(b.planned, "income")}`}
          value={b.plannedIncome ? `+${fmtMoney(b.plannedIncome, cur)}` : "нет"}
        />
        <Line
          label="Прогноз на конец месяца"
          strong
          value={b.forecast >= 0 ? `+${fmtMoney(b.forecast, cur, "never")}` : `не хватит ${fmtMoney(-b.forecast, cur, "never")}`}
        />
      </ul>

      <button
        type="button"
        onClick={() => setHow((v) => !v)}
        aria-expanded={how}
        className="-mx-1 mt-3 flex h-10 items-center gap-1 px-1 text-sub text-ink-3"
      >
        Как считается
        <ChevronDown className={cn("size-4 transition-transform", how && "rotate-180")} />
      </button>
      {how ? (
        <div className="space-y-1.5 text-caption text-ink-3">
          <p>
            <b className="text-ink-2">Свободно</b> — доходы этого месяца минус расходы до вчерашнего дня,
            плюс ожидаемые поступления, минус ожидаемые платежи до конца месяца.
          </p>
          <p>
            <b className="text-ink-2">Лимит в день</b> — свободные деньги, поделённые на оставшиеся дни (включая сегодня).
            Траты сегодня уменьшают остаток только на сегодня, а завтра лимит пересчитается.
          </p>
          <p>
            <b className="text-ink-2">Прогноз</b> — что останется, если тратить в обычном темпе:{" "}
            {b.pace ? `≈ ${fmtMoney(b.pace, cur, "never")} в день` : "темп пока неизвестен"}. Регулярные и
            запланированные платежи в темп не входят — они учтены отдельно. Крупные разовые траты (больше пяти обычных)
            тоже не растягиваются на оставшиеся дни.
          </p>
          <p>Переводы между счетами и в копилки не считаются ни доходом, ни расходом. Операции с будущей датой ждут своего дня.</p>
        </div>
      ) : null}
    </Card>
  );
}

const countOf = (list: { type: string }[], type: string) => {
  const n = list.filter((p) => p.type === type).length;
  return n ? ` (${n})` : "";
};

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-tile bg-surface px-3 py-2.5">
      <p className="truncate text-caption text-ink-3">{label}</p>
      <p className="num truncate text-body font-semibold">{value}</p>
    </div>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <li className="flex items-baseline justify-between gap-3">
      <span className={strong ? "font-semibold" : "text-ink-3"}>{label}</span>
      <span className={cn("num shrink-0 text-right", strong ? "font-bold" : "font-semibold")}>{value}</span>
    </li>
  );
}
