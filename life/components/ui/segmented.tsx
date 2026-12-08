"use client";

import { cn } from "@/lib/utils";

/** Переключатель вкладок в стиле iOS. */
function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  variant = "box",
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  className?: string;
  /** box — основной переключатель; pills — лёгкий второстепенный (например, период). */
  variant?: "box" | "pills";
}) {
  const pills = variant === "pills";
  return (
    <div
      role="tablist"
      className={cn(
        pills ? "flex w-full gap-1" : "flex w-full gap-1 rounded-lg border border-white/10 bg-black/40 p-1 backdrop-blur-md",
        className,
      )}
    >
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          type="button"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            pills ? "h-8 flex-1 rounded-full text-[13px] font-medium transition-colors" : "h-9 flex-1 rounded-md text-[13px] font-medium transition-colors",
            value === o.value
              ? pills
                ? "bg-accent-soft text-white"
                : "bg-white/[0.12] text-foreground"
              : "text-muted-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export { Segmented };
