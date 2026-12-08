"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ListChecks, HeartPulse, Wallet } from "lucide-react";

/**
 * Нижний островок в стиле «жидкого стекла».
 * Основан на шаблоне components/ui/liquid-glass-tab-bar.tsx:
 * тёмная капсула, по которой на «пружине» переезжает стеклянная линза,
 * активная иконка приподнимается, светится и показывает подпись.
 * Шаблон рассчитан на 3 вкладки и большую сцену 1920×1080, поэтому здесь
 * та же идея переложена на 4 вкладки и размер телефона.
 */
const ITEMS = [
  { href: "/", label: "Главная", icon: Home },
  { href: "/tasks/", label: "Задачи", icon: ListChecks },
  { href: "/health/", label: "Здоровье", icon: HeartPulse },
  { href: "/budget/", label: "Бюджет", icon: Wallet },
];

const indexOf = (path: string) => {
  const p = path.endsWith("/") ? path : path + "/";
  const i = ITEMS.findIndex((it) => it.href === p);
  return i < 0 ? 0 : i;
};

// Затухающая пружина из шаблона: перелёт ~14%, пик через 0.33 с.
const Z = 0.53;
const WN = 11.1;
const WD = WN * Math.sqrt(1 - Z * Z);
const K = Z / Math.sqrt(1 - Z * Z);
const spring = (t: number) => (t <= 0 ? 0 : 1 - Math.exp(-Z * WN * t) * (Math.cos(WD * t) + K * Math.sin(WD * t)));

export function BottomNav() {
  const path = usePathname();
  const bar = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLAnchorElement | null)[]>([]);
  const pos = useRef(indexOf(path)); // где линза сейчас (в «номерах вкладок», дробное во время движения)
  const raf = useRef(0);
  // Активная вкладка: меняется сразу при нажатии, не дожидаясь загрузки страницы.
  const [active, setActive] = useState(() => indexOf(path));
  const [seen, setSeen] = useState(path);
  if (seen !== path) {
    setSeen(path);
    setActive(indexOf(path));
  }

  const paint = (p: number) => {
    bar.current?.style.setProperty("--p", String(p));
    items.current.forEach((el, j) => {
      // соседние иконки слегка «расступаются» перед линзой
      const d = Math.max(-1, Math.min(1, j - p));
      el?.style.setProperty("--o", (d * 5).toFixed(2) + "px");
    });
  };

  useEffect(() => {
    const from = pos.current;
    const to = active;
    cancelAnimationFrame(raf.current);
    if (from === to || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      pos.current = to;
      paint(to);
      return;
    }
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = (now - t0) / 1000;
      const k = t > 1.2 ? 1 : spring(t);
      pos.current = from + (to - from) * k;
      paint(pos.current);
      if (k !== 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [active]);

  return (
    <nav
      aria-label="Разделы"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-[calc(env(safe-area-inset-bottom)+14px)]"
    >
      <div ref={bar} className="lg-bar pointer-events-auto" style={{ "--p": active } as React.CSSProperties}>
        <div className="lg-pill" />
        <div className="lg-lens" aria-hidden="true">
          <div className="lg-dark lg-cap-l" />
          <div className="lg-dark lg-mid" />
          <div className="lg-dark lg-cap-r" />
          <div className="lg-band lg-band-t" />
          <div className="lg-band lg-band-b" />
          <div className="lg-glow" />
        </div>
        {ITEMS.map(({ href, label, icon: Icon }, j) => (
          <Link
            key={href}
            href={href}
            ref={(el) => {
              items.current[j] = el;
            }}
            onClick={() => setActive(j)}
            aria-current={active === j ? "page" : undefined}
            className={"lg-item" + (active === j ? " on" : "")}
            style={{ "--j": j } as React.CSSProperties}
          >
            <Icon className="lg-ic" strokeWidth={2} aria-hidden="true" />
            <span className="lg-lbl">{label}</span>
          </Link>
        ))}
        <div className="lg-rim" aria-hidden="true" />
      </div>
    </nav>
  );
}
