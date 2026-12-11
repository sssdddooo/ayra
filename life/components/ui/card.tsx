
import * as React from "react";
import { cn } from "@/lib/utils";

/* ==========================================================
   AYRA LIFE 3.0
   ARCHITECTURAL INTELLIGENCE
   Component System / Card
   ========================================================== */

const cardVariants = {
  default:
    "rounded-card border border-line-soft bg-card text-ink",

  outline:
    "rounded-card border border-line bg-bg-2 text-ink",

  editorial:
    "rounded-none border-0 border-t border-line bg-transparent text-ink",

  inverse:
    "rounded-card border border-transparent bg-ink text-bg",

  surface:
    "rounded-card border border-line-soft bg-surface text-ink",
} as const;

const cardPaddings = {
  none: "p-0",
  compact: "p-3",
  default: "p-5",
  spacious: "p-6",
} as const;

type CardVariant = keyof typeof cardVariants;
type CardPadding = keyof typeof cardPaddings;

type CardProps = React.ComponentProps<"div"> & {
  variant?: CardVariant;
  padding?: CardPadding;
};

/* 01 — CARD */

function Card({
  className,
  variant = "default",
  padding = "default",
  ...props
}: CardProps) {
  return (
    <div
      data-slot="card"
      data-variant={variant}
      className={cn(
        "group/ayra-card min-w-0",
        cardVariants[variant],
        cardPaddings[padding],
        className
      )}
      {...props}
    />
  );
}

/* 02 — CARD HEADER */

function CardHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "mb-4 flex min-w-0 items-start justify-between gap-3",
        className
      )}
      {...props}
    />
  );
}

/* 03 — CARD TITLE */

function CardTitle({
  className,
  ...props
}: React.ComponentProps<"h3">) {
  return (
    <h3
      data-slot="card-title"
      className={cn(
        "min-w-0 break-words text-headline font-semibold",
        className
      )}
      {...props}
    />
  );
}

/* 04 — CARD DESCRIPTION */

function CardDescription({
  className,
  ...props
}: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="card-description"
      className={cn(
        "mt-0.5 min-w-0 break-words text-sub text-ink-3",
        "group-data-[variant=inverse]/ayra-card:text-[#555555]",
        className
      )}
      {...props}
    />
  );
}

/* 05 — EDITORIAL LABEL */

function CardEyebrow({
  className,
  ...props
}: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="card-eyebrow"
      className={cn(
        "text-editorial font-semibold uppercase text-ink-3",
        "group-data-[variant=inverse]/ayra-card:text-[#555555]",
        className
      )}
      {...props}
    />
  );
}

/* 06 — CARD CONTENT */

function CardContent({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-content"
      className={cn(
        "min-w-0",
        className
      )}
      {...props}
    />
  );
}

/* 07 — CARD FOOTER */

function CardFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        "mt-4 flex min-w-0 flex-wrap items-center gap-3",
        "border-t border-line pt-4",
        "group-data-[variant=inverse]/ayra-card:border-black/15",
        className
      )}
      {...props}
    />
  );
}

/* 08 — CARD DIVIDER */

function CardDivider({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-divider"
      aria-hidden="true"
      className={cn(
        "my-4 h-px w-full shrink-0 bg-line",
        "group-data-[variant=inverse]/ayra-card:bg-black/15",
        className
      )}
      {...props}
    />
  );
}

/* ==========================================================
   EXPORTS
   Existing exports preserved.
   ========================================================== */

export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardEyebrow,
  CardContent,
  CardFooter,
  CardDivider,
};

export type {
  CardProps,
  CardVariant,
  CardPadding,
};
