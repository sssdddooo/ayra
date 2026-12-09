'use client';
/*
 * Sparkline. unstill core library, authored by unstill (Craftwork).
 * Deps: react, motion.
 * A tiny trend, as a line or as bars, with the last point marked. It is sized in real pixels (96 x 28 by default, or
 * the width of its cell), wipes in the first time it is seen, and springs to new data when the numbers change.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type RefObject } from 'react';
import { motion, useReducedMotion } from 'motion/react';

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

// ── Chart line (identical in line-chart, sparkline and metric-card) ──
/** An SVG path through the points: straight segments, or a monotone cubic that never overshoots a value. */
function linePath(pts: Array<[number, number]>, smooth: boolean) {
  const f = (v: number) => +v.toFixed(2);
  if (!pts.length) return '';
  if (!smooth || pts.length < 3) return `M${pts.map(([x, y]) => `${f(x)},${f(y)}`).join('L')}`;
  const n = pts.length, dx: number[] = [], m: number[] = [], t: number[] = new Array(n);
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; m[i] = (pts[i + 1][1] - pts[i][1]) / (dx[i] || 1); }
  t[0] = m[0]; t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (2 * m[i - 1] * m[i]) / (m[i - 1] + m[i]);
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
  for (let i = 0; i < n - 1; i++) {
    const k = dx[i] / 3;
    d += `C${f(pts[i][0] + k)},${f(pts[i][1] + t[i] * k)},${f(pts[i + 1][0] - k)},${f(pts[i + 1][1] - t[i + 1] * k)},${f(pts[i + 1][0])},${f(pts[i + 1][1])}`;
  }
  return d;
}
// ── end of the chart line ──

// ── Sparkline core (identical in sparkline and metric-card) ──
interface SparkProps {
  data: number[];
  type: 'line' | 'bar';
  w: number;
  h: number;
  color: string;
  area: boolean;
  lastPoint: boolean;
  min?: number;
  max?: number;
  /** Seen on screen: the drawing wipes in from the left once. */
  seen: boolean;
  reduced: boolean;
}

/** The drawing itself, in real pixels. A change of data springs the line and the last point to their new place (500 / 36). */
function Spark({ data, type, w, h, color, area, lastPoint, min, max, seen, reduced }: SparkProps) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const resized = useResized(w, h);
  const n = data.length;
  if (!n || w <= 0 || h <= 0) return null;
  const bar = type === 'bar';
  const P = bar ? 0 : 3; // room for the last point and its ring
  const lo = min ?? (bar ? Math.min(0, ...data) : Math.min(...data));
  const hi = max ?? (bar ? Math.max(0, ...data) : Math.max(...data));
  const X = (i: number) => (n === 1 ? w / 2 : P + (i / (n - 1)) * (w - 2 * P));
  const Y = (v: number) => (hi === lo ? h / 2 : P + (1 - (v - lo) / (hi - lo)) * (h - 2 * P));
  const move = reduced || resized ? NOW : SPRING;
  const wipe = (
    <clipPath id={`${id}c`}>
      <motion.rect x={-4} y={-4} height={h + 8} initial={reduced ? false : { width: 0 }} animate={{ width: seen || reduced ? w + 8 : 0 }} transition={reduced || resized ? NOW : DRAW} />
    </clipPath>
  );
  if (bar) {
    const gap = n > 24 ? 1 : w / n > 16 ? 4 : 2, bw = Math.max(1, (w - gap * (n - 1)) / n), zero = Y(Math.min(Math.max(0, lo), hi));
    return (
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden className="block overflow-visible">
        <defs>{wipe}</defs>
        <g clipPath={`url(#${id}c)`}>
          {data.map((v, i) => {
            const y = Math.min(Y(v), zero), bh = Math.max(1, Math.abs(Y(v) - zero));
            return <motion.rect key={i} x={+(i * (bw + gap)).toFixed(2)} width={+bw.toFixed(2)} rx={Math.min(1.5, bw / 2)} initial={false} animate={{ y, height: bh }} transition={move} style={{ fill: lastPoint && i === n - 1 ? color : 'var(--lt-ink-4)' }} />;
          })}
        </g>
      </svg>
    );
  }
  const pts = data.map((v, i) => [X(i), Y(v)] as [number, number]);
  const d = linePath(pts, true);
  const last = pts[n - 1];
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden className="block overflow-visible">
      <defs>
        {wipe}
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: color, stopOpacity: 0.16 }} />
          <stop offset="1" style={{ stopColor: color, stopOpacity: 0 }} />
        </linearGradient>
      </defs>
      {/* keyed by length: a line morphs only into a line with the same number of points */}
      <g key={n} clipPath={`url(#${id}c)`}>
        {area && <motion.path initial={false} animate={{ d: `${d}L${+last[0].toFixed(2)},${h}L${+pts[0][0].toFixed(2)},${h}Z` }} transition={move} fill={`url(#${id}g)`} />}
        <motion.path initial={false} animate={{ d }} transition={move} fill="none" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" style={{ stroke: color }} />
      </g>
      {lastPoint && (
        <motion.circle
          r={2.5}
          strokeWidth={1.5}
          style={{ fill: color, stroke: 'var(--lt-bg)' }}
          initial={reduced ? false : { opacity: 0 }}
          animate={{ cx: last[0], cy: last[1], opacity: seen || reduced ? 1 : 0 }}
          transition={reduced || resized ? NOW : { ...SPRING, opacity: { duration: 0.2, delay: 0.65 } }}
        />
      )}
    </svg>
  );
}
// ── end of the sparkline core ──

export interface SparklineProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** The values, oldest first. */
  data: number[];
  /** `line` (default) or `bar`. */
  type?: 'line' | 'bar';
  /** Width in px, or `fill` to take the width of the parent (a table cell, a card). Default 96. */
  width?: number | 'fill';
  /** Height in px. Default 28. */
  height?: number;
  /** A soft fill under the line. */
  area?: boolean;
  /** Mark the last value: a dot on the line, the accent on the last bar. Default true. */
  lastPoint?: boolean;
  /** Any CSS colour. Default `var(--lt-accent)`. */
  color?: string;
  /** Fix the value range (several sparklines in one column then share a scale). */
  min?: number;
  max?: number;
  /** Formats the numbers in the generated accessible name. */
  formatValue?: (value: number) => string;
  /** Accessible name. Default: a sentence with the first, last, lowest and highest value. */
  label?: string;
}

export function Sparkline({ data, type = 'line', width = 96, height = 28, area = false, lastPoint = true, color, min, max, formatValue = (v) => v.toLocaleString('en-US', { maximumFractionDigits: 2 }), label, className, style, ref, ...rest }: SparklineProps) {
  const reduced = !!useReducedMotion();
  const [box, size] = useSize<HTMLSpanElement>();
  const seen = useSeen(box);
  const fill = width === 'fill';
  const w = fill ? size.w : width;
  const name = label ?? (data.length
    ? `Trend over ${data.length} points: from ${formatValue(data[0])} to ${formatValue(data[data.length - 1])}, low ${formatValue(Math.min(...data))}, high ${formatValue(Math.max(...data))}`
    : 'No data');
  return (
    <span
      role="img"
      aria-label={name}
      data-slot="sparkline"
      data-type={type}
      {...rest}
      ref={(el) => { box.current = el; if (typeof ref === 'function') ref(el); else if (ref) ref.current = el; }}
      className={cx('align-middle leading-none', fill ? 'block w-full min-w-0' : 'inline-block shrink-0', className)}
      style={{ ...style, width: fill ? undefined : width, height }}
    >
      <Spark data={data} type={type} w={w} h={height} color={color ?? seriesColor(0)} area={area} lastPoint={lastPoint} min={min} max={max} seen={seen} reduced={reduced} />
    </span>
  );
}

export default Sparkline;
