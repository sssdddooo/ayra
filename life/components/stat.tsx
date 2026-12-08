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
    <div className={cn("rounded-2xl border border-border bg-card p-3 backdrop-blur-md", className)}>
      <p className="text-[12px] text-muted-foreground">{label}</p>
      <p className="num mt-0.5 text-[22px] font-semibold leading-tight tracking-tight">{value}</p>
      {hint ? <p className="mt-0.5 text-[12px] text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
