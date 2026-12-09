'use client';
/*
 * Donut chart. unstill core library, authored by unstill (Craftwork).
 * Deps: react, motion. No chart library: each segment is one stroked SVG circle.
 * Parts of a whole around a centre total. The ring sweeps in the first time it is seen. Hovering a segment or its
 * legend row lifts the segment 5 px out of the ring, and the centre rolls to that segment's value and shows its
 * share. Arrow keys step through the segments; the legend carries the data as text.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

// ── Chart family (identical in every core chart: line-chart, bar-chart, donut-chart, sparkline, metric-card, activity-heatmap) ──
const cx = (...a: Array<string | false | null | undefined>) => a.filter(Boolean).join(' ');

/** Series colours when the caller passes none: the accent first, then ink steps. Never a rainbow. */
const SERIES = ['var(--lt-accent)', 'var(--lt-ink-2)', 'var(--lt-ink-4)', 'var(--lt-surface-3)'] as const;
const seriesColor = (i: number, own?: string) => own ?? SERIES[i % SERIES.length];

/** Draw-in on first view (900 ms ease-out); the glide of a crosshair, highlight or tooltip (600 / 40); data changes (500 / 36); digits (520 / 40). */
const DRAW = { duration: 0.9, ease: [0.22, 1, 0.36, 1] } as const;
const GLIDE = { type: 'spring', stiffness: 600, damping: 40 } as const;
const SPRING = { type: 'spring', stiffness: 500, damping: 36 } as const;
const ROLL = { type: 'spring', stiffness: 520, damping: 40 } as const;
const NOW = { duration: 0 } as const;

/** The element's inner size, kept current by a ResizeObserver; 0 until it is measured. Charts lay out in real pixels. */
function useSize<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize((was) => (was.w === el.clientWidth && was.h === el.clientHeight ? was : { w: el.clientWidth, h: el.clientHeight }));
    read();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(read);
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);
  return [ref, size] as const;
}

/** True once the element has been on screen: a chart draws in the first time it is seen and never again. */
function useSeen(ref: RefObject<Element | null>) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (seen || !el) return;
    if (typeof IntersectionObserver === 'undefined') { setSeen(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, seen]);
  return seen;
}

/** True in a render where the size changed: geometry then jumps to the new layout instead of springing after it. */
function useResized(w: number, h: number) {
  const was = useRef({ w, h });
  const changed = was.current.w !== w || was.current.h !== h;
  useEffect(() => { was.current = { w, h }; });
  return changed;
}
// ── end of the chart family ──

// ── Chart highlight (identical in line-chart, bar-chart, donut-chart and activity-heatmap) ──
function useControlled<T>(value: T | undefined, fallback: T, onChange?: (v: T) => void) {
  const [inner, setInner] = useState(fallback);
  const current = value === undefined ? inner : value;
  const set = useCallback((v: T) => { if (value === undefined) setInner(v); onChange?.(v); }, [value, onChange]);
  return [current, set] as const;
}

/** A highlight set by touch stays after the finger lifts; a press outside the plot clears it. */
function useOutsidePress(ref: RefObject<Element | null>, on: boolean, clear: () => void) {
  const live = useRef(clear);
  live.current = clear;
  useEffect(() => {
    if (!on) return;
    const down = (e: PointerEvent) => { if (e.isTrusted && !ref.current?.contains(e.target as Node)) live.current(); };
    document.addEventListener('pointerdown', down, true);
    return () => document.removeEventListener('pointerdown', down, true);
  }, [ref, on]);
}

/** The plot is one tab stop: 2 px `--lt-focus` ring at 4 px offset, the family focus ring. */
const PLOT_FOCUS = 'outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--lt-focus)';
// ── end of the chart highlight ──

// ── Rolling number (identical in number-field, badge, donut-chart and metric-card) ──
/**
 * Each digit is a 0-9 column that springs to its value (520 / 40). Digits are keyed by place from the right, so
 * 9 -> 10 grows on the left while the ones column rolls. Screen readers get the plain text.
 */
export function RollingNumber({ text, reduced = false, className }: { text: string; reduced?: boolean; className?: string }) {
  const chars = Array.from(text);
  let left = chars.filter((c) => /\d/.test(c)).length;
  const seen: Record<string, number> = {};
  const toks = chars.map((c) => (/\d/.test(c) ? { key: `#${--left}`, d: +c, c } : { key: `${c}${(seen[c] = (seen[c] ?? 0) + 1)}`, d: -1, c }));
  return (
    <span className={cx('inline-flex items-center tabular-nums', className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden className="inline-flex items-center" style={{ height: '1.3em', lineHeight: '1.3em' }}>
        <AnimatePresence initial={false}>
          {toks.map((t) =>
            t.d < 0 ? (
              <motion.span key={t.key} className="block whitespace-pre" initial={{ width: 0, opacity: 0 }} animate={{ width: 'auto', opacity: 1 }} exit={{ width: 0, opacity: 0 }} transition={{ duration: reduced ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}>
                {t.c}
              </motion.span>
            ) : (
              <motion.span key={t.key} className="relative block overflow-hidden" initial={{ width: 0, opacity: 0 }} animate={{ width: 'auto', opacity: 1 }} exit={{ width: 0, opacity: 0 }} transition={{ duration: reduced ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }} style={{ height: '1.3em' }}>
                <motion.span className="flex flex-col" animate={{ y: `${-t.d * 10}%` }} initial={false} transition={reduced ? { duration: 0 } : ROLL}>
                  {Array.from({ length: 10 }, (_, k) => (
                    <span key={k} className="block text-center" style={{ height: '1.3em', lineHeight: '1.3em' }}>{k}</span>
                  ))}
                </motion.span>
              </motion.span>
            ),
          )}
        </AnimatePresence>
      </span>
    </span>
  );
}
// ── end of the rolling number ──

export interface DonutDatum {
  name: string;
  /** Zero or more. */
  value: number;
  /** Any CSS colour. Default: the accent for the first segment, then ink steps. */
  color?: string;
}

export interface DonutChartProps extends Omit<ComponentProps<'div'>, 'children'> {
  data: DonutDatum[];
  /** Diameter in px; the ring shrinks to the container when that is narrower. Default 200. */
  size?: number;
  /** Width of the ring in px. Default 22. */
  thickness?: number;
  /** Under the centre total: "Invoices". Hidden on rings under 120 px. */
  caption?: ReactNode;
  /** Formats the centre value and the legend values. Default: grouped digits. */
  formatValue?: (value: number) => string;
  /** Show the legend beside the ring (under it in a narrow container). Default true. Without it the list is still read by screen readers. */
  legend?: boolean;
  /** The lifted segment (index into `data`), or null. */
  activeIndex?: number | null;
  defaultActiveIndex?: number | null;
  onActiveIndexChange?: (index: number | null) => void;
  /** Accessible name of the chart. Default "Donut chart". */
  label?: string;
}

const LIFT = 5; // px a highlighted segment moves out of the ring

const share = (v: number, total: number) => { const p = total ? (v / total) * 100 : 0; return `${p >= 10 || p === 0 ? Math.round(p) : p.toFixed(1)}%`; };

export function DonutChart({
  data, size = 200, thickness = 22, caption, formatValue = (v) => v.toLocaleString('en-US', { maximumFractionDigits: 2 }), legend = true,
  activeIndex, defaultActiveIndex = null, onActiveIndexChange, label = 'Donut chart', className, ref, ...rest
}: DonutChartProps) {
  const reduced = !!useReducedMotion();
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [root, box] = useSize<HTMLDivElement>();
  const seen = useSeen(root);
  const [active, setActiveRaw] = useControlled<number | null>(activeIndex, defaultActiveIndex, onActiveIndexChange);
  const setActive = (i: number | null) => { if (i !== active) setActiveRaw(i); };
  useOutsidePress(root, active != null, () => setActive(null));

  const n = data.length;
  const values = data.map((d) => Math.max(0, +d.value || 0));
  const total = values.reduce((a, b) => a + b, 0);
  const D = box.w > 0 ? Math.min(size, box.w) : size;
  const resized = useResized(D, thickness);
  const c = D / 2, r = Math.max(1, (D - thickness) / 2 - LIFT), C = 2 * Math.PI * r;
  const gap = values.filter((v) => v > 0).length > 1 ? 2 : 0;
  const at = active != null && active >= 0 && active < n ? active : null;
  let run = 0;
  const segs = values.map((v, i) => {
    const from = total ? run / total : 0, f = total ? v / total : 0;
    run += v;
    const mid = (from + f / 2) * 2 * Math.PI - Math.PI / 2;
    return { i, from, f, len: Math.max(0, f * C - gap), dx: Math.cos(mid) * LIFT, dy: Math.sin(mid) * LIFT, color: seriesColor(i, data[i].color) };
  });

  const pick = (e: ReactPointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - b.left - c, y = e.clientY - b.top - c;
    if (!total || Math.abs(Math.hypot(x, y) - r) > thickness / 2 + LIFT + 2) { if (e.pointerType === 'mouse' || e.type === 'pointerdown') setActive(null); return; }
    const turn = ((Math.atan2(y, x) + Math.PI / 2) / (2 * Math.PI) + 1) % 1;
    const hit = segs.find((s) => s.f > 0 && turn >= s.from && turn < s.from + s.f);
    setActive(hit ? hit.i : null);
  };
  const keyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!n) return;
    const to = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? (at == null ? 0 : (at + 1) % n)
      : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? (at == null ? n - 1 : (at - 1 + n) % n)
      : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : e.key === 'Escape' ? null : undefined;
    if (to === undefined) return;
    e.preventDefault();
    setActive(to);
  };

  const move = reduced || resized ? NOW : SPRING;
  const big = D >= 180, small = D < 120;
  const hole = D - 2 * thickness - 2 * LIFT - 12;
  return (
    <div
      data-slot="donut-chart"
      {...rest}
      ref={(el) => { root.current = el; if (typeof ref === 'function') ref(el); else if (ref) ref.current = el; }}
      className={cx('@container w-full min-w-0 font-[inherit] text-(--lt-ink)', className)}
    >
      <div className="flex flex-col items-center gap-5 @[440px]:flex-row @[440px]:gap-8">
        <div
          role="group"
          aria-roledescription="chart"
          aria-label={`${label}. Use the arrow keys to move between segments.`}
          tabIndex={0}
          data-slot="chart-plot"
          className={cx('relative shrink-0 touch-pan-y rounded-full select-none', PLOT_FOCUS)}
          style={{ width: D, height: D }}
          onPointerMove={pick}
          onPointerDown={pick}
          onPointerLeave={(e) => { if (e.pointerType === 'mouse') setActive(null); }}
          onKeyDown={keyDown}
          onFocus={(e) => { if (at == null && n && e.currentTarget.matches(':focus-visible')) setActive(0); }}
          onBlur={() => setActive(null)}
        >
          <svg width={D} height={D} viewBox={`0 0 ${D} ${D}`} aria-hidden className="block overflow-visible">
            <defs>
              <mask id={`${id}m`} maskUnits="userSpaceOnUse" x={-LIFT} y={-LIFT} width={D + 2 * LIFT} height={D + 2 * LIFT}>
                <motion.circle cx={c} cy={c} r={r} fill="none" stroke="white" strokeWidth={thickness + 2 * LIFT + 2} transform={`rotate(-90 ${c} ${c})`} initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: seen || reduced ? 1 : 0 }} transition={reduced ? NOW : DRAW} />
              </mask>
            </defs>
            <g mask={`url(#${id}m)`}>
              {total === 0 && <circle cx={c} cy={c} r={r} fill="none" strokeWidth={thickness} style={{ stroke: 'var(--lt-surface-2)' }} />}
              {segs.map((s) => s.f > 0 && (
                <motion.g key={s.i} initial={false} animate={{ x: at === s.i ? s.dx : 0, y: at === s.i ? s.dy : 0, opacity: at != null && at !== s.i ? 0.4 : 1 }} transition={reduced ? NOW : { ...SPRING, opacity: { duration: 0.15 } }}>
                  <motion.circle
                    cx={c} cy={c} r={r} fill="none" strokeWidth={thickness} transform={`rotate(-90 ${c} ${c})`}
                    initial={false}
                    animate={{ strokeDasharray: `${s.len.toFixed(2)} ${(C - s.len).toFixed(2)}`, strokeDashoffset: -(s.from * C + gap / 2) }}
                    transition={move}
                    style={{ stroke: s.color }}
                  />
                </motion.g>
              ))}
            </g>
          </svg>
          <div data-slot="donut-centre" className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <RollingNumber text={formatValue(at != null ? values[at] : total)} reduced={reduced} className={cx('font-semibold tracking-[-0.04em]', big ? 'text-[28px]' : small ? 'text-[15px] tracking-[-0.02em]' : 'text-[20px]')} />
            {!small && (at != null || caption != null) && (
              <motion.span key={at ?? 'total'} aria-hidden={at != null} className="truncate text-[13px] leading-5 text-(--lt-ink-3)" style={{ maxWidth: hole }} initial={reduced ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18, ease: DRAW.ease }}>
                {at != null ? `${data[at].name} · ${share(values[at], total)}` : caption}
              </motion.span>
            )}
          </div>
        </div>
        <ul data-slot="chart-legend" aria-label={label} className={legend ? 'm-0 w-full min-w-0 flex-1 list-none p-0 @[440px]:max-w-[300px]' : 'sr-only'}>
          {data.map((d, i) => (
            <li
              key={i}
              data-active={at === i ? '' : undefined}
              className={cx('-mx-2 flex h-9 items-center gap-2.5 rounded-[calc(var(--lt-radius)*0.6)] px-2 text-[14px] leading-5 transition-[background-color,opacity] duration-150 ease-(--lt-ease-out)', at === i && 'bg-(--lt-surface-2)', at != null && at !== i && 'opacity-60')}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') setActive(i); }}
              onPointerLeave={(e) => { if (e.pointerType === 'mouse') setActive(null); }}
              onPointerDown={() => setActive(i)}
            >
              <span aria-hidden className="size-2 shrink-0 rounded-[2px] shadow-[inset_0_0_0_1px_var(--lt-line)]" style={{ background: segs[i].color }} />
              <span className="min-w-0 flex-1 truncate text-(--lt-ink-2)">{d.name}</span>
              <span className="font-medium tabular-nums">{formatValue(values[i])}</span>
              <span className="w-11 text-right text-[13px] text-(--lt-ink-3) tabular-nums">{share(values[i], total)}</span>
            </li>
          ))}
        </ul>
      </div>
      <span className="sr-only" aria-live="polite">{at != null ? `${data[at].name}: ${formatValue(values[at])}, ${share(values[at], total)}` : ''}</span>
    </div>
  );
}

export default DonutChart;
