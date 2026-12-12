/** Заголовок экрана: крупный, с подзаголовком сверху и действием справа. */
export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <header className="flex items-end justify-between gap-3 px-[var(--page-gutter)] pb-5 pt-[calc(env(safe-area-inset-top)+22px)]">
      <div className="min-w-0">
        {subtitle ? <p className="text-sub font-medium text-ink-3">{subtitle}</p> : null}
        <h1 className="truncate text-display font-bold">{title}</h1>
      </div>
      {right}
    </header>
  );
}

/** Заголовок раздела внутри экрана. */
export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between px-1 pb-1 pt-4">
      <h2 className="text-title font-bold">{children}</h2>
      {action}
    </div>
  );
}
