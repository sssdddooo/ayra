
import * as React from "react";
import { cn } from "@/lib/utils";

/* ==========================================================
   AYRA LIFE 3.0
   ARCHITECTURAL INTELLIGENCE
   Component System / Progress
   ========================================================== */

/* 01 — TYPES */

type ProgressVariant =
  | "linear"
  | "matrix"
  | "orbit"
  | "gauge";

type ProgressSize =
  | "sm"
  | "default"
  | "lg";

type ProgressProps = {
  value: number;
  className?: string;

  /* Existing API */
  over?: boolean;
  color?: string;
  tone?: string;

  /* AYRA 3.0 */
  variant?: ProgressVariant;
  size?: ProgressSize;
  showValue?: boolean;
  segments?: number;
  label?: string;
  animated?: boolean;
};

/* 02 — VISUAL CONFIGURATION */

const linearSizes = {
  sm: "h-1",
  default: "h-1.5",
  lg: "h-2.5",
} as const;

const matrixSizes = {
  sm: "h-3",
  default: "h-5",
  lg: "h-7",
} as const;

const circularSizes = {
  sm: "w-24",
  default: "w-36",
  lg: "w-48",
} as const;

const gaugeSizes = {
  sm: "w-40",
  default: "w-56",
  lg: "w-72",
} as const;

const overflowPattern =
  "repeating-linear-gradient(135deg,#f5f5f5 0 4px,#9a9a9a 4px 8px)";

/* 03 — VISUAL NORMALIZATION */

function normalizeProgress(value: number) {
  return Math.max(
    0,
    Math.min(
      100,
      Number.isFinite(value) ? value : 0
    )
  );
}

/* ==========================================================
   04 — PROGRESS COMPONENT
   ========================================================== */

function Progress({
  value,
  className,
  over = false,
  color,
  variant = "linear",
  size = "default",
  showValue = false,
  segments = 24,
  label = "Прогресс",
  animated = true,
}: ProgressProps) {
  const patternId = React.useId();

  const v = normalizeProgress(value);

  const percent = Math.round(v);

  const strokeColor =
    color || "var(--ink)";

  const progressText = over
    ? `${percent}% — перерасход`
    : `${percent}%`;

  const accessibility = {
    role: "progressbar",
    "aria-label": label,
    "aria-valuenow": percent,
    "aria-valuemin": 0,
    "aria-valuemax": 100,
    "aria-valuetext": progressText,
  };

  const widthMotion = animated
    ? "transition-[width] duration-[var(--dur-chart)] ease-[var(--ease-out)] motion-reduce:transition-none"
    : "";

  const strokeMotion = animated
    ? "transition-[stroke-dasharray] duration-[var(--dur-chart)] ease-[var(--ease-out)] motion-reduce:transition-none"
    : "";

  /* ========================================================
     05 — LINEAR
     Existing appearance and behavior preserved.
     ======================================================== */

  if (variant === "linear") {
    const track = (
      <div
        className={cn(
          "w-full overflow-hidden",
          "rounded-full bg-surface-2",
          linearSizes[size],
          !showValue && className
        )}
        {...(!showValue
          ? accessibility
          : { "aria-hidden": true })}
      >
        <div
          className={cn(
            "h-full rounded-full bg-ink",
            widthMotion
          )}
          style={{
            width: `${v}%`,
            background: over
              ? overflowPattern
              : color || undefined,
          }}
        />
      </div>
    );

    if (!showValue) {
      return track;
    }

    return (
      <div
        data-slot="progress"
        data-variant="linear"
        className={cn(
          "w-full min-w-0 space-y-2",
          className
        )}
        {...accessibility}
      >
        <div
          aria-hidden="true"
          className="flex items-center justify-between gap-2"
        >
          <span className="text-caption text-ink-3">
            {label}
          </span>

          <span className="num text-sub font-semibold text-ink">
            {percent}%
          </span>
        </div>

        {track}

        {over && (
          <span
            aria-hidden="true"
            className="block text-caption text-ink-2"
          >
            Перерасход
          </span>
        )}
      </div>
    );
  }

  /* ========================================================
     06 — MATRIX
     Segmented progress visualization.
     ======================================================== */

  if (variant === "matrix") {
    const count = Math.max(
      4,
      Math.min(
        60,
        Number.isFinite(segments)
          ? Math.round(segments)
          : 24
      )
    );

    return (
      <div
        data-slot="progress"
        data-variant="matrix"
        className={cn(
          "w-full min-w-0 space-y-2",
          className
        )}
        {...accessibility}
      >
        {showValue && (
          <div
            aria-hidden="true"
            className="flex items-center justify-between gap-2"
          >
            <span className="text-caption text-ink-3">
              {label}
            </span>

            <span className="num text-sub font-semibold text-ink">
              {percent}%
            </span>
          </div>
        )}

        <div
          aria-hidden="true"
          className="grid w-full gap-[3px]"
          style={{
            gridTemplateColumns:
              `repeat(${count}, minmax(0, 1fr))`,
          }}
        >
          {Array.from(
            { length: count },
            (_, index) => {
              const fill = Math.max(
                0,
                Math.min(
                  100,
                  (v * count / 100 - index) * 100
                )
              );

              return (
                <div
                  key={index}
                  className={cn(
                    "min-w-0 overflow-hidden",
                    "rounded-[2px] bg-surface-2",
                    matrixSizes[size]
                  )}
                >
                  <div
                    className={cn(
                      "h-full bg-ink",
                      widthMotion
                    )}
                    style={{
                      width: `${fill}%`,
                      background: over
                        ? overflowPattern
                        : color || undefined,
                    }}
                  />
                </div>
              );
            }
          )}
        </div>

        {over && (
          <span
            aria-hidden="true"
            className="block text-caption text-ink-2"
          >
            Перерасход
          </span>
        )}
      </div>
    );
  }

  /* ========================================================
     07 — ORBIT
     Circular financial instrument.
     ======================================================== */

  if (variant === "orbit") {
    const center = 80;
    const radius = 57;

    const circumference =
      2 * Math.PI * radius;

    const arc =
      circumference * v / 100;

    return (
      <div
        data-slot="progress"
        data-variant="orbit"
        className={cn(
          "relative max-w-full shrink-0",
          circularSizes[size],
          className
        )}
        {...accessibility}
      >
        <svg
          viewBox="0 0 160 160"
          className="block h-auto w-full"
          aria-hidden="true"
        >
          <defs>
            <pattern
              id={patternId}
              width="8"
              height="8"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect
                width="4"
                height="8"
                fill="var(--ink)"
              />

              <rect
                x="4"
                width="4"
                height="8"
                fill="var(--ink-3)"
              />
            </pattern>
          </defs>

          {/* Architectural scale */}

          {Array.from(
            { length: 60 },
            (_, index) => {
              const angle =
                index * Math.PI / 30;

              const major =
                index % 5 === 0;

              const inner =
                major ? 66 : 70;

              const outer = 75;

              return (
                <line
                  key={index}
                  x1={
                    center +
                    inner * Math.sin(angle)
                  }
                  y1={
                    center -
                    inner * Math.cos(angle)
                  }
                  x2={
                    center +
                    outer * Math.sin(angle)
                  }
                  y2={
                    center -
                    outer * Math.cos(angle)
                  }
                  stroke={
                    major
                      ? "var(--ink-3)"
                      : "var(--line)"
                  }
                  strokeWidth={
                    major ? 1.4 : 0.8
                  }
                />
              );
            }
          )}

          {/* Track */}

          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="var(--surface-2)"
            strokeWidth="5"
          />

          {/* Progress */}

          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={
              over
                ? `url(#${patternId})`
                : strokeColor
            }
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={
              `${arc} ${circumference}`
            }
            transform="rotate(-90 80 80)"
            opacity={v === 0 ? 0 : 1}
            className={strokeMotion}
          />

          {showValue && (
            <>
              <text
                x="80"
                y="85"
                textAnchor="middle"
                fill="var(--ink)"
                fontSize="30"
                fontWeight="500"
                className="num"
              >
                {percent}%
              </text>

              <text
                x="80"
                y="103"
                textAnchor="middle"
                fill="var(--ink-3)"
                fontSize="8"
                letterSpacing="1"
              >
                {over
                  ? "ПЕРЕРАСХОД"
                  : "ПРОГРЕСС"}
              </text>
            </>
          )}
        </svg>
      </div>
    );
  }

  /* ========================================================
     08 — GAUGE
     Semicircular financial instrument.
     ======================================================== */

  const gaugeRadius = 100;

  const gaugeLength =
    Math.PI * gaugeRadius;

  const gaugeProgress =
    gaugeLength * v / 100;

  return (
    <div
      data-slot="progress"
      data-variant="gauge"
      className={cn(
        "relative max-w-full",
        gaugeSizes[size],
        className
      )}
      {...accessibility}
    >
      <svg
        viewBox="0 0 300 170"
        className="block h-auto w-full"
        aria-hidden="true"
      >
        <defs>
          <pattern
            id={patternId}
            width="8"
            height="8"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect
              width="4"
              height="8"
              fill="var(--ink)"
            />

            <rect
              x="4"
              width="4"
              height="8"
              fill="var(--ink-3)"
            />
          </pattern>
        </defs>

        {/* Instrument scale */}

        {Array.from(
          { length: 41 },
          (_, index) => {
            const angle =
              Math.PI +
              index * Math.PI / 40;

            const major =
              index % 10 === 0;

            const outer = 120;

            const inner =
              major ? 109 : 115;

            return (
              <line
                key={index}
                x1={
                  150 +
                  outer * Math.cos(angle)
                }
                y1={
                  143 +
                  outer * Math.sin(angle)
                }
                x2={
                  150 +
                  inner * Math.cos(angle)
                }
                y2={
                  143 +
                  inner * Math.sin(angle)
                }
                stroke={
                  major
                    ? "var(--ink-3)"
                    : "var(--line)"
                }
                strokeWidth={
                  major ? 1.5 : 1
                }
              />
            );
          }
        )}

        {/* Track */}

        <path
          d="M50 143 A100 100 0 0 1 250 143"
          fill="none"
          stroke="var(--surface-2)"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Progress */}

        <path
          d="M50 143 A100 100 0 0 1 250 143"
          fill="none"
          stroke={
            over
              ? `url(#${patternId})`
              : strokeColor
          }
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={
            `${gaugeProgress} ${gaugeLength}`
          }
          opacity={v === 0 ? 0 : 1}
          className={strokeMotion}
        />

        {/* Scale labels */}

        <text
          x="28"
          y="163"
          fontSize="10"
          fill="var(--ink-3)"
          className="num"
        >
          0
        </text>

        <text
          x="272"
          y="163"
          fontSize="10"
          textAnchor="end"
          fill="var(--ink-3)"
          className="num"
        >
          100
        </text>

        {showValue && (
          <>
            <text
              x="150"
              y="120"
              textAnchor="middle"
              fill="var(--ink)"
              fontSize="42"
              fontWeight="500"
              className="num"
            >
              {percent}%
            </text>

            <text
              x="150"
              y="140"
              textAnchor="middle"
              fill="var(--ink-3)"
              fontSize="10"
              letterSpacing="1"
            >
              {over
                ? "ПЕРЕРАСХОД"
                : "ПРОГРЕСС"}
            </text>
          </>
        )}
      </svg>
    </div>
  );
}

/* ==========================================================
   09 — EXPORTS
   Existing Progress export preserved.
   ========================================================== */

export {
  Progress,
};

export type {
  ProgressProps,
  ProgressVariant,
  ProgressSize,
};
