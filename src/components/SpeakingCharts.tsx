"use client";

// Small SVG charts for the speaking statistics (no chart library).
// Rules followed: one axis, thin 2px lines, markers with a 2px surface ring,
// hairline grid, bars ≤ 24px with a 4px rounded end on the data side, text in
// ink colors (never the series color), a crosshair tooltip on lines and a
// per-bar tooltip on bars, reachable with the keyboard (← →).

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { bnNum as bn } from "@/lib/bn";

// Checked together on white for contrast and for colour-blind readers.
export const SERIES = "#2f3fb5";
export const SERIES_2 = "#d2600f";
const GRID = "#dde1ee";
const BASE = "#c3c9de";
const INK = "#151936";
const INK_2 = "#585d7b";

const MONTHS = ["জানু", "ফেব্রু", "মার্চ", "এপ্রি", "মে", "জুন", "জুলা", "আগ", "সেপ্টে", "অক্টো", "নভে", "ডিসে"];
/** "2026-12-07" → "৭ ডিসে" */
export const shortDate = (d: string) => `${bn(Number(d.slice(8, 10)))} ${MONTHS[Number(d.slice(5, 7)) - 1]}`;
const dayNum = (d: string) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10))) / 86_400_000;

/** Width of an element, kept up to date. */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

function niceMax(v: number) {
  if (v <= 0) return 10;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

type Point = { date: string; value: number | null };

function Tooltip({ x, width, children }: { x: number; width: number; children: ReactNode }) {
  const left = Math.max(4, Math.min(width - 164, x - 80));
  return (
    <div
      role="status"
      className="pointer-events-none absolute top-1 z-10 w-40 rounded-lg border-[1.5px] border-edge bg-white px-2.5 py-1.5 text-xs"
      style={{ left }}
    >
      {children}
    </div>
  );
}

function LineKey({ color, dashed = false }: { color: string; dashed?: boolean }) {
  return (
    <svg width="18" height="8" aria-hidden className="inline-block shrink-0">
      <line x1="1" x2="17" y1="4" y2="4" stroke={color} strokeWidth="2" strokeLinecap="round" strokeDasharray={dashed ? "4 3" : undefined} />
    </svg>
  );
}

/**
 * A line over dates. `trend` draws a dashed fitted line (a model, not data),
 * labelled at its end. Missing values leave a gap.
 */
export function LineChart({
  points,
  from,
  to,
  label,
  unit = "",
  max,
  height = 170,
  trend,
  trendLabel = "ধারা",
  goal,
}: {
  points: Point[];
  from: string;
  to: string;
  label: string;
  unit?: string;
  max?: number;
  height?: number;
  trend?: Point[];
  trendLabel?: string;
  goal?: { value: number; label: string };
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const data = points.filter((p) => p.value != null) as { date: string; value: number }[];
  const yMax = max ?? niceMax(Math.max(1, ...data.map((p) => p.value), ...(trend ?? []).map((p) => p.value ?? 0), goal?.value ?? 0) * 1.1);
  const m = { l: 32, r: trend ? 56 : 14, t: 10, b: 22 };
  const w = Math.max(0, width - m.l - m.r);
  const h = height - m.t - m.b;
  const d0 = dayNum(from);
  const span = Math.max(1, dayNum(to) - d0);
  const X = (d: string) => m.l + ((dayNum(d) - d0) / span) * w;
  const Y = (v: number) => m.t + h - (Math.max(0, Math.min(yMax, v)) / yMax) * h;
  const ticks = [0, yMax / 2, yMax];

  // The line, broken where a day is missing for more than a week.
  let path = "";
  data.forEach((p, i) => {
    const gap = i > 0 && dayNum(p.date) - dayNum(data[i - 1].date) > 7;
    path += `${i === 0 || gap ? "M" : "L"}${X(p.date).toFixed(1)},${Y(p.value).toFixed(1)}`;
  });
  const trendPts = (trend ?? []).filter((p) => p.value != null) as { date: string; value: number }[];

  function onMove(e: PointerEvent<SVGSVGElement>) {
    if (!data.length) return;
    const box = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - box.left;
    let best = 0;
    data.forEach((p, i) => {
      if (Math.abs(X(p.date) - px) < Math.abs(X(data[best].date) - px)) best = i;
    });
    setActive(best);
  }
  function onKey(e: KeyboardEvent<SVGSVGElement>) {
    if (!data.length) return;
    if (e.key === "ArrowRight") setActive((a) => Math.min(data.length - 1, (a ?? -1) + 1));
    else if (e.key === "ArrowLeft") setActive((a) => Math.max(0, (a ?? data.length) - 1));
    else return;
    e.preventDefault();
  }
  const a = active != null ? data[active] : null;
  const trendAt = (d: string) => {
    if (trendPts.length < 2) return null;
    const [p, q] = [trendPts[0], trendPts.at(-1)!];
    const t = (dayNum(d) - dayNum(p.date)) / Math.max(1, dayNum(q.date) - dayNum(p.date));
    return Math.round(p.value + (q.value - p.value) * t);
  };

  return (
    <div ref={ref} className="relative w-full min-w-0" style={{ height }}>
      {width > 0 ? (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`${label}: ${data.map((p) => `${shortDate(p.date)} ${bn(p.value)}${unit}`).join(", ") || "কোনো তথ্য নেই"}`}
          tabIndex={0}
          className="absolute top-0 left-0 block touch-pan-y rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
          onPointerMove={onMove}
          onPointerLeave={() => setActive(null)}
          onBlur={() => setActive(null)}
          onKeyDown={onKey}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={m.l} x2={m.l + w} y1={Y(t)} y2={Y(t)} stroke={t === 0 ? BASE : GRID} strokeWidth="1" />
              <text x={m.l - 6} y={Y(t) + 4} textAnchor="end" fontSize="11" fill={INK_2}>
                {bn(Math.round(t))}
              </text>
            </g>
          ))}
          <text x={m.l} y={height - 6} fontSize="11" fill={INK_2}>
            {shortDate(from)}
          </text>
          <text x={m.l + w} y={height - 6} fontSize="11" fill={INK_2} textAnchor="end">
            {shortDate(to)}
          </text>
          {goal ? (
            <g>
              <line x1={m.l} x2={m.l + w} y1={Y(goal.value)} y2={Y(goal.value)} stroke={INK_2} strokeWidth="1.5" strokeDasharray="6 4" />
              <text x={m.l + 4} y={Y(goal.value) - 4} fontSize="10.5" fill={INK_2}>
                {goal.label}
              </text>
            </g>
          ) : null}
          {trendPts.length >= 2 ? (
            <g>
              <line
                x1={X(trendPts[0].date)}
                y1={Y(trendPts[0].value)}
                x2={X(trendPts.at(-1)!.date)}
                y2={Y(trendPts.at(-1)!.value)}
                stroke={SERIES_2}
                strokeWidth="2"
                strokeDasharray="5 4"
                strokeLinecap="round"
              />
              <text x={X(trendPts.at(-1)!.date) + 6} y={Y(trendPts.at(-1)!.value) + 4} fontSize="11" fill={INK}>
                {trendLabel}
              </text>
            </g>
          ) : null}
          <path d={path} fill="none" stroke={SERIES} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {data.map((p, i) =>
            data.length <= 31 || i === data.length - 1 || i === active ? (
              <circle key={p.date} cx={X(p.date)} cy={Y(p.value)} r={i === active ? 5 : 4} fill={SERIES} stroke="#fff" strokeWidth="2" />
            ) : null
          )}
          {a ? <line x1={X(a.date)} x2={X(a.date)} y1={m.t} y2={m.t + h} stroke={INK_2} strokeWidth="1" opacity="0.5" /> : null}
          {data.length ? (
            <text x={X(data.at(-1)!.date)} y={Y(data.at(-1)!.value) - 9} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={INK}>
              {bn(data.at(-1)!.value)}
              {unit}
            </text>
          ) : null}
        </svg>
      ) : null}
      {a ? (
        <Tooltip x={X(a.date)} width={width}>
          <p className="text-muted">{shortDate(a.date)}</p>
          <p className="flex items-center gap-1.5">
            <LineKey color={SERIES} />
            <b className="text-sm text-ink">
              {bn(a.value)}
              {unit}
            </b>
            <span className="text-muted">{label}</span>
          </p>
          {trendPts.length >= 2 ? (
            <p className="flex items-center gap-1.5">
              <LineKey color={SERIES_2} dashed />
              <b className="text-ink">{bn(trendAt(a.date) ?? 0)}</b>
              <span className="text-muted">{trendLabel}</span>
            </p>
          ) : null}
        </Tooltip>
      ) : null}
      {!data.length ? <p className="absolute inset-0 grid place-items-center text-sm text-muted">এখনো তথ্য নেই</p> : null}
    </div>
  );
}

/** Legend for a line chart with a data line and a dashed model line. */
export function LineLegend({ items }: { items: { label: string; color: string; dashed?: boolean }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <LineKey color={i.color} dashed={i.dashed} />
          {i.label}
        </li>
      ))}
    </ul>
  );
}

/** Vertical bars per day (e.g. answers a day), with a tooltip on each bar. */
export function ColumnChart({ points, from, to, label, unit = "", height = 150, every = 1 }: { points: Point[]; from: string; to: string; label: string; unit?: string; height?: number; /** Days one bar stands for. */ every?: number }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const data = points.filter((p) => p.value != null) as { date: string; value: number }[];
  const yMax = niceMax(Math.max(1, ...data.map((p) => p.value)) * 1.1);
  const m = { l: 32, r: 12, t: 16, b: 22 };
  const w = Math.max(0, width - m.l - m.r);
  const h = height - m.t - m.b;
  const d0 = dayNum(from);
  const slots = Math.max(1, Math.round((dayNum(to) - d0) / every) + 1);
  const slot = w / slots;
  const bw = Math.max(2, Math.min(24, slot - 2));
  const X = (d: string) => m.l + ((dayNum(d) - d0) / every) * slot + slot / 2;
  const Y = (v: number) => m.t + h - (v / yMax) * h;
  const a = active != null ? data[active] : null;
  return (
    <div ref={ref} className="relative w-full min-w-0" style={{ height }}>
      {width > 0 ? (
        <svg width={width} height={height} role="img" aria-label={`${label}: ${data.map((p) => `${shortDate(p.date)} ${bn(p.value)}`).join(", ")}`} className="absolute top-0 left-0 block">
          {[0, yMax / 2, yMax].map((t) => (
            <g key={t}>
              <line x1={m.l} x2={m.l + w} y1={Y(t)} y2={Y(t)} stroke={t === 0 ? BASE : GRID} strokeWidth="1" />
              <text x={m.l - 6} y={Y(t) + 4} textAnchor="end" fontSize="11" fill={INK_2}>
                {bn(Math.round(t))}
              </text>
            </g>
          ))}
          <text x={m.l} y={height - 6} fontSize="11" fill={INK_2}>
            {shortDate(from)}
          </text>
          <text x={m.l + w} y={height - 6} fontSize="11" fill={INK_2} textAnchor="end">
            {shortDate(to)}
          </text>
          {data.map((p, i) => {
            const x = X(p.date) - bw / 2;
            const y = Y(p.value);
            const bh = Math.max(1, m.t + h - y);
            const r = Math.min(4, bw / 2, bh);
            // Rounded only at the top (the data end), square on the baseline.
            const d = `M${x},${m.t + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + bw - r} Q${x + bw},${y} ${x + bw},${y + r} V${m.t + h} Z`;
            return (
              <g key={p.date}>
                <path d={d} fill={SERIES} opacity={active == null || active === i ? 1 : 0.55} />
                {/* A hit area wider and taller than the bar. */}
                <rect
                  x={X(p.date) - Math.max(12, slot / 2)}
                  y={m.t}
                  width={Math.max(24, slot)}
                  height={h}
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`${shortDate(p.date)}: ${bn(p.value)}${unit}`}
                  onPointerEnter={() => setActive(i)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className="outline-none"
                />
              </g>
            );
          })}
        </svg>
      ) : null}
      {a ? (
        <Tooltip x={X(a.date)} width={width}>
          <p className="text-muted">{shortDate(a.date)}</p>
          <p>
            <b className="text-sm text-ink">
              {bn(a.value)}
              {unit}
            </b>{" "}
            <span className="text-muted">{label}</span>
          </p>
        </Tooltip>
      ) : null}
    </div>
  );
}

/** Ranked horizontal bars with the value written after each bar. */
export function BarList({
  rows,
  unit = "",
  empty = "এখনো তথ্য নেই",
}: {
  rows: { key: string; label: ReactNode; value: number; note?: ReactNode; muted?: boolean; title?: string }[];
  unit?: string;
  empty?: string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.key} className="group" title={r.title ?? `${bn(r.value)}${unit}`}>
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span className={r.muted ? "text-muted" : "text-ink"}>{r.label}</span>
            {r.note ? <span className="shrink-0 text-xs text-muted">{r.note}</span> : null}
          </div>
          <div className="mt-1 flex items-center gap-2">
            <div className="h-3 min-w-0 flex-1">
              <div
                className="h-3 rounded-r transition-opacity group-hover:opacity-80"
                style={{ width: `${Math.max(r.value ? 2 : 0, (r.value / max) * 100)}%`, background: r.muted ? BASE : SERIES }}
              />
            </div>
            <span className="w-12 shrink-0 text-right text-sm font-bold text-ink">
              {bn(r.value)}
              {unit}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
