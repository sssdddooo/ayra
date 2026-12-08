"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { FluidType } from "@/components/ui/fluid-type";
import { SPLASH_KEY } from "@/lib/splash";
import { MONO_GLASS } from "@/lib/colors";

/**
 * Заставка при запуске — та же надпись «ayra», что на главной (шаблон FluidType):
 * контурные буквы, по которым проходит «жидкое стекло» с цветными переливами.
 * Через ~2,9 с заставка растворяется. Касание пропускает её.
 * Показывается один раз за сеанс (ключ в sessionStorage).
 */
const SHOW_FOR = 2900; // мс

const noop = () => () => {};
// Скрипт в <head> ставит класс no-splash, если заставку уже показывали в этом сеансе.
const wanted = () => !document.documentElement.classList.contains("no-splash");

export function Splash() {
  const show = useSyncExternalStore(noop, wanted, () => true);
  const root = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (!show) return;
    try {
      sessionStorage.setItem(SPLASH_KEY, "1");
    } catch {}
    const node = root.current;
    let t2 = 0;
    const close = () => {
      node?.classList.add("done");
      t2 = window.setTimeout(() => setGone(true), 500);
    };
    const t1 = window.setTimeout(close, SHOW_FOR);
    node?.addEventListener("click", close, { once: true });
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      node?.removeEventListener("click", close);
    };
  }, [show]);

  if (!show || gone) return null;

  return (
    <div ref={root} className="splash" aria-hidden="true">
      <div className="absolute inset-x-0 top-1/2 h-[46vh] -translate-y-[56%]">
        <FluidType lines={["ayra"]} colors={MONO_GLASS} className="font-bold tracking-[-0.04em]" outline="rgba(255,255,255,0.28)" />
      </div>
    </div>
  );
}
