"use client";

import { cn } from "@/lib/utils";

/** Переключатель «вкл/выкл» в стиле iOS, монохромный: включён — белый с чёрной ручкой. */
export function Switch({ on, onChange, label, className }: { on: boolean; onChange: (v: boolean) => void; label: string; className?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={cn("relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-200", on ? "bg-ink" : "bg-surface-2", className)}
    >
      <span
        className={cn(
          "absolute top-[2px] left-[2px] size-[27px] rounded-full shadow-[0_2px_4px_rgba(0,0,0,.35)] transition-transform duration-200 ease-[var(--ease-out)]",
          on ? "translate-x-[20px] bg-bg" : "bg-ink",
        )}
      />
    </button>
  );
}

/** Строка настройки: заголовок, пояснение и переключатель справа. */
export function SettingRow({ title, text, on, onChange }: { title: string; text?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-headline font-semibold">{title}</p>
        {text ? <p className="mt-0.5 text-sub text-ink-3">{text}</p> : null}
      </div>
      <Switch on={on} onChange={onChange} label={title} />
    </div>
  );
}
