"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Нижняя шторка AYRA: выезжает снизу, радиус 28, ручка сверху. Закрывается крестиком, тапом по фону, Esc. */
export function Sheet({
  open,
  onClose,
  title,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  // Портал в <body>: шторка всегда поверх всего, даже нижнего меню.
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <button aria-label="Закрыть" className="sheet-backdrop absolute inset-0 bg-black/70" onClick={onClose} />
      <div
        className={cn(
          "sheet-panel relative max-h-[90svh] w-full max-w-xl overflow-y-auto overscroll-contain rounded-t-sheet border-t border-line-soft bg-bg-2 px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-2",
          className,
        )}
      >
        <div aria-hidden className="mx-auto mb-3 h-1 w-9 rounded-full bg-surface-2" />
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="truncate text-title font-bold">{title}</h2>
          <button aria-label="Закрыть" onClick={onClose} className="grid size-10 shrink-0 place-items-center rounded-full bg-surface active:bg-surface-2">
            <X className="size-4" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
