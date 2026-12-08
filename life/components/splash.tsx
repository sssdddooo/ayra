"use client";

import { useEffect, useRef } from "react";
import { SPLASH_KEY } from "@/lib/splash";

/**
 * Заставка «Символы → ayra».
 * Экран заполнен мерцающими символами (как фон приложения). Затем символы,
 * попадающие в контур слова «ayra», волной слева направо загораются белым,
 * остальные гаснут — и из символов складывается надпись. После этого
 * заставка растворяется. Касание пропускает её.
 * Показывается один раз за сеанс (ключ в sessionStorage).
 */
const WORD = "ayra";
const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz0123456789#$%&*+=?";
const MONO = 'ui-monospace, "SF Mono", SFMono-Regular, "JetBrains Mono", Menlo, monospace';
const SANS = '-apple-system, "SF Pro Display", "Inter Display", Inter, system-ui, sans-serif';

const DURATION = 2.15; // сек — когда начинается исчезновение

export function Splash() {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const node = root.current;
    const cv = canvas.current;
    if (!node || !cv) return;
    if (document.documentElement.classList.contains("no-splash")) return;
    try {
      sessionStorage.setItem(SPLASH_KEY, "1");
    } catch {}

    const ctx = cv.getContext("2d");
    let raf = 0;
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      node.classList.add("done");
      window.setTimeout(() => {
        cancelAnimationFrame(raf);
        node.style.display = "none";
      }, 500);
    };
    node.addEventListener("click", close);
    if (!ctx) {
      close();
      return;
    }

    // Размеры и сетка символов
    const W = window.innerWidth;
    const H = window.innerHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    cv.style.width = W + "px";
    cv.style.height = H + "px";
    ctx.scale(dpr, dpr);

    const fs = W < 500 ? 9 : 11; // размер шрифта символов (мелко — чтобы слово было чётким)
    const cw = Math.round(fs * 0.72); // ширина ячейки
    const ch = Math.round(fs * 1.1); // высота ячейки
    const cols = Math.ceil(W / cw);
    const rows = Math.ceil(H / ch);

    // Маска слова: рисуем «ayra» на маленьком скрытом холсте (1 пиксель = 1 ячейка)
    // и смотрим, какие ячейки попадают внутрь букв.
    const m = document.createElement("canvas");
    m.width = cols;
    m.height = rows;
    const mc = m.getContext("2d")!;
    const wordPx = Math.min(W * 0.86, 560); // ширина слова на экране
    mc.font = `800 100px ${SANS}`;
    const size = (100 * wordPx) / mc.measureText(WORD).width;
    const stretch = 1.35; // буквы немного вытянуты по высоте
    mc.setTransform(1 / cw, 0, 0, stretch / ch, 0, 0);
    mc.font = `900 ${size}px ${SANS}`;
    mc.textAlign = "center";
    mc.textBaseline = "middle";
    mc.fillStyle = "#fff";
    mc.fillText(WORD, W / 2, (H * 0.44) / stretch);
    const mask = mc.getImageData(0, 0, cols, rows).data;

    const n = cols * rows;
    const glyph = new Uint8Array(n);
    const inside = new Uint8Array(n);
    const delay = new Float32Array(n);
    const flick = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = i % cols;
      glyph[i] = Math.floor(Math.random() * CHARS.length);
      inside[i] = mask[i * 4 + 3] > 110 ? 1 : 0;
      // волна слева направо + немного случайности
      delay[i] = 0.45 + (x / cols) * 0.55 + Math.random() * 0.25;
      flick[i] = Math.random() * 0.35;
    }

    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t0 = performance.now();
    let lastSwap = 0;
    ctx.font = `700 ${fs}px ${MONO}`;
    ctx.textBaseline = "top";

    const frame = (now: number) => {
      const t = reduce ? 1.6 : (now - t0) / 1000;
      // символы «бегут»: часть ячеек каждые ~70 мс меняет знак (кроме уже загоревшихся в слове)
      if (now - lastSwap > 70) {
        lastSwap = now;
        for (let k = 0; k < n * 0.06; k++) {
          const i = (Math.random() * n) | 0;
          if (!inside[i] || t < delay[i] + 0.3) glyph[i] = (Math.random() * CHARS.length) | 0;
        }
      }
      ctx.clearRect(0, 0, W, H);
      const intro = Math.min(1, t / 0.35); // плавное появление поля символов
      for (let i = 0; i < n; i++) {
        const p = Math.max(0, Math.min(1, (t - delay[i]) / 0.28)); // переход ячейки 0 → 1
        let a: number;
        let color = "#ffffff";
        if (inside[i]) {
          a = 0.1 + flick[i] * 0.4 + p * 0.9;
          if (p > 0 && p < 1) color = "#7fb6f5"; // короткая голубая вспышка при загорании
        } else {
          a = (0.1 + flick[i] * 0.4) * (1 - p * 0.75);
        }
        a *= intro;
        if (a < 0.02) continue;
        ctx.globalAlpha = Math.min(1, a);
        ctx.fillStyle = color;
        ctx.fillText(CHARS[glyph[i]], (i % cols) * cw, ((i / cols) | 0) * ch);
      }
      ctx.globalAlpha = 1;
      if (t >= DURATION) close();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      node.removeEventListener("click", close);
    };
  }, []);

  return (
    <div ref={root} className="splash" aria-hidden="true">
      <div className="splash-glow" />
      <canvas ref={canvas} className="splash-canvas" />
    </div>
  );
}
