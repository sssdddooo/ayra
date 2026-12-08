import { cn } from "@/lib/utils";

/** Пустое состояние: одна спокойная строка без рамок, по желанию — кнопка действия. */
export function Empty({ text, action, className }: { text: string; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center gap-3 px-2 py-4 text-center", className)}>
      <p className="text-[13.5px] leading-snug text-muted-foreground">{text}</p>
      {action}
    </div>
  );
}
