"use client";

// Today's speaking plan, made from the analysis of the learner's last
// speaking day: the 2–3 things to fix, today's targets and how far they got.

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSpeakingPlan } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import type { SpeakingPlanToday } from "@/lib/types";
import { Bar } from "./Bar";
import { Icon } from "./Icon";
import { shortDate } from "./SpeakingCharts";

/** Kinds of mistake that are counted while the day goes on. */
const COUNTED = ["tense", "agree", "be", "aux", "article", "prep", "pronoun", "plural", "order", "word", "missing"];

export function SpeakingPlanCard({ userId, compact = true }: { userId: string; compact?: boolean }) {
  const [data, setData] = useState<SpeakingPlanToday | null>(null);

  useEffect(() => {
    let alive = true;
    getSpeakingPlan(userId)
      .then((d) => alive && setData(d))
      .catch(() => alive && setData({ plan: null }));
    return () => {
      alive = false;
    };
  }, [userId]);

  if (!data) return compact ? null : <div className="h-32 animate-pulse rounded-2xl bg-paper" aria-busy="true" />;
  const plan = data.plan;
  if (!plan) return null;
  const t = data.today;
  const answers = t?.answers ?? 0;
  const targets = [
    plan.targets.accuracy != null ? `নির্ভুল ${bn(plan.targets.accuracy)}%${t?.accuracy != null ? ` (আজ ${bn(t.accuracy)}%)` : ""}` : null,
    plan.targets.mlu != null ? `গড়ে ${bn(plan.targets.mlu)} শব্দের উত্তর${t?.mlu != null ? ` (আজ ${bn(t.mlu)})` : ""}` : null,
    plan.targets.wpm != null ? `মিনিটে ${bn(plan.targets.wpm)} শব্দ${t?.wpm != null ? ` (আজ ${bn(t.wpm)})` : ""}` : null,
  ].filter(Boolean);

  return (
    <section data-l="1" aria-labelledby="speak-plan" className="rounded-2xl bg-soft p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="speak-plan" className="text-xl">
          আজ বলার সময় যা খেয়াল রাখবেন
        </h2>
        {data.from ? (
          <Link href={`/speaking/report?date=${data.from}`} className="link text-sm">
            {shortDate(data.from)}-এর রিপোর্ট
          </Link>
        ) : null}
      </div>

      {plan.focus.length ? (
        <ol className="mt-3 grid gap-x-8 border-t-[1.5px] border-line md:grid-cols-3">
          {plan.focus.map((f, i) => {
            const made = t?.cats?.[f.id] ?? 0;
            return (
              <li key={f.id} className="py-3 max-md:border-b-[1.5px] max-md:border-ink/15 max-md:last:border-0">
                <p className="font-bold">
                  {bn(i + 1)}. {f.label}
                </p>
                <p className="text-sm">{f.targetBn}</p>
                {t && COUNTED.includes(f.id) ? <p className="text-sm text-deep">{made ? `আজ এ পর্যন্ত ${bn(made)} বার` : "আজ এখনো এই ভুল হয়নি"}</p> : null}
                {!compact && f.drills[0] ? (
                  <p className="mt-1.5 text-sm">
                    <span className="block text-muted line-through decoration-bad">{f.drills[0].said}</span>
                    <b className="block">{f.drills[0].corrected}</b>
                  </p>
                ) : null}
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="mt-2">শেষ দিনে বারবার হওয়া কোনো ভুল পাওয়া যায়নি। আজ বেশি বলুন আর লম্বা উত্তর দিন।</p>
      )}
      {plan.tenseChallenge ? <p className="mt-2">{plan.tenseChallenge.textBn}</p> : null}

      <p className="mt-4 flex justify-between text-sm font-bold">
        আজ ইংরেজিতে উত্তর
        <span>
          {bn(answers)}/{bn(plan.targets.answers)}
        </span>
      </p>
      <Bar value={answers / plan.targets.answers} label="আজকের উত্তরের লক্ষ্য" fill="bg-flag" className="mt-1 h-3" />
      {targets.length ? <p className="mt-2 text-sm">লক্ষ্য: {targets.join(", ")}</p> : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/partner" className="btn-primary">
          <Icon name="phone" />
          পার্টনারের সাথে কথা
        </Link>
        <Link href="/teacher" className="btn-ghost">
          শিক্ষকের ক্লাস
        </Link>
      </div>
    </section>
  );
}
