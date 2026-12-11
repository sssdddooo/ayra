import { cn } from "@/lib/utils";
import { moneyParts, type CentsMode } from "@/lib/money";

/**
 * Сумма в стиле AYRA: рубли крупно и плотно, копейки и знак валюты — мельче и тише.
 * size: xl — главный баланс; l — крупные показатели; m — плитки; body — списки.
 * sign: показать «+» у положительных (для доходов и разницы).
 */
export function Money({
  value,
  currency = "₽",
  size = "body",
  sign = false,
  cents = "auto",
  className,
}: {
  value: number;
  currency?: string;
  size?: "xl" | "l" | "m" | "body" | "sub";
  sign?: boolean;
  cents?: CentsMode;
  className?: string;
}) {
  const p = moneyParts(value, cents);
  const cls = {
    xl: "text-money-xl font-bold",
    l: "text-money-l font-bold",
    m: "text-money-m font-bold",
    body: "text-body font-semibold",
    sub: "text-sub font-semibold",
  }[size];
  const small = size === "xl" || size === "l" ? "text-[0.5em] font-semibold" : size === "m" ? "text-[0.66em] font-semibold" : "";
  return (
    <span className={cn("num inline-flex items-baseline whitespace-nowrap", cls, className)}>
      {p.sign || (sign && !p.zero ? "+" : "")}
      {p.int}
      {p.frac ? <span className={cn(small, "text-ink-3")}>,{p.frac}</span> : null}
      <span className={cn(small || "font-medium", "ml-[0.18em] text-ink-3")}>{currency}</span>
    </span>
  );
}
