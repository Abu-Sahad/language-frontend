"use client";

import { bnNum as bn } from "@/lib/bn";
import type { WeekUnit } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { Icon } from "./Icon";

// What the learner can really do now, ticked by the learner: anything left
// open is what to look at again before the test.

const isTicks = (v: unknown): v is boolean[] => Array.isArray(v) && v.every((x) => typeof x === "boolean");
const NONE: boolean[] = [];

export function WeekGoal({ week }: { week: WeekUnit }) {
  const [ticks, setTicks] = useStoredState<boolean[]>(`week-goal.${week.n}`, NONE, isTicks);
  const left = week.canDo.filter((_, i) => !ticks[i]).length;

  return (
    <div>
      <p>সত্যিই পারলে টিক দিন। যেটায় টিক দিতে মন সায় দিচ্ছে না, টেস্টের আগে সেই পাঠটা আরেকবার দেখুন।</p>
      <ul className="mt-3 border-t-[1.5px] border-line">
        {week.canDo.map((c, i) => (
          <li key={c} className="border-b-[1.5px] border-line">
            <label className="flex cursor-pointer items-start gap-3 py-2.5 hover:bg-soft">
              <input type="checkbox" className="peer sr-only" checked={!!ticks[i]} onChange={(e) => setTicks(week.canDo.map((_, j) => (j === i ? e.target.checked : !!ticks[j])))} />
              <span
                aria-hidden
                className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-md border-[1.5px] outline-offset-2 outline-brand peer-focus-visible:outline-[2.5px] ${ticks[i] ? "border-good bg-good text-white" : "border-edge bg-white"}`}
              >
                {ticks[i] ? <Icon name="check" className="size-4" /> : null}
              </span>
              <span className="font-bold">{c}</span>
            </label>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-muted" aria-live="polite">
        {left ? `আর ${bn(left)}টা বাকি` : "সব পারছেন, টেস্ট দেওয়ার সময় হয়েছে।"}
      </p>
    </div>
  );
}
