
"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { usePrivacyGate, PrivacyToggle } from "@/components/privacy";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/* ==========================================================
   AYRA LIFE 3.0
   ARCHITECTURAL INTELLIGENCE
   Component System / Sheet
   ========================================================== */

/* 01 — TYPES */

type SheetVariant =
  | "default"
  | "editorial"
  | "fullscreen";

type SheetSize =
  | "compact"
  | "default"
  | "large";

type SheetProps = {
  /* Existing API */

  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  className?: string;

  /* AYRA 3.0 */

  variant?: SheetVariant;
  size?: SheetSize;

  eyebrow?: string;
  description?: string;
  footer?: React.ReactNode;

  showHandle?: boolean;
  showClose?: boolean;

  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
};

/* 02 — SIZE SYSTEM */

const sheetSizes = {
  compact: "max-h-[65svh]",
  default: "max-h-[90svh]",
  large: "max-h-[96svh]",
} as const;

const viewportRatios = {
  compact: 0.65,
  default: 0.9,
  large: 0.96,
} as const;

/* 03 — SHARED MODAL MANAGEMENT */

const modalStack: HTMLElement[] = [];

let previousBodyOverflow = "";

function registerModal(element: HTMLElement) {
  if (modalStack.length === 0) {
    previousBodyOverflow =
      document.body.style.overflow;

    document.body.style.overflow =
      "hidden";
  }

  modalStack.push(element);

  return () => {
    const index =
      modalStack.indexOf(element);

    if (index >= 0) {
      modalStack.splice(index, 1);
    }

    if (modalStack.length === 0) {
      document.body.style.overflow =
        previousBodyOverflow;
    }
  };
}

function isTopModal(element: HTMLElement) {
  return (
    modalStack[modalStack.length - 1] ===
    element
  );
}

/* 04 — FOCUS MANAGEMENT */

const focusableSelector = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]",
  '[contenteditable="true"]',
].join(",");

function getFocusableElements(
  container: HTMLElement
) {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      focusableSelector
    )
  ).filter((element) => {
    return (
      element.tabIndex >= 0 &&
      !element.closest("[inert]") &&
      element.getClientRects().length > 0 &&
      window.getComputedStyle(element)
        .visibility !== "hidden"
    );
  });
}

/* ==========================================================
   05 — SHEET COMPONENT
   ========================================================== */

function subscribeHydration() {
  return () => {};
}

function Sheet({
  open,
  onClose,
  title,
  children,
  className,

  variant = "default",
  size = "default",

  eyebrow,
  description,
  footer,

  showHandle = true,
  showClose = true,

  closeOnBackdrop = true,
  closeOnEscape = true,
}: SheetProps) {
  const panelRef =
    React.useRef<HTMLDivElement>(null);

  const rootRef =
    React.useRef<HTMLDivElement>(null);

  const closeRef =
    React.useRef(onClose);

  const escapeRef =
    React.useRef(closeOnEscape);

  const concealed = usePrivacyGate();
  const [portalHost, setPortalHost] = React.useState<HTMLDivElement | null>(null);
  React.useLayoutEffect(() => {
    const node = document.createElement("div");
    node.style.display = "contents";
    const frame = window.requestAnimationFrame(() => setPortalHost(node));
    return () => {
      window.cancelAnimationFrame(frame);
      node.remove();
    };
  }, []);
  React.useLayoutEffect(() => {
    if (!portalHost) return;
    if (open && !concealed) document.body.appendChild(portalHost);
    else portalHost.remove();
    return () => portalHost.remove();
  }, [portalHost, open, concealed]);
  const titleId = React.useId();
  const descriptionId = React.useId();

  const mounted = React.useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false,
  );

  const [viewport, setViewport] =
    React.useState<{
      height: number;
      top: number;
    } | null>(null);

  const fullscreen =
    variant === "fullscreen";

  const editorial =
    variant === "editorial";

  /* Safe portal initialization */



  /* Keep callbacks current without
     restarting modal lifecycle. */

  React.useEffect(() => {
    closeRef.current = onClose;
    escapeRef.current = closeOnEscape;
  }, [onClose, closeOnEscape]);

  /* ========================================================
     06 — MODAL LIFECYCLE
     Scroll locking, Escape, focus trapping and restoration.
     ======================================================== */

  React.useEffect(() => {
    if (!open || !mounted || !portalHost || concealed) {
      return;
    }

    const panel = panelRef.current;
    const root = rootRef.current;

    if (!panel || !root) {
      return;
    }

    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const unregister =
      registerModal(root);

    /*
     * Focus the panel instead of automatically
     * opening the iPhone keyboard.
     */

    const frame =
      window.requestAnimationFrame(() => {
        if (
          isTopModal(root) &&
          !panel.contains(document.activeElement)
        ) {
          panel.focus({
            preventScroll: true,
          });
        }
      });

    function handleKeyDown(
      event: KeyboardEvent
    ) {
      if (!root || !panel) {
        return;
      }

      if (!isTopModal(root)) {
        return;
      }

      if (event.key === "Escape") {
        if (escapeRef.current) {
          event.preventDefault();
          event.stopPropagation();

          closeRef.current();
        }

        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const focusable =
        getFocusableElements(panel);

      if (focusable.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }

      const first = focusable[0];

      const last =
        focusable[focusable.length - 1];

      const active =
        document.activeElement;

      const outside =
        !panel.contains(active);

      if (
        event.shiftKey &&
        (
          active === first ||
          active === panel ||
          outside
        )
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (
          active === last ||
          active === panel ||
          outside
        )
      ) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      const wasTop =
        isTopModal(root);

      window.cancelAnimationFrame(frame);

      document.removeEventListener(
        "keydown",
        handleKeyDown
      );

      unregister();

      if (
        wasTop &&
        previousFocus?.isConnected
      ) {
        previousFocus.focus({
          preventScroll: true,
        });
      }
    };
  }, [open, mounted, portalHost, concealed]);

  /* ========================================================
     07 — VISUAL VIEWPORT
     Adapt to the visible area when the keyboard opens.
     ======================================================== */

  React.useEffect(() => {
    if (!open || !mounted || !portalHost || concealed) {
      return;
    }

    const visualViewport =
      window.visualViewport;

    if (!visualViewport) {
      return;
    }

    function updateViewport() {
      if (!visualViewport) {
        return;
      }

      setViewport({
        height: visualViewport.height,
        top: visualViewport.offsetTop,
      });
    }

    updateViewport();

    visualViewport.addEventListener(
      "resize",
      updateViewport
    );

    visualViewport.addEventListener(
      "scroll",
      updateViewport
    );

    return () => {
      visualViewport.removeEventListener(
        "resize",
        updateViewport
      );

      visualViewport.removeEventListener(
        "scroll",
        updateViewport
      );

      setViewport(null);
    };
  }, [open, mounted, portalHost, concealed]);

  /* ========================================================
     08 — RENDER
     ======================================================== */

  if (!open || !mounted || !portalHost) {
    return null;
  }

  const rootStyle: React.CSSProperties | undefined =
    viewport
      ? {
          top: viewport.top,
          bottom: "auto",
          height: viewport.height,
        }
      : undefined;

  const panelStyle: React.CSSProperties | undefined =
    viewport
      ? {
          maxHeight:
            viewport.height *
            (
              fullscreen
                ? 1
                : viewportRatios[size]
            ),
        }
      : undefined;

  return createPortal(
    <div
      ref={rootRef}
      data-slot="sheet"
      data-variant={variant}
      data-size={size}
      className={cn(
        "fixed inset-0 z-[100]",
        "flex items-end justify-center",
        "isolate"
      )}
      style={concealed ? { ...rootStyle, display: "none" } : rootStyle}
      inert={concealed}
      aria-hidden={concealed || undefined}
    >
      {/* 09 — BACKDROP */}

      <div
        aria-hidden="true"
        className={cn(
          "sheet-backdrop",
          "absolute inset-0 bg-black/70"
        )}
        onClick={
          closeOnBackdrop
            ? onClose
            : undefined
        }
      />

      {/* 10 — PANEL */}

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={
          title ? titleId : undefined
        }
        aria-label={
          title ? undefined : "Диалог"
        }
        aria-describedby={
          description
            ? descriptionId
            : undefined
        }
        tabIndex={-1}
        data-slot="sheet-panel"
        style={panelStyle}
        className={cn(
          "sheet-panel relative",
          "w-full max-w-xl min-w-0",
          "overscroll-contain",
          "border-line-soft bg-bg-2",
          "outline-none",

          fullscreen
            ? [
                "h-full max-h-full",
                "rounded-none border-0",
                "pt-[env(safe-area-inset-top)]",
              ].join(" ")
            : [
                "rounded-t-sheet",
                "border-t pt-2",
                sheetSizes[size],
              ].join(" "),

          footer
            ? "flex flex-col overflow-hidden"
            : "overflow-y-auto",

          "px-5",

          !footer &&
            "pb-[calc(env(safe-area-inset-bottom)+24px)]",

          className
        )}
      >
        {/* 11 — HEADER */}

        <div
          data-slot="sheet-header"
          className={cn(
            "shrink-0",
            editorial &&
              "mb-4 border-b border-line pb-4"
          )}
        >
          {showHandle && !fullscreen && (
            <div
              aria-hidden="true"
              className={cn(
                "mx-auto mb-3",
                "h-1 w-9 rounded-full",
                "bg-surface-2"
              )}
            />
          )}

          {eyebrow && (
            <p className="ayra-editorial mb-2">
              {eyebrow}
            </p>
          )}

          <div
            className={cn(
              "flex items-center",
              "justify-between gap-3",
              !editorial && "mb-4"
            )}
          >
            {title ? (
              <h2
                id={titleId}
                className={cn(
                  "min-w-0 break-words",
                  editorial
                    ? "text-title font-semibold"
                    : "text-title font-bold"
                )}
              >
                {title}
              </h2>
            ) : (
              <div />
            )}

            <PrivacyToggle />
            {showClose && (
              <button
                type="button"
                aria-label="Закрыть"
                onClick={onClose}
                className={cn(
                  "grid size-11 shrink-0",
                  "place-items-center",
                  "rounded-full bg-surface",
                  "active:bg-surface-2",
                  "transition-colors",
                  "duration-[var(--dur-fast)]",
                  "motion-reduce:transition-none",
                  "focus-visible:ring-2",
                  "focus-visible:ring-ring"
                )}
              >
                <X
                  aria-hidden="true"
                  className="size-4"
                />
              </button>
            )}
          </div>

          {description && (
            <p
              id={descriptionId}
              className="mb-4 text-sub text-ink-3"
            >
              {description}
            </p>
          )}
        </div>

        {/* 12 — CONTENT */}

        {footer ? (
          <div
            data-slot="sheet-content"
            className={cn(
              "min-h-0 min-w-0 flex-1",
              "overflow-y-auto",
              "overscroll-contain pb-4"
            )}
          >
            {children}
          </div>
        ) : (
          children
        )}

        {/* 13 — OPTIONAL FOOTER */}

        {footer && (
          <div
            data-slot="sheet-footer"
            className={cn(
              "shrink-0 border-t border-line",
              "bg-bg-2 pt-4",
              "pb-[calc(env(safe-area-inset-bottom)+16px)]"
            )}
          >
            {footer}
          </div>
        )}
      </div>
    </div>,
    portalHost
  );
}

/* ==========================================================
   14 — EXPORTS
   Existing Sheet export preserved.
   ========================================================== */

export {
  Sheet,
};

export type {
  SheetProps,
  SheetVariant,
  SheetSize,
};
