"use client";

// Today's speaking plan, made from the analysis of the learner's last
// speaking day: the 2–3 things to fix, today's targets and how far they got.

import Link from "next/link";
import { useEffect, useState } from "react";
import { bnNum } from "@/lib/bn";
import { getSpeakingPlan } from "@/lib/api";
import { shortDate } from "@/components/SpeakingCharts";
import type { SpeakingPlanToday } from "@/lib/types";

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

  if (!data) return compact ? null : <div className="card h-32 animate-pulse" aria-busy="true" />;
  const plan = data.plan;
  if (!plan) {
    return compact ? (
      <div className="card flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">🎙️ Speaking বিশ্লেষণ</h2>
          <p className="text-sm text-muted">ক্লাসে বা পার্টনারের সাথে কথা বললে পরের দিন এখানে আপনার ভুলের বিশ্লেষণ আর উন্নতির পরিকল্পনা আসবে।</p>
        </div>
        <Link href="/speaking" className="btn-ghost">
          📈 পরিসংখ্যান
        </Link>
      </div>
    ) : null;
  }
  const t = data.today;
  const answers = t?.answers ?? 0;
  const pct = Math.min(100, Math.round((answers / plan.targets.answers) * 100));

  return (
    <section className="card border-brand/30 bg-gradient-to-br from-white to-brand-soft/60" aria-labelledby="plan-h">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-brand">{data.from ? `${shortDate(data.from)}-এর কথা বলার বিশ্লেষণ থেকে` : ""}</p>
          <h2 id="plan-h" className="text-lg font-semibold">
            🎯 আজকের speaking লক্ষ্য
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {data.from ? (
            <Link href={`/speaking/report?date=${data.from}`} className="btn-ghost px-3 py-1.5 text-sm">
              📄 পুরো রিপোর্ট
            </Link>
          ) : null}
          {compact ? (
            <Link href="/speaking" className="btn-ghost px-3 py-1.5 text-sm">
              📈 পরিসংখ্যান
            </Link>
          ) : null}
        </div>
      </div>

      {plan.focus.length ? (
        <ol className="mt-3 grid gap-2 sm:grid-cols-3">
          {plan.focus.map((f, i) => {
            const madeToday = t?.cats?.[f.id] ?? 0;
            return (
              <li key={f.id} className="rounded-xl border border-line bg-white p-3">
                <p className="text-sm font-semibold">
                  {bnNum(i + 1)}. {f.label}
                </p>
                <p className="mt-0.5 text-xs text-muted">{f.targetBn}</p>
                {t && ["tense", "agree", "be", "aux", "article", "prep", "pronoun", "plural", "order", "word", "missing"].includes(f.id) ? (
                  <p className="mt-1 text-xs">{madeToday ? `আজ এ পর্যন্ত ${madeToday}বার` : "✓ আজ এখনো এই ভুল হয়নি"}</p>
                ) : null}
                {!compact && f.drills[0] ? (
                  <p className="mt-1.5 text-xs">
                    <span className="text-muted line-through">{f.drills[0].said}</span>
                    <br />
                    <span className="font-medium text-good">✓ {f.drills[0].corrected}</span>
                  </p>
                ) : null}
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="mt-2 text-sm text-muted">শেষ দিনে বড় কোনো ভুলের ধারা পাওয়া যায়নি। আজ বেশি কথা বলুন আর লম্বা উত্তর দিন।</p>
      )}

      {plan.tenseChallenge ? <p className="mt-3 text-sm">⏱️ {plan.tenseChallenge.textBn}</p> : null}

      <div className="mt-3">
        <div className="flex justify-between text-xs text-muted">
          <span>আজ ইংরেজিতে উত্তর</span>
          <span>
            {bnNum(answers)}/{bnNum(plan.targets.answers)}
          </span>
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={answers} aria-valuemin={0} aria-valuemax={plan.targets.answers} aria-label="আজকের উত্তরের লক্ষ্য">
          <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          {plan.targets.accuracy != null ? (
            <span>
              নির্ভুল লক্ষ্য {bnNum(plan.targets.accuracy)}%{t?.accuracy != null ? ` · আজ ${bnNum(t.accuracy)}%` : ""}
            </span>
          ) : null}
          {plan.targets.mlu != null ? (
            <span>
              গড় উত্তর {bnNum(plan.targets.mlu)} শব্দ{t?.mlu != null ? ` · আজ ${bnNum(t.mlu)}` : ""}
            </span>
          ) : null}
          {plan.targets.wpm != null ? (
            <span>
              গতি {bnNum(plan.targets.wpm)} শব্দ/মিনিট{t?.wpm != null ? ` · আজ ${bnNum(t.wpm)}` : ""}
            </span>
          ) : null}
        </p>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href="/teacher" className="btn-primary px-3 py-1.5 text-sm">
          👩‍🏫 ক্লাসে অনুশীলন
        </Link>
        <Link href="/partner" className="btn-ghost px-3 py-1.5 text-sm">
          📞 পার্টনারের সাথে কথা
        </Link>
      </div>
    </section>
  );
}
