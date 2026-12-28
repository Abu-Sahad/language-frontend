"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getTodayPlan } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import type { TodayMLPlan, TodayTask } from "@/lib/types";

/** What the day's session doesn't have already: a weak grammar topic, a listening piece, a weak sound. */
const EXTRA = new Set(["grammar", "listening", "sounds"]);

/** The models' plan for today; null until it arrives, or when it can't. */
export function useTodayPlan(userId?: string) {
  const [plan, setPlan] = useState<TodayMLPlan | null>(null);
  useEffect(() => {
    if (!userId) return;
    let live = true;
    getTodayPlan(userId).then(
      (p) => live && setPlan(p),
      () => {}
    );
    return () => {
      live = false;
    };
  }, [userId]);
  return plan;
}

/** For a learner with time left after the session: the practice the models find most useful now. */
export function MorePractice({ plan }: { plan: TodayMLPlan | null }) {
  const tasks = plan ? [...plan.tasks, ...plan.more].filter((t) => EXTRA.has(t.id)) : [];
  if (!tasks.length) return null;
  return (
    <section className="card" aria-labelledby="more-practice">
      <h2 id="more-practice" className="text-lg font-bold">
        🧠 হাতে আরও সময় থাকলে
      </h2>
      <p className="bn text-sm text-muted">আপনার আগের উত্তর দেখে ML মডেলের বাছাই: যেখানে একটু অনুশীলনেই সবচেয়ে বেশি লাভ।</p>
      <ul className="mt-3 space-y-2">
        {tasks.map((t) => (
          <Task key={t.id} t={t} />
        ))}
      </ul>
    </section>
  );
}

function Task({ t }: { t: TodayTask }) {
  const { now, goal } = t.progress;
  return (
    <li>
      <Link
        href={t.href}
        className={`flex items-start gap-3 rounded-xl border p-3 transition hover:border-brand ${t.done ? "border-good/30 bg-good-soft/60" : "border-line"}`}
      >
        <span className="text-2xl" aria-hidden>
          {t.done ? "✅" : t.icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block font-semibold ${t.done ? "text-good" : ""}`}>{t.title}</span>
          <span className="bn block text-sm text-muted">
            {t.whyBn} <span className="whitespace-nowrap">· {now && !t.done ? `${bn(now)}/${bn(goal)} হয়েছে` : `~${bn(t.minutes)} মিনিট`}</span>
          </span>
        </span>
      </Link>
    </li>
  );
}
