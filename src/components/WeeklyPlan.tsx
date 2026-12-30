"use client";

import Link from "next/link";
import { bnNum as bn } from "@/lib/bn";
import { planItemDone } from "@/lib/session";
import type { PlanItem } from "@/lib/types";
import { Icon, type IconName } from "./Icon";
import { useLearner } from "./LearnerProvider";

// This week's plan from the speaking level check: what to practise, why, and
// a tick for each item already done.

const ICON: Record<PlanItem["kind"], IconName> = { class: "board", scenario: "users", sound: "mic", shadow: "headphones" };

export function WeeklyPlan({ items, title = "আপনার এই সপ্তাহের প্ল্যান" }: { items: PlanItem[]; title?: string }) {
  const { user } = useLearner();
  if (!items.length) return null;
  const done = items.map((it) => (user ? planItemDone(user, it) : false));
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg">{title}</h3>
        <span className="text-sm font-bold">
          {bn(items.length)}টার {bn(done.filter(Boolean).length)}টা শেষ
        </span>
      </div>
      <p className="text-sm text-muted">লেভেল চেকের ফল দেখে আপনার জন্য বাছা। “আজকের সেশন”-এও একটা একটা করে আসবে।</p>
      <ol className="mt-3 border-t-[1.5px] border-line">
        {items.map((it, i) => (
          <li key={`${it.kind}-${it.id}`} className="border-b-[1.5px] border-line last:border-transparent">
            <Link href={it.href} className="group flex items-start gap-3.5 py-3 hover:bg-soft">
              <Icon name={done[i] ? "check" : ICON[it.kind]} className={`mt-0.5 size-6 ${done[i] ? "text-good" : "text-deep"}`} />
              <span className="min-w-0 flex-1">
                <span className="block leading-snug font-bold">{it.titleBn}</span>
                <span className="block text-sm text-muted">{it.whyBn}</span>
              </span>
              {done[i] ? null : <Icon name="arrow-right" className="mt-1 text-muted transition group-hover:translate-x-1" />}
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
