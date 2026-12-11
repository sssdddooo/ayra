import { cn } from "@/lib/utils";

/** Плитка показателя: подпись сверху, значение крупно, пояснение снизу. Внутри карточки — на поверхности. */
export function Stat({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0 rounded-tile bg-card p-3.5 ring-1 ring-line-soft", className)}>
      <p className="truncate text-caption font-medium text-ink-3">{label}</p>
      <div className="num mt-1.5 truncate text-title font-bold">{value}</div>
      {hint ? <div className="mt-1 text-caption text-ink-3">{hint}</div> : null}
    </div>
  );
}
