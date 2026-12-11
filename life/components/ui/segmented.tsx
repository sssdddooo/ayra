"use client";

import { cn } from "@/lib/utils";

/**
 * Переключатель AYRA.
 * box — основной (вкладки внутри экрана): дорожка и плавно переезжающий «бегунок».
 * pills — фильтры-чипсы: активный белый, остальные на поверхности. Листаются вбок, если не влезают.
 */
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
  variant?: "box" | "pills";
}) {
  const i = Math.max(0, options.findIndex((o) => o.value === value));
  if (variant === "pills")
    return (
      <div role="tablist" className={cn("no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1", className)} data-no-swipe>
        {options.map((o) => (
          <button
            key={o.value}
            role="tab"
            type="button"
            aria-selected={value === o.value}
            onClick={() => onChange(o.value)}
            className={cn(
              "h-9 shrink-0 rounded-full px-4 text-sub font-semibold transition-colors duration-150",
              value === o.value ? "bg-ink text-bg" : "bg-surface text-ink-3 active:bg-surface-2",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    );
  return (
    <div role="tablist" className={cn("relative grid h-11 rounded-[14px] bg-bg-2 p-1", className)} style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
      <span
        aria-hidden
        className="absolute inset-y-1 left-1 rounded-[10px] bg-surface-2 shadow-[0_1px_2px_rgba(0,0,0,.4)] transition-transform duration-300 ease-[var(--ease-out)] motion-reduce:transition-none"
        style={{ width: `calc((100% - 8px) / ${options.length})`, transform: `translateX(${i * 100}%)` }}
      />
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          type="button"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn("relative z-10 rounded-[10px] text-sub font-semibold transition-colors duration-200", value === o.value ? "text-ink" : "text-ink-3")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export { Segmented };
