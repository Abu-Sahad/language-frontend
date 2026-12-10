"use client";

import type { WeekUnit } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";

// End-of-week self-check, like the "I can…" box at the end of a coursebook
// unit: the learner ticks what they can really do now; anything unticked is
// what to practise again before moving on.

const bn = (n: number) => n.toLocaleString("bn-BD");
const isTicks = (v: unknown): v is boolean[] => Array.isArray(v) && v.every((x) => typeof x === "boolean");
const NONE: boolean[] = [];

export function WeekGoal({ week }: { week: WeekUnit }) {
  const [ticks, setTicks] = useStoredState<boolean[]>(`week-goal.${week.n}`, NONE, isTicks);
  const done = week.canDo.filter((_, i) => ticks[i]).length;
  const all = done === week.canDo.length;

  return (
    <section className="card border-violet/30" aria-labelledby={`week-goal-${week.n}`}>
      <p className="text-sm font-semibold text-violet">
        সপ্তাহ {bn(week.n)} · Day {bn(week.days[0])}–{bn(week.days[1])} · {week.level}
      </p>
      <h2 id={`week-goal-${week.n}`} className="mt-1 text-xl font-semibold">
        এই সপ্তাহে কী কী পারছেন? ({week.titleBn})
      </h2>
      <p className="bn mt-1 text-sm text-muted">সত্যিই পারলে টিক দিন। যেটায় টিক দিতে পারছেন না, টেস্টের আগে সেই দিনের পাঠ আর একবার দেখুন।</p>
      <ul className="mt-4 space-y-2">
        {week.canDo.map((c, i) => (
          <li key={c}>
            <label className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2 ${ticks[i] ? "border-good bg-good-soft" : "border-line"}`}>
              <input
                type="checkbox"
                className="mt-1 h-5 w-5 shrink-0 accent-brand"
                checked={!!ticks[i]}
                onChange={(e) => {
                  const next = week.canDo.map((_, j) => (j === i ? e.target.checked : !!ticks[j]));
                  setTicks(next);
                }}
              />
              <span className="bn">{c}</span>
            </label>
          </li>
        ))}
      </ul>
      <p className={`bn mt-3 font-semibold ${all ? "text-good" : "text-muted"}`}>
        {all ? "🎉 এই সপ্তাহের সব লক্ষ্য পূরণ! এবার টেস্ট দিন।" : `${bn(done)}/${bn(week.canDo.length)} পারছি`}
      </p>
    </section>
  );
}
