
import * as React from "react";
import { cn } from "@/lib/utils";

/* ==========================================================
   AYRA LIFE 3.0
   ARCHITECTURAL INTELLIGENCE
   Component System / Input
   ========================================================== */

/* 01 — FIELD FOUNDATION */

const fieldBase = [
  "w-full min-w-0",
  "rounded-field border",
  "px-4 text-[16px] text-ink",
  "outline-none",
  "transition-colors",
  "duration-[var(--dur-fast)]",
  "placeholder:text-ink-3",
  "disabled:cursor-not-allowed",
  "disabled:opacity-40",
  "read-only:cursor-default",
  "motion-reduce:transition-none",
  "aria-invalid:border-ink",
  "aria-invalid:focus-visible:border-ink",
].join(" ");

/* 02 — FIELD VARIANTS */

const fieldVariants = {
  default: [
    "border-transparent",
    "bg-surface",
    "focus-visible:border-line",
    "focus-visible:bg-surface-2",
  ].join(" "),

  outline: [
    "border-line",
    "bg-transparent",
    "focus-visible:border-ink-3",
    "focus-visible:bg-bg-2",
  ].join(" "),

  editorial: [
    "rounded-none",
    "border-0 border-b border-line",
    "bg-transparent px-0",
    "focus-visible:border-ink",
  ].join(" "),

  financial: [
    "border-transparent",
    "bg-card",
    "text-money-l font-medium",
    "num",
    "focus-visible:border-line",
    "focus-visible:bg-surface",
  ].join(" "),
} as const;

/* 03 — FIELD SIZES */

const fieldSizes = {
  default: "h-12",
  compact: "h-11",
  large: "h-14",
} as const;

type FieldVariant = keyof typeof fieldVariants;
type FieldSize = keyof typeof fieldSizes;

/* ==========================================================
   04 — INPUT
   ========================================================== */

type InputProps = React.ComponentProps<"input"> & {
  variant?: FieldVariant;
  fieldSize?: FieldSize;
  invalid?: boolean;
};

function Input({
  className,
  variant = "default",
  fieldSize = "default",
  invalid = false,
  "aria-invalid": ariaInvalid,
  ...props
}: InputProps) {
  return (
    <input
      data-slot="input"
      data-variant={variant}
      data-field-size={fieldSize}
      aria-invalid={invalid ? true : ariaInvalid}
      className={cn(
        fieldBase,
        fieldVariants[variant],
        fieldSizes[fieldSize],
        variant === "financial" &&
          "h-16 py-3",
        className
      )}
      {...props}
    />
  );
}

/* ==========================================================
   05 — SELECT
   Native iOS selector preserved.
   ========================================================== */

type SelectProps = React.ComponentProps<"select"> & {
  variant?: Exclude<FieldVariant, "financial">;
  fieldSize?: FieldSize;
  invalid?: boolean;
};

function Select({
  className,
  variant = "default",
  fieldSize = "default",
  invalid = false,
  "aria-invalid": ariaInvalid,
  ...props
}: SelectProps) {
  return (
    <select
      data-slot="select"
      data-variant={variant}
      data-field-size={fieldSize}
      aria-invalid={invalid ? true : ariaInvalid}
      className={cn(
        fieldBase,
        fieldVariants[variant],
        fieldSizes[fieldSize],
        "select-chevron appearance-none pr-9",
        className
      )}
      {...props}
    />
  );
}

/* ==========================================================
   06 — TEXTAREA
   ========================================================== */

type TextareaProps =
  React.ComponentProps<"textarea"> & {
    variant?: Exclude<FieldVariant, "financial">;
    invalid?: boolean;
  };

function Textarea({
  className,
  variant = "default",
  invalid = false,
  rows = 3,
  "aria-invalid": ariaInvalid,
  ...props
}: TextareaProps) {
  return (
    <textarea
      data-slot="textarea"
      data-variant={variant}
      rows={rows}
      aria-invalid={invalid ? true : ariaInvalid}
      className={cn(
        fieldBase,
        fieldVariants[variant],
        "min-h-24 resize-y py-3",
        "leading-relaxed",
        className
      )}
      {...props}
    />
  );
}

/* ==========================================================
   07 — FIELD LABEL / DESCRIPTION / ERROR
   Existing Field API preserved.
   ========================================================== */

type FieldProps = {
  label: string;
  children: React.ReactNode;
  className?: string;
  description?: string;
  error?: string;
  required?: boolean;
  optional?: boolean;
  editorial?: boolean;
};

type FieldControlProps = {
  id?: string;
  "aria-invalid"?: React.AriaAttributes["aria-invalid"];
  "aria-describedby"?: string;
};

function Field({
  label,
  children,
  className,
  description,
  error,
  required = false,
  optional = false,
  editorial = false,
}: FieldProps) {
  const generatedId = React.useId();

  const descriptionId =
    `${generatedId}-description`;

  const errorId =
    `${generatedId}-error`;

  let control = children;

  /*
   * Associate supporting text with a single field
   * without changing its value or event handlers.
   */

  if (
    React.isValidElement<FieldControlProps>(children) &&
    children.type !== React.Fragment
  ) {
    const describedBy = [
      children.props["aria-describedby"],
      description ? descriptionId : undefined,
      error ? errorId : undefined,
    ]
      .filter(Boolean)
      .join(" ");

    control = React.cloneElement(children, {
      id: children.props.id ?? generatedId,
      "aria-invalid": error
        ? true
        : children.props["aria-invalid"],
      "aria-describedby":
        describedBy || undefined,
    });
  }

  return (
    <label
      data-slot="field"
      data-invalid={error ? "true" : undefined}
      className={cn(
        "block min-w-0 space-y-1.5",
        className
      )}
    >
      <span
        data-slot="field-label"
        className={cn(
          "block px-1 text-caption",
          "font-medium text-ink-3",
          editorial &&
            "ayra-editorial px-0"
        )}
      >
        {label}

        {required && (
          <span
            aria-hidden="true"
            className="ml-1 text-ink"
          >
            *
          </span>
        )}

        {optional && !required && (
          <span className="ml-1 font-normal text-ink-3">
            · Необязательно
          </span>
        )}
      </span>

      {control}

      {description && (
        <span
          id={descriptionId}
          data-slot="field-description"
          className="block px-1 text-caption text-ink-3"
        >
          {description}
        </span>
      )}

      {error && (
        <span
          id={errorId}
          data-slot="field-error"
          role="alert"
          className="block px-1 text-caption font-medium text-ink"
        >
          <span aria-hidden="true">! </span>
          {error}
        </span>
      )}
    </label>
  );
}

/* ==========================================================
   08 — EXPORTS
   Existing exports preserved.
   ========================================================== */

export {
  Input,
  Select,
  Field,
  Textarea,
};

export type {
  InputProps,
  SelectProps,
  TextareaProps,
  FieldProps,
  FieldVariant,
  FieldSize,
};
