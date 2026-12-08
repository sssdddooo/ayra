"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { GlyphBackground } from "@/components/ui/backgrounds-glyph";

/** Порядок вкладок — такой же, как в нижнем меню. */
export const TABS = ["/", "/tasks/", "/health/", "/budget/"];

const tabIndex = (path: string) => {
  const p = path.endsWith("/") ? path : path + "/";
  const i = TABS.indexOf(p);
  return i < 0 ? 0 : i;
};

// Свайп не срабатывает, если палец начал движение на этих элементах:
// поля ввода, графики, карусель карт, рисование по надписи ayra.
const IGNORE = "input, textarea, select, [data-no-swipe], .recharts-wrapper";

/**
 * Общий каркас всех страниц: фон из символов закреплён на весь экран,
 * а содержимое страницы прокручивается поверх него. Свайп влево/вправо
 * переключает вкладки.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const scroller = useRef<HTMLDivElement>(null);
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

  // При смене вкладки — наверх.
  useEffect(() => {
    pathRef.current = path;
    scroller.current?.scrollTo(0, 0);
  }, [path]);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    let x0 = 0;
    let y0 = 0;
    let t0 = 0;
    let skip = true;
    const start = (e: TouchEvent) => {
      const t = e.touches[0];
      // у левого края iPhone сам делает «назад» — не мешаем ему
      skip = e.touches.length > 1 || t.clientX < 24 || !!(e.target as Element).closest?.(IGNORE);
      x0 = t.clientX;
      y0 = t.clientY;
      t0 = performance.now();
    };
    const end = (e: TouchEvent) => {
      if (skip) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - x0;
      const dy = t.clientY - y0;
      const fast = performance.now() - t0 < 700;
      if (!fast || Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.5) return;
      const i = tabIndex(pathRef.current);
      const next = dx < 0 ? i + 1 : i - 1;
      if (next >= 0 && next < TABS.length) router.push(TABS[next]);
    };
    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchend", end, { passive: true });
    return () => {
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchend", end);
    };
  }, [router]);

  return (
    <GlyphBackground className="fixed inset-0 bg-black text-white/90" glowColor="#cfcfcf" shapeColor="#338ced">
      <div id="app-scroll" ref={scroller} className="absolute inset-0 overflow-x-hidden overflow-y-auto overscroll-contain">
        <div
          key={path}
          className={
            "mx-auto w-full max-w-xl pb-[calc(env(safe-area-inset-bottom)+110px)] " +
            (dir === "right" ? "page-enter-right" : dir === "left" ? "page-enter-left" : "")
          }
        >
          {children}
        </div>
      </div>
    </GlyphBackground>
  );
}
