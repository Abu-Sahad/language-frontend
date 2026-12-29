/** A progress ring that draws itself; `value` and `extra` are shares of 0–1, `extra` a lighter part after `value`. */
export function Ring({
  value,
  extra = 0,
  size = 64,
  stroke = 7,
  className = "text-brand",
  children,
}: {
  value: number;
  extra?: number;
  size?: number;
  stroke?: number;
  className?: string;
  children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const part = (share: number) => Math.round(Math.max(0, Math.min(1, share)) * 1000) / 10;
  const arc = (share: number, opacity: number) =>
    share > 0 ? (
      <circle
        key={opacity}
        cx={size / 2}
        cy={size / 2}
        r={r}
        pathLength={100}
        fill="none"
        stroke="currentColor"
        strokeOpacity={opacity}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray="100 100"
        strokeDashoffset={100 - part(share)}
        className="draw transition-[stroke-dashoffset] duration-700"
      />
    ) : null;
  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center ${className}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity={0.12} strokeWidth={stroke} />
        {arc(value + extra, 0.35)}
        {arc(value, 1)}
      </svg>
      <span className="relative text-center leading-none">{children}</span>
    </span>
  );
}
