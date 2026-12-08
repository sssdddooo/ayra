import { cn } from "@/lib/utils";

function Progress({
  value,
  className,
  tone = "default",
  color,
}: {
  value: number;
  className?: string;
  tone?: "default" | "good" | "bad";
  /** Цвет по смыслу (см. lib/colors.ts); если задан — важнее tone. */
  color?: string;
}) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(v)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-2 w-full overflow-hidden rounded-full bg-secondary", className)}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-500",
          tone === "good" ? "bg-good" : tone === "bad" ? "bg-bad" : "bg-primary",
        )}
        style={{ width: `${v}%`, ...(color ? { background: color } : null) }}
      />
    </div>
  );
}

export { Progress };
