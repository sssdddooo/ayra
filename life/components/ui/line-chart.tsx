'use client';
/*
 * Line chart. unstill core library, authored by unstill (Craftwork).
 * Deps: react, motion. No chart library: SVG paths laid out in real pixels from the container's width.
 * One or more series over a shared x axis, with round-step gridlines, a crosshair that glides from point to point and
 * a tooltip that follows it. The lines wipe in the first time the chart is seen. Arrow keys move the crosshair; a
 * hidden table carries the data for screen readers.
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

// ── Chart tooltip (identical in line-chart, bar-chart and activity-heatmap) ──
interface ChartTipProps {
  /** The anchor point inside the plot, in px. */
  x: number;
  y: number;
  /** The plot's size: the tooltip stays inside its width. */
  width: number;
  height: number;
  /** `top`: centred above the anchor, beside it when there is no room. `side`: beside the anchor, flipped at the edge. */
  side?: 'top' | 'side';
  /** Gap to the anchor. Default 10. */
  gap?: number;
  /** How far the tooltip may rise above the plot before it moves beside the anchor. Default 0. */
  rise?: number;
  reduced: boolean;
  children: ReactNode;
}

/**
 * The look of the core Tooltip (ink panel, 12 px / 500, padding 4 x 8), drawn inside the plot. It fades in 150 ms where
 * it first shows and then glides to each new anchor on 600 / 40. It is `aria-hidden`: a live region speaks the value.
 */
function ChartTip({ x, y, width, height, side = 'top', gap = 10, rise = 0, reduced, children }: ChartTipProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const placed = useRef(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const w = el.offsetWidth, h = el.offsetHeight;
    setBox((was) => (was && was.w === w && was.h === h ? was : { w, h }));
  }, [children, width, height]);
  useEffect(() => { if (box) placed.current = true; }, [box]);
  const fit = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));
  let left = 0, top = 0;
  if (box) {
    if (side === 'top' && y - box.h - gap >= -rise) {
      left = fit(x - box.w / 2, 0, width - box.w);
      top = y - box.h - gap;
    } else {
      left = x + gap + box.w > width ? x - gap - box.w : x + gap;
      left = fit(left, 0, width - box.w);
      top = fit(y - box.h / 2, 0, height - box.h);
    }
  }
  const fade = { duration: reduced ? 0.08 : 0.15 };
  return (
    <motion.div
      ref={ref}
      aria-hidden
      data-slot="chart-tooltip"
      className="pointer-events-none absolute top-0 left-0 z-10 flex w-max flex-col gap-0.5 rounded-[calc(var(--lt-radius)*0.8)] bg-(--lt-ink) px-2 py-1 text-[12px] leading-4 font-medium whitespace-nowrap text-(--lt-bg) tabular-nums shadow-[0_2px_8px_-2px_rgb(0_0_0/0.3)]"
      style={{ visibility: box ? 'visible' : 'hidden' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, x: Math.round(left), y: Math.round(top) }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      transition={reduced || !placed.current ? { duration: 0, opacity: fade } : { ...GLIDE, opacity: fade }}
    >
      {children}
    </motion.div>
  );
}

/** A series mark inside the tooltip: the series colour with a faint ring, so an ink-coloured series still shows on the ink panel. */
function TipMark({ color }: { color: string }) {
  return <span className="size-1.5 shrink-0 rounded-full shadow-[0_0_0_1.5px_color-mix(in_srgb,var(--lt-bg)_55%,transparent)]" style={{ background: color }} />;
}
// ── end of the chart tooltip ──

// ── Chart axis (identical in line-chart and bar-chart) ──
/** A value axis with round steps (1, 2, 2.5, 5 x 10^n) that covers lo..hi in about `count` steps. */
function niceScale(lo: number, hi: number, count: number) {
  if (!(hi > lo)) hi = lo + 1;
  const raw = (hi - lo) / Math.max(1, count);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].find((m) => m * mag >= raw - 1e-9) ?? 10) * mag;
  const min = Math.floor(lo / step + 1e-9) * step, max = Math.ceil(hi / step - 1e-9) * step;
  const ticks: number[] = [];
  for (let v = min; v <= max + step / 2; v += step) ticks.push(+v.toFixed(10));
  return { min, max, ticks };
}

const defaultFormat = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 2 });

/** The table a screen reader gets in place of the drawing. It sits in an `sr-only` box: a table itself ignores a 1 px width. */
function DataTable({ caption, head, rows }: { caption: string; head: string[]; rows: string[][] }) {
  return (
    <div className="sr-only">
      <table>
        <caption>{caption}</caption>
        <thead><tr>{head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}</tr>)}</tbody>
      </table>
    </div>
  );
}

/** Legend above a chart with more than one series: a 8 px mark and the name, 13 px `--lt-ink-2`. */
function Legend({ items }: { items: Array<{ name: string; color: string }> }) {
  return (
    <ul data-slot="chart-legend" className="m-0 flex list-none flex-wrap items-center gap-x-4 gap-y-1 p-0 text-[13px] leading-5 text-(--lt-ink-2)">
      {items.map((it, i) => (
        <li key={i} className="flex items-center gap-1.5">
          <span aria-hidden className="size-2 shrink-0 rounded-[2px] shadow-[inset_0_0_0_1px_var(--lt-line)]" style={{ background: it.color }} />
          {it.name}
        </li>
      ))}
    </ul>
  );
}
// ── end of the chart axis ──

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

export interface LineSeries {
  name: string;
  /** One value per label, oldest first. */
  data: number[];
  /** Any CSS colour. Default: the accent for the first series, then ink steps. */
  color?: string;
  /** A dashed line: a target, a forecast, last year. */
  dashed?: boolean;
}

export interface LineChartProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The x axis: one label per point. Labels that do not fit are thinned out. */
  labels: string[];
  series: LineSeries[];
  /** Height of the plot in px (the axis labels and the legend come on top). Default 240. */
  height?: number;
  /** Formats values in the tooltip, the table and, unless `formatTick` is set, the axis. */
  formatValue?: (value: number) => string;
  formatTick?: (value: number) => string;
  /** About how many steps the value axis has. Default 4. */
  ticks?: number;
  /** Fix the value range; by default it is rounded out from the data. */
  min?: number;
  max?: number;
  /** A soft fill under the first series. Default true. */
  area?: boolean;
  /** `smooth` (default): a monotone curve that never overshoots a value. `linear`: straight segments. */
  curve?: 'smooth' | 'linear';
  /** Show the legend. Default: only with more than one series. */
  legend?: boolean;
  /** The highlighted point (index into `labels`), or null. */
  activeIndex?: number | null;
  defaultActiveIndex?: number | null;
  onActiveIndexChange?: (index: number | null) => void;
  /** Accessible name of the chart, also the caption of the hidden table. Default "Line chart". */
  label?: string;
}

export function LineChart({
  labels, series, height = 240, formatValue = defaultFormat, formatTick, ticks = 4, min, max, area = true, curve = 'smooth', legend,
  activeIndex, defaultActiveIndex = null, onActiveIndexChange, label = 'Line chart', className, ref, ...rest
}: LineChartProps) {
  const reduced = !!useReducedMotion();
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const root = useRef<HTMLDivElement | null>(null);
  const seen = useSeen(root);
  const [plot, size] = useSize<HTMLDivElement>();
  const W = size.w, H = height;
  const resized = useResized(W, H);
  const [active, setActiveRaw] = useControlled<number | null>(activeIndex, defaultActiveIndex, onActiveIndexChange);
  const setActive = (i: number | null) => { if (i !== active) setActiveRaw(i); };
  useOutsidePress(plot, active != null, () => setActive(null));

  const n = labels.length;
  const all = series.flatMap((s) => s.data).filter((v) => Number.isFinite(v));
  const scale = niceScale(min ?? (all.length ? Math.min(...all) : 0), max ?? (all.length ? Math.max(...all) : 1), ticks);
  const X = (i: number) => (n <= 1 ? W / 2 : (i / (n - 1)) * W);
  const Y = (v: number) => (1 - (v - scale.min) / (scale.max - scale.min)) * H;
  const tick = formatTick ?? formatValue;
  const colors = series.map((s, i) => seriesColor(i, s.color));
  const at = active != null && active >= 0 && active < n ? active : null;

  // x labels: as many as fit, evenly spaced from the first
  const labelW = Math.max(...labels.map((l) => l.length), 1) * 7 + 20;
  const every = W > 0 ? Math.max(1, Math.ceil((n - 1) / Math.max(1, Math.floor(W / labelW) - 1))) : n;

  const pick = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!n) return;
    const r = e.currentTarget.getBoundingClientRect();
    setActive(Math.min(n - 1, Math.max(0, n <= 1 ? 0 : Math.round(((e.clientX - r.left) / r.width) * (n - 1)))));
  };
  const keyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!n) return;
    const to = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? (at == null ? n - 1 : Math.min(n - 1, at + 1))
      : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? (at == null ? n - 1 : Math.max(0, at - 1))
      : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : e.key === 'Escape' ? null : undefined;
    if (to === undefined) return;
    e.preventDefault();
    setActive(to);
  };

  const move = reduced || resized ? NOW : SPRING;
  const glide = reduced || resized ? { duration: 0, opacity: { duration: 0.1 } } : { ...GLIDE, opacity: { duration: 0.15 } };
  const showLegend = legend ?? series.length > 1;

  return (
    <div
      data-slot="line-chart"
      {...rest}
      ref={(el) => { root.current = el; if (typeof ref === 'function') ref(el); else if (ref) ref.current = el; }}
      className={cx('flex w-full min-w-0 flex-col gap-3 font-[inherit] text-(--lt-ink)', className)}
    >
      {showLegend && <Legend items={series.map((s, i) => ({ name: s.name, color: colors[i] }))} />}
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5">
        <div aria-hidden data-slot="chart-y-axis" className="grid text-[12px] leading-4 text-(--lt-ink-3) tabular-nums" style={{ height: H }}>
          {scale.ticks.map((t) => (
            <span key={t} className="[grid-area:1/1] self-start justify-self-end whitespace-nowrap" style={{ transform: `translateY(${Math.round(Y(t)) - 8}px)` }}>{tick(t)}</span>
          ))}
        </div>
        <div
          ref={plot}
          role="group"
          aria-roledescription="chart"
          aria-label={`${label}. Use the arrow keys to move between points.`}
          tabIndex={0}
          data-slot="chart-plot"
          className={cx('relative min-w-0 touch-pan-y rounded-[2px] select-none', PLOT_FOCUS)}
          style={{ height: H }}
          onPointerMove={pick}
          onPointerDown={pick}
          onPointerLeave={(e) => { if (e.pointerType === 'mouse') setActive(null); }}
          onKeyDown={keyDown}
          onFocus={(e) => { if (at == null && n && e.currentTarget.matches(':focus-visible')) setActive(n - 1); }}
          onBlur={() => setActive(null)}
        >
          {scale.ticks.map((t) => (
            <span key={t} aria-hidden className={cx('pointer-events-none absolute inset-x-0 h-px', t === scale.min ? 'bg-(--lt-line-2)' : 'bg-(--lt-line)')} style={{ top: Math.round(Y(t)) }} />
          ))}
          {W > 0 && (
            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden className="pointer-events-none absolute inset-0 block overflow-visible">
              <defs>
                <clipPath id={`${id}c`}>
                  <motion.rect x={-6} y={-6} height={H + 12} initial={reduced ? false : { width: 0 }} animate={{ width: seen || reduced ? W + 12 : 0 }} transition={reduced || resized ? NOW : DRAW} />
                </clipPath>
                <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" style={{ stopColor: colors[0], stopOpacity: 0.1 }} />
                  <stop offset="1" style={{ stopColor: colors[0], stopOpacity: 0 }} />
                </linearGradient>
              </defs>
              <g clipPath={`url(#${id}c)`}>
                {/* later series first, so the first series is drawn on top */}
                {series.map((s, si) => ({ s, si })).reverse().map(({ s, si }) => {
                  const pts = s.data.slice(0, n).map((v, i) => [X(i), Y(v)] as [number, number]);
                  if (!pts.length) return null;
                  const d = linePath(pts, curve === 'smooth');
                  return (
                    // keyed by length: a line morphs only into a line with the same number of points
                    <g key={`${si}-${pts.length}`}>
                      {area && si === 0 && <motion.path initial={false} animate={{ d: `${d}L${+pts[pts.length - 1][0].toFixed(2)},${H}L${+pts[0][0].toFixed(2)},${H}Z` }} transition={move} fill={`url(#${id}g)`} />}
                      <motion.path initial={false} animate={{ d }} transition={move} fill="none" strokeWidth={si === 0 ? 2 : 1.5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={s.dashed ? '3 5' : undefined} style={{ stroke: colors[si] }} />
                    </g>
                  );
                })}
              </g>
            </svg>
          )}
          <AnimatePresence>
            {at != null && W > 0 && (
              <motion.span key="crosshair" aria-hidden data-slot="chart-crosshair" className="pointer-events-none absolute top-0 left-0 w-px bg-(--lt-ink-4)" style={{ height: H }} initial={{ opacity: 0, x: Math.round(X(at)) }} animate={{ opacity: 1, x: Math.round(X(at)) }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={glide} />
            )}
            {at != null && W > 0 && series.map((s, si) => Number.isFinite(s.data[at]) && (
              <motion.span key={`dot${si}`} aria-hidden className="pointer-events-none absolute top-0 left-0 -mt-[4.5px] -ml-[4px] size-[9px] rounded-full shadow-[0_0_0_2px_var(--lt-bg)]" style={{ background: colors[si] }} initial={{ opacity: 0, x: X(at), y: Y(s.data[at]) }} animate={{ opacity: 1, x: X(at), y: Y(s.data[at]) }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={glide} />
            ))}
            {at != null && W > 0 && (
              <ChartTip key="tip" x={X(at)} y={Y(series[0]?.data[at] ?? scale.min)} width={W} height={H} side="side" gap={14} reduced={reduced}>
                <span className="opacity-60">{labels[at]}</span>
                {series.map((s, si) => Number.isFinite(s.data[at]) && (
                  <span key={si} className="flex items-center gap-1.5">
                    {series.length > 1 && <TipMark color={colors[si]} />}
                    {series.length > 1 && <span className="mr-2 opacity-80">{s.name}</span>}
                    <span className="ml-auto">{formatValue(s.data[at])}</span>
                  </span>
                ))}
              </ChartTip>
            )}
          </AnimatePresence>
        </div>
        <span />
        <div aria-hidden data-slot="chart-x-axis" className="relative h-6 text-[12px] leading-4 text-(--lt-ink-3) tabular-nums">
          {W > 0 && labels.map((l, i) => {
            if (i % every !== 0) return null;
            const edge = i === 0 ? 'start' : X(i) + labelW / 2 > W ? 'end' : 'mid';
            if (edge === 'end' && i !== n - 1) return null;
            return (
              <span key={i} className="absolute top-2 whitespace-nowrap" style={edge === 'end' ? { right: 0 } : { left: X(i), transform: edge === 'mid' ? 'translateX(-50%)' : undefined }}>{l}</span>
            );
          })}
        </div>
      </div>
      <span className="sr-only" aria-live="polite">
        {at != null ? `${labels[at]}: ${series.map((s) => `${series.length > 1 ? `${s.name} ` : ''}${Number.isFinite(s.data[at]) ? formatValue(s.data[at]) : 'no value'}`).join(', ')}` : ''}
      </span>
      <DataTable caption={label} head={['', ...series.map((s) => s.name)]} rows={labels.map((l, i) => [l, ...series.map((s) => (Number.isFinite(s.data[i]) ? formatValue(s.data[i]) : ''))])} />
    </div>
  );
}

export default LineChart;
