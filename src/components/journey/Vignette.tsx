import type { ReactNode } from "react";
import type { AreaId } from "@/lib/siteMap";

// A small moving picture for each part of the site, beside the title of its
// pages. In the colours of that part (data-l around it): --flag, --deep.

const INK = "#151936";
const line = { fill: "none", stroke: INK, strokeWidth: 3.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const PICTURES: Record<AreaId, ReactNode> = {
  course: (
    <>
      <path d="M18 104C60 104 56 66 98 66S140 28 186 28" {...line} strokeWidth="16" stroke="#fff" />
      <path className="v-draw" pathLength={100} strokeDasharray="100" d="M18 104C60 104 56 66 98 66S140 28 186 28" {...line} stroke="var(--deep)" strokeWidth="4" />
      {[
        [18, 104],
        [98, 66],
        [186, 28],
      ].map(([x, y], i) => (
        <g key={x} className="v-pop" style={{ animationDelay: `${0.2 + i * 0.4}s` }}>
          <circle cx={x} cy={y} r="13" fill="var(--flag)" stroke={INK} strokeWidth="3" />
          <path d={`M${x - 5} ${y}l4 4 7-8`} {...line} strokeWidth="3" />
        </g>
      ))}
    </>
  ),
  speaking: (
    <>
      <g className="v-pop">
        <path d="M22 18h92a12 12 0 0 1 12 12v28a12 12 0 0 1-12 12H58L38 88V70H22A12 12 0 0 1 10 58V30A12 12 0 0 1 22 18z" fill="#fff" stroke={INK} strokeWidth="3.500" strokeLinejoin="round" />
        <g className="waves" transform="translate(34 28)" fill="var(--deep)">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={i} className="v-bar" x={i * 12} width="6" height="32" rx="3" style={{ animationDelay: `${-i * 0.23}s` }} />
          ))}
        </g>
      </g>
      <g className="v-pop" style={{ animationDelay: ".45s" }}>
        <path d="M120 60h62a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10h-2v14l-16-14h-44a10 10 0 0 1-10-10V70a10 10 0 0 1 10-10z" fill="var(--flag)" stroke={INK} strokeWidth="3.500" strokeLinejoin="round" />
        <path d="M126 74h48M126 86h30" {...line} />
      </g>
    </>
  ),
  listening: (
    <>
      <path d="M58 84V62a42 42 0 0 1 84 0v22" {...line} strokeWidth="7" />
      <rect x="44" y="66" width="24" height="40" rx="10" fill="var(--flag)" stroke={INK} strokeWidth="3.500" />
      <rect x="132" y="66" width="24" height="40" rx="10" fill="var(--flag)" stroke={INK} strokeWidth="3.500" />
      {[0, 1].map((i) => (
        <g key={i} className="v-ring" style={{ animationDelay: `${i * 0.5}s` }}>
          <path d={`M${32 - i * 12} ${74 - i * 6}q-8 ${12 + i * 6} 0 ${24 + i * 12}M${168 + i * 12} ${74 - i * 6}q8 ${12 + i * 6} 0 ${24 + i * 12}`} {...line} stroke="var(--deep)" />
        </g>
      ))}
    </>
  ),
  reading: (
    <>
      <path d="M100 34C80 20 50 18 22 22v76c28-4 58-2 78 12 20-14 50-16 78-12V22c-28-4-58-2-78 12z" fill="#fff" stroke={INK} strokeWidth="3.500" strokeLinejoin="round" />
      <path d="M38 40c18-2 34 0 48 6M38 56c18-2 34 0 48 6M38 72c18-2 34 0 48 6M114 46c14-6 30-8 48-6M114 62c14-6 30-8 48-6M114 78c14-6 30-8 48-6" {...line} strokeWidth="3" stroke="#c3c9de" />
      <path className="v-draw" pathLength={100} strokeDasharray="100" d="M38 56c18-2 34 0 48 6" {...line} strokeWidth="9" stroke="var(--flag)" />
      <path className="v-leaf" d="M100 34C112 26 134 22 152 22V96C134 98 114 102 100 110z" fill="var(--soft)" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    </>
  ),
  writing: (
    <>
      <rect x="24" y="18" width="126" height="88" rx="9" fill="#fff" stroke={INK} strokeWidth="3.500" />
      <path d="M38 44h98M38 64h98M38 84h98" stroke="#dde1ee" strokeWidth="2.500" />
      <path className="v-draw" pathLength={100} strokeDasharray="100" d="M40 60c6-22 14-22 14-8s-10 14-4 6 14-14 18-4 8 8 12 0 10-10 12 0 8 6 14-2 10-6 16 2" {...line} stroke="var(--deep)" strokeWidth="4" />
      <g className="v-pen">
        <path d="M44 62 50 44 104 -10 118 4 64 58z" fill="var(--flag)" stroke={INK} strokeWidth="3.500" strokeLinejoin="round" />
        <path d="M44 62l3-9 6 6z" fill={INK} />
      </g>
    </>
  ),
  vocabulary: (
    <>
      <g transform="rotate(-9 70 66)">
        <rect className="v-pop" x="30" y="26" width="72" height="84" rx="10" fill="var(--soft)" stroke={INK} strokeWidth="3.500" />
      </g>
      <g className="v-card">
        <rect x="78" y="20" width="84" height="92" rx="11" fill="#fff" stroke={INK} strokeWidth="3.500" />
        <text x="120" y="76" textAnchor="middle" fontSize="38" fontWeight="700" fill={INK} className="font-sans">
          Aa
        </text>
        <path d="M96 94h48" stroke="var(--flag)" strokeWidth="7" strokeLinecap="round" />
      </g>
    </>
  ),
  grammar: (
    <>
      {[
        ["I", 10, 40, "#fff"],
        ["am", 58, 58, "var(--flag)"],
        ["here", 124, 70, "#fff"],
      ].map(([t, x, w, c], i) => (
        <g key={t} className="v-drop" style={{ animationDelay: `${i * 0.28}s` }}>
          <rect x={x} y="46" width={w} height="42" rx="9" fill={c as string} stroke={INK} strokeWidth="3.500" />
          <text x={(x as number) + (w as number) / 2} y="75" textAnchor="middle" fontSize="25" fontWeight="700" fill={INK} className="font-sans">
            {t}
          </text>
        </g>
      ))}
      <path className="v-draw" pathLength={100} strokeDasharray="100" d="M12 102H192" {...line} stroke="var(--deep)" strokeWidth="5" />
    </>
  ),
  me: (
    <>
      {[34, 56, 46, 74, 90].map((h, i) => (
        <rect key={i} className="v-grow" x={24 + i * 32} y={108 - h} width="22" height={h} rx="5" fill={i === 4 ? "var(--flag)" : "#fff"} stroke={INK} strokeWidth="3.500" style={{ animationDelay: `${i * 0.12}s` }} />
      ))}
      <path d="M12 109H196" {...line} />
    </>
  ),
};

/** The picture of a part of the site. */
export function Vignette({ area, className = "" }: { area: AreaId; className?: string }) {
  return (
    <svg viewBox="0 0 204 124" className={`overflow-visible ${className}`} aria-hidden>
      {PICTURES[area]}
    </svg>
  );
}
