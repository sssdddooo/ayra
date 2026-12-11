import { cn } from "@/lib/utils";

/** Полоса прогресса: тонкая, белая на поверхности. over — перерасход (полоса светло-серая со штриховкой). */
function Progress({ value, className, over, color }: { value: number; className?: string; over?: boolean; color?: string; tone?: string }) {
  const v = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(v)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-surface-2", className)}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-500 ease-[var(--ease-out)]",
          over ? "bg-[repeating-linear-gradient(135deg,#f5f5f5_0_4px,#9a9a9a_4px_8px)]" : "bg-ink",
        )}
        style={{ width: `${v}%`, ...(color && !over ? { background: color } : null) }}
      />
    </div>
  );
}

export { Progress };
