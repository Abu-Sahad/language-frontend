"use client";

import { bnNum as bn } from "@/lib/bn";
import { chapterPassed, levelPassed } from "@/lib/levelProgress";
import { useLevels } from "./CourseProvider";
import { useLearner } from "./LearnerProvider";

const W = 280;
const PETALS = [0, 45, 90, 135, 180, 225, 270, 315];

/** Along a hanging thread: 0 at its ends, deepest in the middle. */
const hang = (t: number) => 9 + 15 * 4 * t * (1 - t);

/**
 * The whole course as garlands, one thread for each level, one flower for each
 * chapter: a chapter that is passed, or whose level is, is an open flower, the others are buds.
 */
export function Garland() {
  const levels = useLevels();
  const { user } = useLearner();
  // The level test covers the chapters of its level.
  const opened = new Set(levels.flatMap((l) => l.chapters.filter((c) => levelPassed(user, l) || chapterPassed(user, c.n)).map((c) => c.n)));
  const total = levels.reduce((n, l) => n + l.chapters.length, 0);
  if (!total) return null;
  return (
    <section aria-labelledby="garland">
      <h2 id="garland" className="flex items-baseline justify-between text-lg">
        আপনার মালা
        <span className="font-sans">
          {bn(opened.size)}/{bn(total)}
        </span>
      </h2>
      <p className="text-sm">অধ্যায়ের টেস্ট পাস করলে সেই ফুলটা ফোটে।</p>
      <div className="mt-3 space-y-1" aria-hidden>
        {levels.map((l) => (
          <div key={l.id} data-l={l.id} className="flex items-center gap-2">
            <span className="w-14 shrink-0 text-right text-sm font-bold text-deep">{l.code}</span>
            <svg viewBox={`0 0 ${W} 40`} className="min-w-0 flex-1 overflow-visible">
              <path d={`M2 ${hang(0)}Q${W / 2} ${hang(0) + 30} ${W - 2} ${hang(0)}`} fill="none" stroke="var(--deep)" strokeWidth="1.5" />
              {l.chapters.map((c, i) => {
                const t = (i + 0.5) / l.chapters.length;
                const at = `translate(${2 + t * (W - 4)} ${hang(t)})`;
                const now = c.n === user?.path.chapter;
                return opened.has(c.n) ? (
                  <g key={c.n} transform={at}>
                    <g className="v-pop" style={{ animationDelay: `${0.3 + i * 0.09}s` }}>
                      {PETALS.map((a) => (
                        <ellipse key={a} cy="-7.500" rx="3.900" ry="5" fill="var(--flag)" stroke="var(--deep)" strokeWidth=".9" transform={`rotate(${a})`} />
                      ))}
                      <circle r="4.500" fill="#fff" stroke="var(--deep)" />
                    </g>
                  </g>
                ) : (
                  <g key={c.n} transform={at}>
                    <path d="M0 -6C5 -2 5.500 4 0 8 -5.500 4 -5 -2 0 -6Z" fill={now ? "var(--flag)" : "#fff"} stroke="var(--deep)" strokeWidth={now ? 1.8 : 1} className={now ? "bud" : undefined} />
                  </g>
                );
              })}
            </svg>
          </div>
        ))}
      </div>
    </section>
  );
}
