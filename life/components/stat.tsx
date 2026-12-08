import { cn } from "@/lib/utils";

/** Плитка с одним крупным числом. */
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
    <div className={cn("rounded-lg bg-white/[0.045] p-3", className)}>
      <p className="text-caption font-medium text-muted-foreground">{label}</p>
      <p className="num mt-1 text-title font-semibold leading-tight tracking-tight">{value}</p>
      {hint ? <p className="mt-0.5 text-caption text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
