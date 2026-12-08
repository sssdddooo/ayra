"use client";

import { useEffect, useRef } from "react";
import { SPLASH_KEY } from "@/lib/splash";

/**
 * Анимированная заставка при запуске.
 * Вся анимация — на CSS (стили .splash* в app/globals.css), поэтому она начинается
 * сразу, ещё до загрузки скриптов, и сама исчезает примерно через 2,4 с.
 * Нажатие по заставке пропускает её.
 * Показывается один раз за сеанс: при обновлении страницы в Safari её не будет,
 * а при новом запуске приложения с экрана «Домой» — будет.
 */
const WORD = "ayra";

// Строки «символьного фона» (одинаковые на сервере и в браузере).
const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz0123456789";
let seed = 7;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const ROWS = Array.from({ length: 64 }, () =>
  Array.from({ length: 48 }, () => CHARS[Math.floor(rnd() * CHARS.length)]).join(""),
);


export function Splash() {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = el.current;
    if (!node) return;
    try {
      sessionStorage.setItem(SPLASH_KEY, "1");
    } catch {}
    const hide = (e: AnimationEvent) => {
      if (e.target === node && e.animationName === "splash-out") node.style.display = "none";
    };
    node.addEventListener("animationend", hide);
    return () => node.removeEventListener("animationend", hide);
  }, []);

  return (
    <div ref={el} className="splash" aria-hidden="true" onClick={() => el.current?.classList.add("skip")}>
      <div className="splash-glyph">
        {ROWS.map((r, i) => (
          <div key={i}>{r}</div>
        ))}
      </div>
      <div className="splash-center">
        <div className="splash-mark">
          <div className="splash-halo" />
          <div className="splash-lens">
            <div className="splash-band t" />
            <div className="splash-band b" />
            <div className="splash-glow" />
            <div className="splash-shine" />
          </div>
          <div className="splash-a">a</div>
          <div className="splash-dot" />
          <div className="splash-rim" />
        </div>
        <div className="splash-word">
          {WORD.split("").map((ch, i) => (
            <span key={i} style={{ animationDelay: `${0.85 + i * 0.07}s` }}>
              {ch}
            </span>
          ))}
        </div>
        <div className="splash-sub">задачи · здоровье · бюджет</div>
      </div>
    </div>
  );
}
