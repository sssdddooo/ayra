
"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/* ==========================================================
   AYRA LIFE 3.0
   ARCHITECTURAL INTELLIGENCE
   Component System / Segmented
   ========================================================== */

/* 01 — TYPES */

type SegmentedVariant =
  | "box"
  | "pills"
  | "editorial"
  | "outline"
  | "solid";

type SegmentedSize =
  | "sm"
  | "default"
  | "lg";

type SegmentedOption<T extends string> = {
  value: T;
  label: string;
  disabled?: boolean;
};

type SegmentedProps<T extends string> = {
  value: T;
  onChange: (value: T) => void;
  options: SegmentedOption<T>[];
  className?: string;

  /* Existing variants preserved */
  variant?: SegmentedVariant;

  /* AYRA 3.0 */
  size?: SegmentedSize;
  disabled?: boolean;
  fullWidth?: boolean;
  label?: string;
  animated?: boolean;
};

/* 02 — SIZE SYSTEM */

const trackSizes = {
  sm: "h-10",
  default: "h-11",
  lg: "h-14",
} as const;

const itemSizes = {
  sm: "h-9 text-caption",
  default: "h-10 text-sub",
  lg: "h-12 text-body",
} as const;

const pillSizes = {
  sm: "h-8 px-3 text-caption",
  default: "h-9 px-4 text-sub",
  lg: "h-12 px-5 text-body",
} as const;

/* 03 — COMPONENT FOUNDATION */

const itemBase = [
  "relative z-10",
  "inline-flex min-w-0",
  "select-none items-center justify-center",
  "font-semibold",
  "outline-none",
  "disabled:cursor-not-allowed",
  "disabled:opacity-40",
  "focus-visible:ring-2",
  "focus-visible:ring-inset",
  "focus-visible:ring-ring",
].join(" ");

/* ==========================================================
   04 — SEGMENTED CONTROL
   ========================================================== */

function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  variant = "box",
  size = "default",
  disabled = false,
  fullWidth = false,
  label = "Выбор режима",
  animated = true,
}: SegmentedProps<T>) {
  const buttonRefs = React.useRef<
    Array<HTMLButtonElement | null>
  >([]);

  const activeIndex = options.findIndex(
    (option) => option.value === value
  );

  const firstEnabledIndex = options.findIndex(
    (option) => !option.disabled
  );

  const focusIndex =
    activeIndex >= 0 &&
    !options[activeIndex]?.disabled
      ? activeIndex
      : firstEnabledIndex;

  const hasTrack =
    variant === "box" ||
    variant === "solid";

  const itemMotion = animated
    ? [
        "transition-colors",
        "duration-[var(--dur-fast)]",
        "motion-reduce:transition-none",
      ].join(" ")
    : "";

  const trackMotion = animated
    ? [
        "transition-transform",
        "duration-[var(--dur-sheet)]",
        "ease-[var(--ease-standard)]",
        "motion-reduce:transition-none",
      ].join(" ")
    : "";

  /* ========================================================
     05 — KEYBOARD NAVIGATION

     Arrow keys, Home and End.
     Disabled options are skipped.
     ======================================================== */

  function handleKeyDown(
    event: React.KeyboardEvent<HTMLDivElement>
  ) {
    if (disabled || options.length === 0) {
      return;
    }

    const enabled = options
      .map((option, index) => ({
        option,
        index,
      }))
      .filter(({ option }) => !option.disabled)
      .map(({ index }) => index);

    if (enabled.length === 0) {
      return;
    }

    const currentIndex =
      buttonRefs.current.findIndex(
        (button) => button === event.target
      );

    if (currentIndex < 0) {
      return;
    }

    const currentPosition =
      enabled.indexOf(currentIndex);

    let nextIndex: number | undefined;

    switch (event.key) {
      case "ArrowRight":
        nextIndex =
          enabled[
            (currentPosition + 1) %
              enabled.length
          ];
        break;

      case "ArrowLeft":
        nextIndex =
          enabled[
            (
              currentPosition -
              1 +
              enabled.length
            ) % enabled.length
          ];
        break;

      case "Home":
        nextIndex = enabled[0];
        break;

      case "End":
        nextIndex =
          enabled[enabled.length - 1];
        break;

      default:
        return;
    }

    if (nextIndex === undefined) {
      return;
    }

    event.preventDefault();

    buttonRefs.current[nextIndex]?.focus();

    const nextOption = options[nextIndex];

    if (
      nextOption &&
      !nextOption.disabled &&
      nextOption.value !== value
    ) {
      onChange(nextOption.value);
    }
  }

  /* Avoid invalid grid layout with empty options. */

  if (options.length === 0) {
    return null;
  }

  /* ========================================================
     06 — BOX / SOLID

     Existing moving indicator preserved.
     ======================================================== */

  if (hasTrack) {
    return (
      <div
        role="tablist"
        aria-label={label}
        aria-orientation="horizontal"
        aria-disabled={disabled || undefined}
        data-slot="segmented"
        data-variant={variant}
        data-size={size}
        className={cn(
          "relative grid min-w-0",
          "rounded-[14px] bg-bg-2 p-1",
          trackSizes[size],
          fullWidth && "w-full",
          disabled && "opacity-60",
          className
        )}
        style={{
          gridTemplateColumns:
            `repeat(${options.length}, minmax(0, 1fr))`,
        }}
        onKeyDown={handleKeyDown}
      >
        {activeIndex >= 0 && (
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none",
              "absolute inset-y-1 left-1",
              "rounded-[10px]",
              variant === "solid"
                ? "bg-ink"
                : [
                    "bg-surface-2",
                    "shadow-[0_1px_2px_rgba(0,0,0,.4)]",
                  ].join(" "),
              trackMotion
            )}
            style={{
              width:
                `calc((100% - 8px) / ${options.length})`,
              transform:
                `translateX(${activeIndex * 100}%)`,
            }}
          />
        )}

        {options.map((option, index) => {
          const selected =
            option.value === value;

          const unavailable =
            disabled || option.disabled;

          return (
            <button
              key={option.value}
              ref={(element) => {
                buttonRefs.current[index] =
                  element;
              }}
              role="tab"
              type="button"
              aria-selected={selected}
              disabled={unavailable}
              tabIndex={
                !unavailable &&
                index === focusIndex
                  ? 0
                  : -1
              }
              data-state={
                selected
                  ? "active"
                  : "inactive"
              }
              onClick={() => {
                if (!unavailable) {
                  onChange(option.value);
                }
              }}
              className={cn(
                itemBase,
                "rounded-[10px] px-1",
                size === "lg"
                  ? "text-body"
                  : size === "sm"
                    ? "text-caption"
                    : "text-sub",
                itemMotion,
                selected
                  ? variant === "solid"
                    ? "text-bg"
                    : "text-ink"
                  : "text-ink-3"
              )}
            >
              <span className="min-w-0 truncate">
                {option.label}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  /* ========================================================
     07 — PILLS / EDITORIAL / OUTLINE

     Horizontal scrolling and swipe protection.
     ======================================================== */

  return (
    <div
      role="tablist"
      aria-label={label}
      aria-orientation="horizontal"
      aria-disabled={disabled || undefined}
      data-slot="segmented"
      data-variant={variant}
      data-size={size}
      data-no-swipe
      onKeyDown={handleKeyDown}
      className={cn(
        "no-scrollbar -mx-1",
        "flex min-w-0 gap-1.5",
        "overflow-x-auto px-1",
        fullWidth && "w-full",
        variant === "editorial" &&
          "gap-3",
        disabled && "opacity-60",
        className
      )}
    >
      {options.map((option, index) => {
        const selected =
          option.value === value;

        const unavailable =
          disabled || option.disabled;

        const variantClass =
          variant === "pills"
            ? cn(
                "rounded-full",
                pillSizes[size],
                selected
                  ? "bg-ink text-bg"
                  : [
                      "bg-surface",
                      "text-ink-3",
                      "active:bg-surface-2",
                    ].join(" ")
              )
            : variant === "editorial"
              ? cn(
                  itemSizes[size],
                  "rounded-none px-3",
                  "border-b-2 bg-transparent",
                  selected
                    ? "border-ink text-ink"
                    : "border-line text-ink-3"
                )
              : cn(
                  itemSizes[size],
                  "rounded-[12px]",
                  "border px-4",
                  selected
                    ? "border-ink text-ink"
                    : [
                        "border-line",
                        "text-ink-3",
                        "active:bg-surface",
                      ].join(" ")
                );

        return (
          <button
            key={option.value}
            ref={(element) => {
              buttonRefs.current[index] =
                element;
            }}
            role="tab"
            type="button"
            aria-selected={selected}
            disabled={unavailable}
            tabIndex={
              !unavailable &&
              index === focusIndex
                ? 0
                : -1
            }
            data-state={
              selected
                ? "active"
                : "inactive"
            }
            onClick={() => {
              if (!unavailable) {
                onChange(option.value);
              }
            }}
            className={cn(
              itemBase,
              "shrink-0 whitespace-nowrap",
              fullWidth && "flex-1",
              itemMotion,
              variantClass
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/* ==========================================================
   08 — EXPORTS
   Existing Segmented export preserved.
   ========================================================== */

export {
  Segmented,
};

export type {
  SegmentedProps,
  SegmentedOption,
  SegmentedVariant,
  SegmentedSize,
};
