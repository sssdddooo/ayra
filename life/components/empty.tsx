import { AlertTriangle, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

/** Пустое состояние: иконка в круге, короткий текст, по желанию — действие. */
export function Empty({
  text,
  title,
  icon: Icon,
  action,
  className,
}: {
  text: string;
  title?: string;
  icon?: LucideIcon;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center gap-3 px-3 py-6 text-center", className)}>
      {Icon ? (
        <span className="grid size-12 place-items-center rounded-full bg-surface text-ink-3">
          <Icon className="size-5" />
        </span>
      ) : null}
      <div className="space-y-1">
        {title ? <p className="text-body font-semibold">{title}</p> : null}
        <p className="mx-auto max-w-[30ch] text-sub text-ink-3">{text}</p>
      </div>
      {action}
    </div>
  );
}

/** Скелетон: серый блок с мягким переливом, пока данные загружаются. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("skeleton rounded-tile", className)} />;
}

/** Состояние ошибки: что случилось и что можно сделать. */
export function ErrorState({ text, onRetry, className }: { text: string; onRetry?: () => void; className?: string }) {
  return (
    <div role="alert" className={cn("flex flex-col items-center gap-3 px-3 py-6 text-center", className)}>
      <span className="grid size-12 place-items-center rounded-full bg-surface text-ink">
        <AlertTriangle className="size-5" />
      </span>
      <p className="max-w-[30ch] text-sub text-ink-3">{text}</p>
      {onRetry ? (
        <Button size="sm" variant="secondary" onClick={onRetry}>
          Повторить
        </Button>
      ) : null}
    </div>
  );
}

/** Тонкий разделитель. */
export function Divider({ className }: { className?: string }) {
  return <hr className={cn("border-0 border-t border-line", className)} />;
}
