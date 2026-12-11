"use client";
import { usePrivacy } from "@/components/privacy";

import { cn } from "@/lib/utils";
import {
  moneyParts,
  type CentsMode,
} from "@/lib/money";

/* ==========================================================
   AYRA LIFE 3.0
   ARCHITECTURAL INTELLIGENCE
   Component System / Money
   ========================================================== */

/* 01 — FINANCIAL TYPOGRAPHY */

const moneySizes = {
  xl: "text-money-xl",
  l: "text-money-l",
  m: "text-money-m",
  body: "text-body",
  sub: "text-sub",
} as const;

const moneyWeights = {
  xl: "font-bold",
  l: "font-bold",
  m: "font-bold",
  body: "font-semibold",
  sub: "font-semibold",
} as const;

/* 02 — VISUAL VARIANTS */

const moneyVariants = {
  default: {
    main: "",
    secondary: "text-ink-3",
  },

  editorial: {
    main: "font-medium",
    secondary: "text-ink-3",
  },

  muted: {
    main: "text-ink-3",
    secondary: "text-ink-3",
  },

  inverse: {
    main: "text-bg",
    secondary: "text-[#555555]",
  },
} as const;

/* 03 — RESPONSIVE TYPOGRAPHY */

const adaptiveSizes = {
  xl: "text-[clamp(28px,10vw,48px)]",
  l: "text-[clamp(24px,7vw,32px)]",
  m: "text-[clamp(18px,5vw,21px)]",
  body: "text-body",
  sub: "text-sub",
} as const;

/* ==========================================================
   04 — COMPONENT TYPES
   ========================================================== */

type MoneySize = keyof typeof moneySizes;

type MoneyVariant = keyof typeof moneyVariants;

type MoneyProps = {
  value: number;

  currency?: string;

  size?: MoneySize;

  sign?: boolean;

  cents?: CentsMode;

  className?: string;

  variant?: MoneyVariant;

  hidden?: boolean;

  showCurrency?: boolean;

  adaptive?: boolean;
};

/* ==========================================================
   05 — MONEY COMPONENT

   Financial formatting is provided exclusively
   by the existing lib/money.ts module.

   No financial arithmetic is performed here.
   ========================================================== */

function Money({
  value,
  currency = "₽",
  size = "body",
  sign = false,
  cents = "auto",
  className,
  variant = "default",
  hidden = false,
  showCurrency = true,
  adaptive = false,
}: MoneyProps) {
  const privacy = usePrivacy();
  const parts = moneyParts(value, cents);

  const visual = moneyVariants[variant];

  /* Existing sign behavior preserved */

  const prefix =
    parts.sign ||
    (sign && !parts.zero ? "+" : "");

  /* Secondary typography */

  const small =
    size === "xl" || size === "l"
      ? "text-[0.5em] font-semibold"
      : size === "m"
        ? "text-[0.66em] font-semibold"
        : "";

  /* Accessible formatted value */

  const formattedValue =
    `${prefix}${parts.int}` +
    (parts.frac ? `,${parts.frac}` : "") +
    (showCurrency && currency
      ? ` ${currency}`
      : "");

  /*
   * Keep custom typography separate from
   * color utilities to preserve compatibility
   * with the existing Tailwind Merge setup.
   */

  const typography = adaptive
    ? adaptiveSizes[size]
    : moneySizes[size];

  const weight =
    variant === "editorial"
      ? "font-medium"
      : moneyWeights[size];

  const mainClass = cn(
    "num inline-flex items-baseline",
    "whitespace-nowrap",
    "min-w-0 max-w-full",
    weight,
    visual.main,
    className
  );

  /* ========================================================
     06 — PRIVACY MODE

     The actual amount is not rendered into the DOM
     while hidden.
     ======================================================== */

  if (hidden || privacy) {
    return (
      <span
        data-slot="money"
        data-size={size}
        data-variant={variant}
        data-hidden="true"
        className={`${typography} ${mainClass}`}
        aria-label="Сумма скрыта"
      >
        <span aria-hidden="true">
          ••••••
        </span>

        {showCurrency && currency && (
          <span
            aria-hidden="true"
            className={cn(
              small || "font-medium",
              "ml-[0.18em]",
              visual.secondary
            )}
          >
            {currency}
          </span>
        )}
      </span>
    );
  }

  /* ========================================================
     07 — FINANCIAL DISPLAY
     ======================================================== */

  return (
    <span
      data-slot="money"
      data-size={size}
      data-variant={variant}
      className={`${typography} ${mainClass}`}
      aria-label={formattedValue}
    >
      <span
        aria-hidden="true"
        className="inline-flex items-baseline"
      >
        {/* Sign and integer amount */}

        <span>
          {prefix}
          {parts.int}
        </span>

        {/* Fractional amount */}

        {parts.frac ? (
          <span
            className={cn(
              small,
              visual.secondary
            )}
          >
            ,{parts.frac}
          </span>
        ) : null}

        {/* Currency */}

        {showCurrency && currency ? (
          <span
            className={cn(
              small || "font-medium",
              "ml-[0.18em]",
              visual.secondary
            )}
          >
            {currency}
          </span>
        ) : null}
      </span>
    </span>
  );
}

/* ==========================================================
   08 — EXPORTS

   Existing Money export preserved.
   ========================================================== */

export {
  Money,
};

export type {
  MoneyProps,
  MoneySize,
  MoneyVariant,
};
