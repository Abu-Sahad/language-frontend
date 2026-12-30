"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getTodayPlan } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import type { TodayMLPlan } from "@/lib/types";
import { Icon, type IconName } from "./Icon";

/** What the day's session doesn't have already: a weak grammar topic, a listening piece, a weak sound. */
const EXTRA: Record<string, IconName> = { grammar: "pencil", listening: "headphones", sounds: "mic" };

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
  const tasks = plan ? [...plan.tasks, ...plan.more].filter((t) => t.id in EXTRA) : [];
  if (!tasks.length) return null;
  return (
    <section className="mt-10" aria-labelledby="more-practice">
      <h2 id="more-practice" className="text-xl">
        হাতে আরও সময় থাকলে
      </h2>
      <p className="mt-1 text-muted">আপনার আগের উত্তর দেখে বাছা: এগুলোয় একটু সময় দিলেই সবচেয়ে বেশি লাভ।</p>
      <ul className="mt-3 border-t-[1.5px] border-line">
        {tasks.map((t) => {
          const { now, goal } = t.progress;
          return (
            <li key={t.id} className="border-b-[1.5px] border-line last:border-transparent">
              <Link href={t.href} className="flex items-start gap-3.5 py-3 hover:bg-soft sm:-mx-3 sm:rounded-lg sm:px-3">
                <Icon name={t.done ? "check" : EXTRA[t.id]} className={`mt-0.5 size-6 ${t.done ? "text-good" : "text-deep"}`} />
                <span className="min-w-0 flex-1">
                  <span className="block leading-snug font-bold">{t.title}</span>
                  <span className="block text-sm text-muted">{t.whyBn}</span>
                </span>
                <span className="shrink-0 text-sm text-muted">{t.done ? "শেষ" : now ? `${bn(now)}/${bn(goal)}` : `${bn(t.minutes)} মিনিট`}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
