'use client';
/*
 * Activity heatmap. unstill core library, authored by unstill (Craftwork).
 * Deps: react, motion.
 * A year of days as a grid of weeks. Each day takes one of five steps from `--lt-surface-2` to `--lt-accent`. The
 * grid fades in week by week the first time it is seen. Hovering a day moves one ring to it and a tooltip glides
 * along. In a narrow container it keeps the cell size and shows the most recent weeks that fit. Arrow keys walk the
 * days; a hidden summary carries the totals for screen readers.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react';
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

export interface HeatmapDay {
  /** A day as `YYYY-MM-DD` (local time) or a Date. */
  date: string | Date;
  count: number;
}

export interface ActivityHeatmapProps extends Omit<ComponentProps<'div'>, 'children'> {
  data: HeatmapDay[];
  /** The last day shown. Default: today. */
  to?: string | Date;
  /** How many weeks back. Default 53, a year. A narrow container shows the most recent weeks that fit. */
  weeks?: number;
  /** First day of the week: 1 Monday (default) or 0 Sunday. */
  weekStart?: 0 | 1;
  /** The count that reaches the darkest step. Default: the highest count in the data. */
  max?: number;
  /** Cell size in px at most; cells shrink to 9 px before weeks are dropped. Default 12. */
  cellSize?: number;
  /** "14 deploys" in the tooltip and the summary. Default: "14 events". */
  formatCount?: (count: number) => string;
  /** The date in the tooltip. Default: "Tue, Mar 3". */
  formatDate?: (date: Date) => string;
  /** Month and weekday names. Default `en-US`. */
  locale?: string;
  /** Text on the left of the legend row: "2,481 deploys in the last year". */
  summary?: ReactNode;
  /** Show the Less / More legend. Default true. */
  legend?: boolean;
  /** The highlighted day as `YYYY-MM-DD`, or null. */
  activeDate?: string | null;
  defaultActiveDate?: string | null;
  onActiveDateChange?: (date: string | null) => void;
  /** Accessible name. Default "Activity". */
  label?: string;
  /** Legend words. Default "Less" / "More". */
  lessLabel?: string;
  moreLabel?: string;
}

/** Five steps from the well to the accent. Customize restyles them through `--lt-accent`. */
const STEPS = [
  'var(--lt-surface-2)',
  'color-mix(in srgb, var(--lt-accent) 22%, var(--lt-surface-2))',
  'color-mix(in srgb, var(--lt-accent) 45%, var(--lt-surface-2))',
  'color-mix(in srgb, var(--lt-accent) 70%, var(--lt-surface-2))',
  'var(--lt-accent)',
] as const;
const GAP = 3, MIN_CELL = 9, AXIS = 34; // AXIS: the weekday column and its gap

const toDay = (d: string | Date) => {
  if (d instanceof Date) return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const [y, m, day] = d.split('-').map(Number);
  return new Date(y, (m || 1) - 1, day || 1);
};
const keyOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export function ActivityHeatmap({
  data, to, weeks = 53, weekStart = 1, max, cellSize = 12, formatCount = (n) => `${n.toLocaleString('en-US')} ${n === 1 ? 'event' : 'events'}`, formatDate, locale = 'en-US',
  summary, legend = true, activeDate, defaultActiveDate = null, onActiveDateChange, label = 'Activity', lessLabel = 'Less', moreLabel = 'More', className, ref, ...rest
}: ActivityHeatmapProps) {
  const reduced = !!useReducedMotion();
  const [root, size] = useSize<HTMLDivElement>();
  const seen = useSeen(root);
  const grid = useRef<HTMLDivElement | null>(null);
  const [active, setActiveRaw] = useControlled<string | null>(activeDate, defaultActiveDate, onActiveDateChange);
  const setActive = (k: string | null) => { if (k !== active) setActiveRaw(k); };
  useOutsidePress(grid, active != null, () => setActive(null));

  const toKey = to == null ? null : keyOf(toDay(to));
  const model = useMemo(() => {
    const end = toKey ? toDay(toKey) : toDay(new Date());
    const start = addDays(end, -((end.getDay() - weekStart + 7) % 7) - (weeks - 1) * 7);
    const counts = new Map<string, number>();
    for (const d of data) { const k = keyOf(toDay(d.date)); counts.set(k, (counts.get(k) ?? 0) + (+d.count || 0)); }
    const days: Array<{ key: string; date: Date; count: number; col: number; row: number } | null> = [];
    for (let i = 0; i < weeks * 7; i++) {
      const date = addDays(start, i);
      days.push(date > end ? null : { key: keyOf(date), date, count: counts.get(keyOf(date)) ?? 0, col: Math.floor(i / 7), row: i % 7 });
    }
    return { days, top: Math.max(0, ...days.map((d) => d?.count ?? 0)) };
  }, [data, toKey, weeks, weekStart]);

  // cells keep a readable size: shrink to 9 px first, then show only the most recent weeks that fit
  const room = Math.max(0, size.w - AXIS);
  const shown = size.w > 0 ? Math.max(1, Math.min(weeks, Math.floor((room + GAP) / (MIN_CELL + GAP)))) : weeks;
  const cell = size.w > 0 ? Math.max(MIN_CELL, Math.min(cellSize, Math.floor((room + GAP) / shown) - GAP)) : cellSize;
  const step = cell + GAP, first = weeks - shown;
  const gridW = shown * step - GAP, gridH = 7 * step - GAP;
  const resized = useResized(gridW, gridH);
  const visible = model.days.filter((d) => d && d.col >= first) as Array<NonNullable<(typeof model.days)[number]>>;
  const top = max ?? model.top;
  const level = (count: number) => (count <= 0 || top <= 0 ? 0 : Math.min(4, Math.max(1, Math.ceil((count / top) * 4))));
  const at = active ? visible.find((d) => d.key === active) ?? null : null;
  const dateText = formatDate ?? ((d: Date) => d.toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric' }));

  // month names over the first week that starts in a new month; a name too close to the next one is dropped
  const months: Array<{ col: number; name: string }> = [];
  for (let c = first; c < weeks; c++) {
    const d = model.days[c * 7];
    const prev = c > first ? model.days[(c - 1) * 7] : null;
    if (d && (!prev || prev.date.getMonth() !== d.date.getMonth())) months.push({ col: c - first, name: d.date.toLocaleDateString(locale, { month: 'short' }) });
  }
  const monthLabels = months.filter((m, i) => (i === months.length - 1 || months[i + 1].col - m.col >= Math.ceil(30 / step)) && m.col * step + 26 <= gridW);
  const weekdays = [0, 1, 2, 3, 4, 5, 6].map((r) => new Date(2024, 0, 7 + ((r + weekStart) % 7)).toLocaleDateString(locale, { weekday: 'short' })); // 7 Jan 2024 is a Sunday
  const labelled = weekStart === 1 ? [0, 2, 4] : [1, 3, 5];

  const pick = (e: ReactPointerEvent<HTMLDivElement>) => {
    const k = (e.target as HTMLElement).closest?.('[data-day]')?.getAttribute('data-day');
    if (k) setActive(k);
  };
  const keyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!visible.length) return;
    const last = visible.length - 1, i = at ? visible.indexOf(at) : -1;
    const to = e.key === 'ArrowRight' ? (i < 0 ? last : Math.min(last, i + 7))
      : e.key === 'ArrowLeft' ? (i < 0 ? last : Math.max(0, i - 7))
      : e.key === 'ArrowDown' ? (i < 0 ? last : Math.min(last, i + 1))
      : e.key === 'ArrowUp' ? (i < 0 ? last : Math.max(0, i - 1))
      : e.key === 'Home' ? 0 : e.key === 'End' ? last : e.key === 'Escape' ? null : undefined;
    if (to === undefined) return;
    e.preventDefault();
    setActive(to == null ? null : visible[to].key);
  };

  const total = visible.reduce((s, d) => s + d.count, 0);
  const busiest = visible.reduce<(typeof visible)[number] | null>((b, d) => (!b || d.count > b.count ? d : b), null);
  const glide = reduced || resized ? { duration: 0, opacity: { duration: 0.1 } } : { ...GLIDE, opacity: { duration: 0.15 } };
  const radius = 'calc(var(--lt-radius) * 0.25)';

  return (
    <div
      data-slot="activity-heatmap"
      {...rest}
      ref={(el) => { root.current = el; if (typeof ref === 'function') ref(el); else if (ref) ref.current = el; }}
      className={cx('w-full min-w-0 font-[inherit] text-(--lt-ink)', className)}
    >
      <div className="flex w-fit max-w-full flex-col">
        <div aria-hidden data-slot="heatmap-months" className="relative h-5 text-[12px] leading-4 text-(--lt-ink-3)" style={{ marginLeft: AXIS, width: gridW }}>
          {monthLabels.map((m) => <span key={m.col} className="absolute top-0 whitespace-nowrap" style={{ left: m.col * step }}>{m.name}</span>)}
        </div>
        <div className="flex">
          <div aria-hidden data-slot="heatmap-weekdays" className="relative shrink-0 text-[12px] leading-4 text-(--lt-ink-3)" style={{ width: AXIS, height: gridH }}>
            {labelled.map((r) => <span key={r} className="absolute left-0 whitespace-nowrap" style={{ top: r * step + cell / 2 - 8 }}>{weekdays[r]}</span>)}
          </div>
          <div
            ref={grid}
            role="group"
            aria-roledescription="chart"
            aria-label={`${label}. Use the arrow keys to move between days.`}
            tabIndex={0}
            data-slot="chart-plot"
            className={cx('relative shrink-0 touch-pan-y rounded-[2px] select-none', PLOT_FOCUS)}
            style={{ width: gridW, height: gridH }}
            onPointerMove={pick}
            onPointerDown={pick}
            onPointerLeave={(e) => { if (e.pointerType === 'mouse') setActive(null); }}
            onKeyDown={keyDown}
            onFocus={(e) => { if (!at && visible.length && e.currentTarget.matches(':focus-visible')) setActive(visible[visible.length - 1].key); }}
            onBlur={() => setActive(null)}
          >
            {visible.map((d) => (
              <span
                key={d.key}
                aria-hidden
                data-day={d.key}
                data-level={level(d.count)}
                className="absolute"
                style={{
                  left: (d.col - first) * step, top: d.row * step, width: cell, height: cell, borderRadius: radius, background: STEPS[level(d.count)],
                  opacity: seen || reduced ? 1 : 0, transition: reduced ? undefined : `opacity 300ms cubic-bezier(0.22, 1, 0.36, 1) ${(d.col - first) * 10}ms`,
                }}
              />
            ))}
            <AnimatePresence>
              {at && (
                <motion.span
                  key="ring"
                  aria-hidden
                  data-slot="heatmap-ring"
                  className="pointer-events-none absolute top-0 left-0 shadow-[0_0_0_1.5px_var(--lt-bg),0_0_0_3px_var(--lt-ink)]"
                  style={{ width: cell, height: cell, borderRadius: radius }}
                  initial={{ opacity: 0, x: (at.col - first) * step, y: at.row * step }}
                  animate={{ opacity: 1, x: (at.col - first) * step, y: at.row * step }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  transition={glide}
                />
              )}
              {at && (
                <ChartTip key="tip" x={(at.col - first) * step + cell / 2} y={at.row * step} width={gridW} height={gridH} gap={8} rise={80} reduced={reduced}>
                  <span className="flex items-center gap-2"><span>{formatCount(at.count)}</span><span className="opacity-60">{dateText(at.date)}</span></span>
                </ChartTip>
              )}
            </AnimatePresence>
          </div>
        </div>
        {(legend || summary != null) && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5" style={{ paddingLeft: AXIS }}>
            <span data-slot="heatmap-summary" className="min-w-0 text-[13px] leading-5 text-(--lt-ink-3)">{summary}</span>
            {legend && (
              <span aria-hidden data-slot="heatmap-legend" className="ml-auto flex items-center gap-1.5 text-[12px] leading-4 text-(--lt-ink-3)">
                {lessLabel}
                <span className="flex" style={{ gap: GAP }}>
                  {STEPS.map((s, i) => <span key={i} style={{ width: cell, height: cell, borderRadius: radius, background: s }} />)}
                </span>
                {moreLabel}
              </span>
            )}
          </div>
        )}
      </div>
      <span className="sr-only" aria-live="polite">{at ? `${dateText(at.date)}: ${formatCount(at.count)}` : ''}</span>
      <p className="sr-only">
        {visible.length ? `${formatCount(total)} from ${dateText(visible[0].date)} to ${dateText(visible[visible.length - 1].date)}.` : 'No data.'}
        {busiest && busiest.count > 0 ? ` Busiest day: ${dateText(busiest.date)}, ${formatCount(busiest.count)}.` : ''}
      </p>
    </div>
  );
}

export default ActivityHeatmap;
