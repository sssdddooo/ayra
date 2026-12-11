/**
 * Статичный фон AYRA 2.0 — «архитектурная геометрия»: тонкие окружности и линии сетки в верхней части экрана,
 * плавно растворяются вниз. Ничего не движется и не грузит процессор.
 */
export function GeometryBackground({ className, children }: { className?: string; children: React.ReactNode; glowColor?: string; shapeColor?: string }) {
  return (
    <div className={className}>
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] w-full [mask-image:linear-gradient(to_bottom,black,transparent)]"
        viewBox="0 0 400 420"
        preserveAspectRatio="xMidYMin slice"
        fill="none"
      >
        <g stroke="#ffffff" strokeOpacity="0.07" strokeWidth="1" vectorEffect="non-scaling-stroke">
          {[60, 120, 180, 240, 300].map((r) => (
            <circle key={r} cx="340" cy="40" r={r} />
          ))}
          {[100, 200, 300].map((y) => (
            <line key={y} x1="0" x2="400" y1={y} y2={y} strokeOpacity="0.04" />
          ))}
          <line x1="340" y1="0" x2="340" y2="420" strokeOpacity="0.05" />
          <line x1="0" y1="40" x2="400" y2="40" strokeOpacity="0.05" />
        </g>
      </svg>
      {children}
    </div>
  );
}
