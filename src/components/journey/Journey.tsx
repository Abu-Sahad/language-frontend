"use client";

import { useState, type CSSProperties } from "react";
import { bnNum as bn } from "@/lib/bn";
import type { CourseLevel } from "@/lib/types";
import { useLevels } from "../CourseProvider";
import { RickshawArt } from "./Rickshaw";
import { SCENES } from "./scenes";

// The course as one road: seven places, one for each level, and a milestone for
// every chapter. The rickshaw stays where it is on the page and the road goes
// by under it, so opening another chapter or level is a ride.

const WIDE = 1000;
/** Road before the first place and after the last, so that the picture never ends inside the page. */
const EDGE = 2200;

/** Where a chapter's milestone stands on the road. */
export function placeOf(levels: { chapters: { n: number }[] }[], n: number): number {
  const l = Math.max(0, levels.findIndex((x) => x.chapters.some((c) => c.n === n)));
  const all = levels[l]?.chapters ?? [];
  const i = Math.max(0, all.findIndex((c) => c.n === n));
  return WIDE * (l + (i + 0.5) / Math.max(1, all.length));
}

function Stone({ x, n, passed, here }: { x: number; n: number; passed: boolean; here: boolean }) {
  return (
    <g transform={`translate(${x} 292)`}>
      <path d="M-15 0V-26A15 15 0 0 1 15 -26V0Z" fill="#fff" stroke="#151936" strokeWidth={here ? 3 : 1.6} />
      <path d="M-15 -26A15 15 0 0 1 15 -26V-22H-15Z" fill={passed || here ? "#17986a" : "#c3c9de"} />
      <text y="-6" textAnchor="middle" fontSize="15" fontWeight="700" fill="#151936" className="font-sans">
        {bn(n)}
      </text>
    </g>
  );
}

function Road({ levels, from, to, passed, here }: { levels: CourseLevel[]; from: number; to: number; passed?: (n: number) => boolean; here?: number }) {
  const left = -EDGE;
  const width = EDGE * 2 + WIDE * SCENES.length;
  return (
    <svg viewBox={`${left} 0 ${width} 300`} className="journey-road" style={{ left: `calc(${left} * var(--u))`, width: `calc(${width} * var(--u))` }} aria-hidden>
      {/* Fields before the first place and after the last */}
      <g fill="#57bb7f">
        <path d={`M${left} 240V214q90-22 180 0t180 0 180 0 180 0 180 0 180 0 180 0 180 0 180 0 180 0 180 0 220 26z`} />
        <path d={`M${WIDE * SCENES.length} 240V112c200 32 330 48 520 24s400-50 620-10 500 40 1060 0V240z`} fill="#3fae76" />
        <path d={`M${WIDE * SCENES.length} 240V172c160 12 300 34 480 22s360-40 560-16 600 30 1160 0V240z`} fill="#2f9a63" />
      </g>
      <rect x={left} y="240" width={width} height="60" fill="#57bb7f" />
      {SCENES.map((Scene, i) =>
        i >= from && i <= to ? (
          <g key={i} transform={`translate(${i * WIDE} 0)`}>
            <Scene />
          </g>
        ) : null
      )}
      <rect x={left} y="240" width={width} height="32" fill="#4a5078" />
      <path d={`M${left} 256H${left + width}`} stroke="#ffe08a" strokeWidth="2.500" strokeDasharray="26 22" />
      {levels.flatMap((l, i) => (i >= from && i <= to ? l.chapters.map((c) => <Stone key={c.n} x={placeOf(levels, c.n)} n={c.n} passed={!!passed?.(c.n)} here={c.n === here} />) : []))}
    </svg>
  );
}

/**
 * A stretch of the road. `at` is where the rickshaw is (see placeOf); a new
 * value makes it ride there. Only a picture: hidden from screen readers.
 */
export function Journey({ at, level, here, passed, whole = false, className = "" }: { at: number; level: number; here?: number; passed?: (n: number) => boolean; whole?: boolean; className?: string }) {
  const levels = useLevels();
  // Which way the last ride went, for the wheels.
  const [ride, setRide] = useState({ at, back: false });
  if (ride.at !== at) setRide({ at, back: at < ride.at });
  return (
    <div aria-hidden className={`journey ${className}`} data-l={level} style={{ "--at": at } as CSSProperties}>
      <span className="journey-sun" />
      <span className="cloud" style={{ top: "14%", left: "57%" }} />
      <span className="cloud cloud-2" style={{ top: "36%", left: "72%" }} />
      <div className="journey-track">
        <Road levels={levels} from={whole ? 0 : level - 2} to={whole ? 6 : level + 2} passed={passed} here={here} />
      </div>
      <svg key={at} viewBox="-94 -120 180 128" className={`journey-rickshaw rides ${ride.back ? "rides-back" : ""}`}>
        <RickshawArt />
      </svg>
    </div>
  );
}
