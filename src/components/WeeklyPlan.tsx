"use client";

import Link from "next/link";
import { planItemDone } from "@/lib/session";
import type { PlanItem } from "@/lib/types";
import { useLearner } from "./LearnerProvider";

// This week's plan from the speaking level check: what to practise, why, and
// a tick for each item already done.

const ICON: Record<PlanItem["kind"], string> = { class: "👩‍🏫", scenario: "🎭", sound: "🎙️", shadow: "🎧" };
const bn = (n: number) => n.toLocaleString("bn-BD");

export function WeeklyPlan({ items, title = "📅 আপনার এই সপ্তাহের প্ল্যান" }: { items: PlanItem[]; title?: string }) {
  const { user } = useLearner();
  if (!items.length) return null;
  const done = items.map((it) => (user ? planItemDone(user, it) : false));
  const count = done.filter(Boolean).length;
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold">{title}</h3>
        <span className="text-sm text-muted">
          {bn(count)}/{bn(items.length)} হয়েছে
        </span>
      </div>
      <p className="bn text-sm text-muted">লেভেল চেকের ফল দেখে আপনার জন্য বাছাই করা। &quot;আজকের সেশন&quot;-এও একটা একটা করে আসবে।</p>
      <ol className="mt-3 space-y-2">
        {items.map((it, i) => (
          <li key={`${it.kind}-${it.id}`}>
            <Link
              href={it.href}
              className={`flex items-start gap-3 rounded-xl border p-3 transition hover:border-brand ${done[i] ? "border-good/30 bg-good-soft/60" : "border-line bg-white"}`}
            >
              <span className="text-xl" aria-hidden>
                {done[i] ? "✅" : ICON[it.kind]}
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block font-semibold ${done[i] ? "text-good" : ""}`}>{it.titleBn}</span>
                <span className="bn block text-sm text-muted">{it.whyBn}</span>
              </span>
              {!done[i] ? <span className="shrink-0 self-center text-sm font-semibold text-brand">শুরু →</span> : null}
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
