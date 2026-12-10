"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getTodayPlan } from "@/lib/api";
import type { TodayMLPlan as Plan, TodayTask } from "@/lib/types";

const bnTime = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString("bn-BD", { hour: "numeric", minute: "2-digit" });
};

function why(plan: Plan) {
  if (plan.gap == null) return "শুরুর দিন: ছোট ছোট কাজ দিয়ে অভ্যাস গড়ি।";
  if (plan.risk === "high")
    return `${plan.gap} দিন বিরতি গেছে। মডেল বলছে এখন ছোট্ট একটা শুরুই সবচেয়ে কাজের, তাই আজ শুধু ${plan.budget} মিনিট।`;
  if (plan.risk === "medium") return `অভ্যাসটা একটু ঢিলে হচ্ছে, তাই আজ মাঝারি প্ল্যান: প্রায় ${plan.budget} মিনিট।`;
  return `ভালো চলছে! আজকের পুরো প্ল্যান প্রায় ${plan.budget} মিনিটের, সবচেয়ে বেশি কাজের জিনিস আগে।`;
}

function Task({ t }: { t: TodayTask }) {
  const pct = t.progress.goal ? Math.min(100, Math.round((t.progress.now / t.progress.goal) * 100)) : 0;
  return (
    <li>
      <Link
        href={t.href}
        className={`flex items-start gap-3 rounded-xl border p-3 transition hover:border-brand ${t.done ? "border-good bg-good-soft" : "border-line"}`}
      >
        <span className="text-2xl" aria-hidden>
          {t.done ? "✅" : t.icon}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className={`font-semibold ${t.done ? "text-good" : ""}`}>{t.title}</p>
            <span className="chip shrink-0 bg-paper text-xs">~{t.minutes} মিনিট</span>
          </div>
          <p className="bn text-sm text-muted">{t.whyBn}</p>
          {t.progress.goal > 1 ? (
            <div className="mt-1.5 flex items-center gap-2">
              <div className="h-1.5 flex-1 rounded-full bg-line/60" role="meter" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="অগ্রগতি">
                <div className={`h-1.5 rounded-full ${t.done ? "bg-good" : "bg-brand"}`} style={{ width: `${Math.max(3, pct)}%` }} />
              </div>
              <span className="text-xs tabular-nums text-muted">
                {t.progress.now}/{t.progress.goal}
              </span>
            </div>
          ) : null}
        </div>
      </Link>
    </li>
  );
}

/** Today's plan from the models: the most useful tasks that fit the time the learner is likely to give today. */
export function TodayMLPlan({ userId }: { userId: string }) {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    getTodayPlan(userId).then(
      (p) => alive && setPlan(p),
      () => alive && setFailed(true)
    );
    return () => {
      alive = false;
    };
  }, [userId]);
  if (failed) return null;
  if (!plan) return <div className="card h-48 animate-pulse" aria-busy="true" />;
  if (!plan.tasks.length) return null;
  const allDone = plan.done === plan.tasks.length;
  return (
    <section className="card space-y-3" aria-labelledby="ml-plan">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="ml-plan" className="text-lg font-bold">
          🧠 আজকের ML প্ল্যান {allDone ? "· সব শেষ! 🏆" : `· ~${plan.minutes} মিনিট`}
        </h2>
        <span className="chip bg-paper text-xs">
          {plan.done}/{plan.tasks.length} শেষ
        </span>
      </div>
      <p className="bn text-sm text-muted">
        {why(plan)}
        {plan.studyTime?.typical && plan.studyTime.sure !== "low" ? ` আপনি সাধারণত ${bnTime(plan.studyTime.typical)}-এর দিকে পড়েন।` : ""}
      </p>
      <ol className="space-y-2">
        {plan.tasks.map((t) => (
          <Task key={t.id} t={t} />
        ))}
      </ol>
      {plan.more.length ? (
        <details>
          <summary className="cursor-pointer text-sm font-semibold text-brand">সময় থাকলে আরও {plan.more.length}টা</summary>
          <ol className="mt-2 space-y-2">
            {plan.more.map((t) => (
              <Task key={t.id} t={t} />
            ))}
          </ol>
        </details>
      ) : null}
      <p className="text-xs text-muted">
        প্রতিটা কাজ বাছা হয়েছে কোন মডেল কী বলছে দেখে: শব্দ ও ভুল ভুলে যাওয়ার সম্ভাবনা, grammar আয়ত্ত, শোনার লেভেল, উচ্চারণ। সময় কম থাকলে সবচেয়ে কাজেরটা আগে।
      </p>
    </section>
  );
}
