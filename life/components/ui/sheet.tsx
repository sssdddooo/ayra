"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Нижняя шторка в стиле iOS. Закрывается крестиком, тапом по фону или клавишей Esc. */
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
      <button aria-label="Закрыть" className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div
        className={cn(
          "relative max-h-[88svh] w-full max-w-xl overflow-y-auto rounded-t-[28px] border border-white/10 bg-[#121213] p-4 pb-[calc(env(safe-area-inset-bottom)+20px)]",
          className,
        )}
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="truncate text-[17px] font-semibold">{title}</h2>
          <button aria-label="Закрыть" onClick={onClose} className="grid size-9 place-items-center rounded-full bg-secondary">
            <X className="size-4" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
