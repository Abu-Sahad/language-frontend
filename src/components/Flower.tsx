import type { CSSProperties, ReactNode } from "react";

const PETALS = Array.from({ length: 10 }, (_, i) => i * 36);

/**
 * A flower of the rickshaw painters, in the colour of the level around it:
 * something finished is a flower that has opened. What stands in the middle
 * (a tick, a number) is given as children.
 */
export function Flower({ className = "size-10", children, opens = false, style }: { className?: string; children?: ReactNode; opens?: boolean; style?: CSSProperties }) {
  return (
    <span className={`relative grid shrink-0 place-items-center ${className}`} style={style}>
      <svg viewBox="-20 -20 40 40" className={`absolute inset-0 size-full overflow-visible ${opens ? "flower-opens" : ""}`} aria-hidden>
        {PETALS.map((a) => (
          <g key={a} transform={`rotate(${a})`}>
            <ellipse cy="-14" rx="5.200" ry="6" fill="var(--flag)" stroke="var(--deep)" strokeWidth="1.1" />
          </g>
        ))}
        <circle r="13.200" fill="#fff" stroke="var(--deep)" strokeWidth="1.3" />
      </svg>
      {children ? <span className="relative grid place-items-center leading-none font-bold text-deep">{children}</span> : null}
    </span>
  );
}
