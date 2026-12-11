"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { PrivacyToggle } from "@/components/privacy";
import { GeometryBackground } from "@/components/geometry-bg";
import { useAppState } from "@/lib/store";

/** Порядок вкладок — такой же, как в нижнем меню. */
export const TABS = ["/", "/operations/", "/analytics/", "/plans/"];

const tabIndex = (path: string) => {
  const p = path.endsWith("/") ? path : path + "/";
  const i = TABS.indexOf(p);
  return i < 0 ? 0 : i;
};

// Свайп не начинается на этих элементах: поля ввода, графики, карусель карт, надпись ayra.
const IGNORE = "input, textarea, select, [data-no-swipe]";
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * Общий каркас всех страниц: фон из символов закреплён на весь экран,
 * а содержимое прокручивается поверх него.
 *
 * Свайп между вкладками «живой»: страница едет за пальцем, а при отпускании
 * либо уезжает (и открывается соседняя вкладка), либо мягко возвращается.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const scroller = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const path = usePathname();
  const pathRef = useRef(path);

  // Направление анимации считаем прямо при смене адреса, чтобы страница не мигнула.
  const [nav, setNav] = useState<{ path: string; dir: "left" | "right" | null }>({ path, dir: null });
  if (nav.path !== path) {
    const a = tabIndex(nav.path);
    const b = tabIndex(path);
    setNav({ path, dir: a === b ? null : b > a ? "right" : "left" });
  }
  const dir = nav.dir;

  // При смене вкладки — наверх и заранее подгружаем соседние вкладки, чтобы переход был мгновенным.
  useEffect(() => {
    pathRef.current = path;
    scroller.current?.scrollTo(0, 0);
    const i = tabIndex(path);
    [TABS[i - 1], TABS[i + 1]].forEach((t) => t && router.prefetch(t));
  }, [path, router]);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let x0 = 0;
    let y0 = 0;
    let lastX = 0;
    let lastT = 0;
    let speed = 0;
    let mode: "idle" | "wait" | "drag" | "scroll" = "idle";

    const set = (x: number, animate: boolean) => {
      const p = page.current;
      if (!p) return;
      p.style.transition = animate ? `transform .34s ${EASE}, opacity .34s ${EASE}` : "none";
      p.style.transform = x ? `translate3d(${x}px,0,0)` : "";
      p.style.opacity = x ? String(1 - Math.min(0.35, Math.abs(x) / el.clientWidth / 2)) : "";
    };

    const start = (e: TouchEvent) => {
      const t = e.touches[0];
      const skip = e.touches.length > 1 || t.clientX < 24 || !!(e.target as Element).closest?.(IGNORE);
      mode = skip ? "idle" : "wait";
      x0 = lastX = t.clientX;
      y0 = t.clientY;
      lastT = performance.now();
      speed = 0;
    };

    const move = (e: TouchEvent) => {
      if (mode === "idle" || mode === "scroll") return;
      const t = e.touches[0];
      const dx = t.clientX - x0;
      const dy = t.clientY - y0;
      if (mode === "wait") {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        // Решаем один раз: горизонтальный жест — свайп, вертикальный — обычная прокрутка.
        mode = Math.abs(dx) > Math.abs(dy) * 1.2 ? "drag" : "scroll";
        if (mode === "scroll") return;
      }
      e.preventDefault();
      const now = performance.now();
      speed = (t.clientX - lastX) / Math.max(1, now - lastT);
      lastX = t.clientX;
      lastT = now;
      const i = tabIndex(pathRef.current);
      const hasNext = dx < 0 ? i < TABS.length - 1 : i > 0;
      // Если дальше вкладок нет — «резинка»: страница тянется с сопротивлением.
      set(hasNext ? dx : dx * 0.25, false);
    };

    const end = () => {
      if (mode !== "drag") {
        mode = "idle";
        return;
      }
      mode = "idle";
      const dx = lastX - x0;
      const w = el.clientWidth;
      const i = tabIndex(pathRef.current);
      const next = dx < 0 ? i + 1 : i - 1;
      const go = (Math.abs(dx) > w * 0.28 || (Math.abs(speed) > 0.45 && Math.abs(dx) > 30)) && next >= 0 && next < TABS.length;
      if (!go) {
        set(0, true);
        return;
      }
      if (reduce) {
        set(0, false);
        router.push(TABS[next]);
        return;
      }
      // Досматываем страницу за край и открываем соседнюю вкладку.
      set(dx < 0 ? -w : w, true);
      window.setTimeout(() => router.push(TABS[next]), 180);
    };

    el.addEventListener("touchstart", start, { passive: true });
    // passive: false — чтобы во время свайпа страница не прокручивалась вертикально
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", end, { passive: true });
    el.addEventListener("touchcancel", end, { passive: true });
    return () => {
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", end);
    };
  }, [router]);

  // Фон: по умолчанию статичная геометрия; «живой» фон из символов — по желанию в настройках.
  // В режиме экономии энергии — просто тёмный.
  const { saver, liveBg } = useAppState();
  const live = liveBg && !saver;
  // Этап 6: «живой» фон (с библиотекой анимаций, ~50 КБ) загружается, только когда он включён.
  // Пока грузится — показываем статичную геометрию.
  const [Glyph, setGlyph] = useState<BgComponent | null>(null);
  useEffect(() => {
    if (!live || Glyph) return;
    let alive = true;
    import("@/components/ui/backgrounds-glyph").then((m) => alive && setGlyph(() => m.GlyphBackground as BgComponent));
    return () => {
      alive = false;
    };
  }, [live, Glyph]);
  const Root: BgComponent = saver ? PlainBackground : live && Glyph ? Glyph : GeometryBackground;

  return (
    <Root className="fixed inset-0 bg-bg text-ink" glowColor="#cfcfcf" shapeColor="#6f6f6f">
      {live && Glyph ? (
        // Приглушаем символы под содержимым: ярко они видны только вверху.
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(5,5,5,0)_0px,rgba(5,5,5,0.2)_220px,rgba(5,5,5,0.7)_380px,rgba(5,5,5,0.8)_100%)]"
        />
      ) : null}
      <div id="app-scroll" ref={scroller} className="absolute inset-0 overflow-x-hidden overflow-y-auto overscroll-contain">
        <div
          key={path}
          ref={page}
          className={
            "mx-auto w-full max-w-xl pb-[calc(env(safe-area-inset-bottom)+110px)] will-change-transform " +
            (dir === "right" ? "page-enter-right" : dir === "left" ? "page-enter-left" : "")
          }
        >
          <div className="flex justify-end px-[var(--page-gutter)] pt-[calc(env(safe-area-inset-top)+8px)]"><PrivacyToggle /></div>
          {children}
        </div>
      </div>
    </Root>
  );
}

type BgComponent = React.ComponentType<{ className?: string; children: React.ReactNode; glowColor?: string; shapeColor?: string }>;

function PlainBackground({ className, children }: { className?: string; children: React.ReactNode; glowColor?: string; shapeColor?: string }) {
  return <div className={className}>{children}</div>;
}
