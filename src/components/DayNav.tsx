"use client";

import { useEffect, useState } from "react";
import { useLearner } from "./LearnerProvider";

// A bar that stays under the site menu on the lesson page: how much of today's
// checklist is done, and one tap to jump to each part of the lesson.

const bn = (n: number) => n.toLocaleString("bn-BD");

export type DaySection = { id: string; label: string };

function jump(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 130, behavior: "smooth" });
}

export function DayNav({ day, sections, total }: { day: number; sections: DaySection[]; total: number }) {
  const { user } = useLearner();
  const [active, setActive] = useState<string | null>(null);
  const tasks = user?.progress[day]?.tasks ?? [];
  const ticked = tasks.filter(Boolean).length;
  const pct = total ? Math.round((ticked / total) * 100) : 0;

  // Highlight the part of the lesson on screen.
  useEffect(() => {
    const els = sections.map((s) => document.getElementById(s.id)).filter((e): e is HTMLElement => !!e);
    const seen = new Map<string, number>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting ? e.boundingClientRect.top : Infinity);
        const visible = [...seen].filter(([, top]) => top !== Infinity).sort((a, b) => a[1] - b[1]);
        if (visible[0]) setActive(visible[0][0]);
      },
      { rootMargin: "-120px 0px -45% 0px" }
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [sections]);

  return (
    <nav
      aria-label="আজকের পাঠের অংশ"
      className="sticky top-[57px] z-10 -mx-4 border-b border-line bg-white/90 px-4 py-2 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:shadow-sm"
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => jump("checklist")}
          className="flex shrink-0 items-center gap-2 rounded-xl px-1 py-0.5 text-left hover:bg-paper"
          title="আজকের চেকলিস্টে যান"
        >
          <span className="relative h-9 w-9">
            <svg viewBox="0 0 36 36" className="h-9 w-9 -rotate-90" aria-hidden>
              <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" className="text-paper" strokeWidth="4" />
              <circle
                cx="18"
                cy="18"
                r="15"
                fill="none"
                stroke="currentColor"
                className={pct === 100 ? "text-good" : "text-brand"}
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 15}
                strokeDashoffset={2 * Math.PI * 15 * (1 - pct / 100)}
                style={{ transition: "stroke-dashoffset .5s" }}
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold">
              {pct === 100 ? "✓" : `${bn(pct)}%`}
            </span>
          </span>
          <span className="hidden text-sm leading-tight sm:block">
            <span className="block font-semibold">পাঠ {bn(day)}</span>
            <span className="text-muted">
              {user ? `${bn(ticked)}/${bn(total)} কাজ` : "চেকলিস্ট"}
            </span>
          </span>
        </button>
        <div className="-my-1 flex min-w-0 flex-1 gap-1.5 overflow-x-auto py-1 [scrollbar-width:none]">
          {sections.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => jump(s.id)}
              aria-current={active === s.id ? "true" : undefined}
              className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium transition ${
                active === s.id ? "bg-brand text-white" : "bg-paper text-muted hover:text-ink"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}
