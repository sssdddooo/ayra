export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <header className="flex items-end justify-between gap-3 px-4 pb-4 pt-[calc(env(safe-area-inset-top)+20px)]">
      <div>
        {subtitle ? <p className="text-[13px] text-muted-foreground">{subtitle}</p> : null}
        <h1 className="text-[30px] font-bold leading-tight tracking-tight">{title}</h1>
      </div>
      {right}
    </header>
  );
}
