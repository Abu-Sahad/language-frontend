"use client";

import { useEffect, useState } from "react";
import { celebrateOnce } from "@/lib/celebrate";
import { useStoredState } from "@/lib/useStoredState";
import { useLearner } from "./LearnerProvider";

// Watches today's XP on every page and throws confetti (once a day) the
// moment it reaches the learner's daily goal, with a short message.

const GOALS = [30, 50, 100];
const isGoal = (v: unknown): v is number => GOALS.includes(v as number);
const bn = (n: number) => n.toLocaleString("bn-BD");

export function GoalWatcher() {
  const { user } = useLearner();
  const [goal] = useStoredState<number>("dailyGoal", 50, isGoal);
  const [toast, setToast] = useState(false);
  const reached = !!user && (user.stats.today?.xp ?? 0) >= goal;

  useEffect(() => {
    if (!reached) return;
    const show = setTimeout(() => {
      if (celebrateOnce("goal")) setToast(true);
    }, 400);
    const hide = setTimeout(() => setToast(false), 6000);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [reached]);

  if (!toast) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-20 z-50 mx-auto w-fit max-w-[92vw] animate-pop rounded-2xl bg-ink px-5 py-3 text-white shadow-2xl md:bottom-8"
    >
      <button type="button" onClick={() => setToast(false)} className="flex items-center gap-3 text-left">
        <span className="text-2xl" aria-hidden>
          🎉
        </span>
        <span>
          <span className="block font-bold">আজকের লক্ষ্য পূরণ — {bn(goal)} XP!</span>
          <span className="bn block text-sm text-white/80">দারুণ! এখন যা করবেন সব বোনাস।</span>
        </span>
      </button>
    </div>
  );
}
