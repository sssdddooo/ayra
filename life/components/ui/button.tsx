
import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

/* ==========================================================
   AYRA LIFE 3.0
   ARCHITECTURAL INTELLIGENCE
   Component System / Button
   ========================================================== */

/* 01 — BUTTON VARIANTS */

const buttonVariants = cva(
  [
    "relative inline-flex select-none",
    "items-center justify-center gap-2",
    "whitespace-nowrap rounded-btn",
    "text-body font-semibold outline-none",
    "transition-[transform,background-color,opacity,border-color]",
    "duration-[var(--dur-press)]",
    "ease-[var(--ease-standard)]",
    "active:scale-[0.98]",
    "disabled:pointer-events-none disabled:opacity-40",
    "focus-visible:ring-2 focus-visible:ring-ring",
    "focus-visible:ring-offset-2",
    "focus-visible:ring-offset-bg",
    "motion-reduce:transition-none",
    "motion-reduce:active:scale-100",
    "[&_svg]:size-[18px]",
    "[&_svg]:shrink-0",
  ].join(" "),
  {
    variants: {
      variant: {
        /* Main action */

        default:
          "bg-ink text-bg active:bg-ink-2",

        /* Secondary action */

        secondary:
          "bg-surface text-ink active:bg-surface-2",

        /* Outlined action */

        outline:
          "border border-line bg-transparent text-ink active:bg-surface",

        /* Minimal action */

        ghost:
          "bg-transparent text-ink active:bg-surface",

        /* Destructive action — monochrome */

        destructive:
          "border border-line bg-surface text-ink active:bg-surface-2",

        /* Architectural editorial action */

        editorial:
          "justify-between rounded-none border-b border-line bg-transparent text-ink active:opacity-70",
      },

      /* 02 — SIZE SYSTEM */

      size: {
        default:
          "h-12 px-5",

        sm:
          "h-10 rounded-[12px] px-3.5 text-sub [&_svg]:size-4",

        lg:
          "h-14 px-6 text-headline",

        icon:
          "size-11",

        "icon-lg":
          "size-14 [&_svg]:size-[22px]",
      },

      /* 03 — WIDTH SYSTEM */

      fullWidth: {
        true: "w-full",
        false: "",
      },
    },

    defaultVariants: {
      variant: "default",
      size: "default",
      fullWidth: false,
    },
  }
);

/* ==========================================================
   04 — COMPONENT TYPES
   ========================================================== */

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    loading?: boolean;
    loadingText?: string;
  };

/* ==========================================================
   05 — BUTTON COMPONENT
   ========================================================== */

function Button({
  className,
  variant,
  size,
  fullWidth,
  type = "button",
  loading = false,
  loadingText,
  disabled,
  children,
  "aria-busy": ariaBusy,
  ...props
}: ButtonProps) {
  const isDisabled = Boolean(disabled || loading);

  return (
    <button
      {...props}
      data-slot="button"
      data-variant={variant ?? "default"}
      data-size={size ?? "default"}
      data-loading={loading ? "true" : undefined}
      type={type}
      disabled={isDisabled}
      aria-busy={loading ? true : ariaBusy}
      className={cn(
        buttonVariants({
          variant,
          size,
          fullWidth,
        }),
        variant === "editorial" &&
          "rounded-none border-b border-line",
        loading && "cursor-wait disabled:opacity-70",
        className
      )}
    >
      {loading ? (
        <>
          <LoaderCircle
            aria-hidden="true"
            className="animate-spin motion-reduce:animate-none"
          />

          {loadingText !== undefined ? (
            <span>{loadingText}</span>
          ) : size === "icon" || size === "icon-lg" ? (
            <span className="sr-only">
              Загрузка
            </span>
          ) : (
            children
          )}
        </>
      ) : (
        children
      )}
    </button>
  );
}

/* ==========================================================
   06 — EXPORTS
   Existing exports preserved.
   ========================================================== */

export {
  Button,
  buttonVariants,
};

export type {
  ButtonProps,
};
