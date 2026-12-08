"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { GlyphBackground } from "@/components/ui/backgrounds-glyph";

/**
 * Общий каркас всех страниц: фон из символов закреплён на весь экран,
 * а содержимое страницы прокручивается поверх него. Касания по содержимому
 * «всплывают» к фону, поэтому символы откликаются на любом экране.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const scroller = useRef<HTMLDivElement>(null);
  const path = usePathname();

  // Страница прокручивается внутри каркаса, поэтому при переходе сами возвращаемся наверх.
  useEffect(() => {
    scroller.current?.scrollTo(0, 0);
  }, [path]);

  return (
    <GlyphBackground className="fixed inset-0 bg-black text-white/90" glowColor="#cfcfcf" shapeColor="#338ced">
      <div id="app-scroll" ref={scroller} className="absolute inset-0 overflow-y-auto overscroll-contain">
        <div className="mx-auto w-full max-w-xl pb-[calc(env(safe-area-inset-bottom)+110px)]">{children}</div>
      </div>
    </GlyphBackground>
  );
}
