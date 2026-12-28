"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSkills } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import type { SkillRec, SkillStatus, SkillsOverview } from "@/lib/types";

const BAR: Record<SkillStatus, string> = { strong: "bg-good", learning: "bg-brand", weak: "bg-warn", new: "bg-line" };
export const KIND_BN: Record<SkillRec["kind"], string> = { practice: "অনুশীলন দরকার", review: "ঝালিয়ে নিন", new: "নতুন টপিক" };

/** A topic's mastery (the skill model's chance the learner knows it), as a bar. */
export function MasteryBar({ mastery, status, label }: { mastery: number; status: SkillStatus; label?: string }) {
  return (
    <div className="flex items-center gap-2" title={label ?? `আয়ত্ত ${bn(mastery)}%`}>
      <div className="h-2.5 min-w-0 flex-1 rounded-full bg-line/60" role="meter" aria-valuenow={mastery} aria-valuemin={0} aria-valuemax={100} aria-label={label ?? "আয়ত্ত"}>
        <div className={`h-2.5 rounded-full ${BAR[status]}`} style={{ width: `${Math.max(3, mastery)}%` }} />
      </div>
      <span className="w-10 shrink-0 text-right text-sm tabular-nums">{bn(mastery)}%</span>
    </div>
  );
}

/** Dashboard card: what the skill model says to practise next. */
export function SkillsCard({ userId }: { userId: string }) {
  const [data, setData] = useState<SkillsOverview | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    getSkills(userId).then(setData, () => setFailed(true));
  }, [userId]);
  if (failed) return null;
  if (!data) return <div className="card h-40 animate-pulse" aria-busy="true" />;
  const { summary, recommend } = data;
  return (
    <section className="card" aria-labelledby="skills-card">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="skills-card" className="text-lg font-bold">
          🧩 Grammar দক্ষতা (ML)
        </h2>
        <Link href="/skills" className="text-sm font-semibold text-brand underline">
          পুরো মানচিত্র →
        </Link>
      </div>
      <p className="bn mt-1 text-sm text-muted">
        আয়ত্তে {bn(summary.strong)} · শিখছেন {bn(summary.learning)} · দুর্বল {bn(summary.weak)} · শুরু হয়নি {bn(summary.new)}
      </p>
      {recommend.length ? (
        <ul className="mt-3 space-y-3">
          {recommend.map((r) => (
            <li key={r.slug}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <Link href={`/smart-practice?skill=${r.slug}`} className="font-semibold hover:text-brand">
                  {r.title}
                </Link>
                <span className="chip shrink-0 bg-paper text-xs">{KIND_BN[r.kind]}</span>
              </div>
              <MasteryBar mastery={r.mastery} status={r.status} />
              <p className="bn mt-0.5 text-xs text-muted">{r.whyBn}</p>
            </li>
          ))}
        </ul>
      ) : null}
      <Link href="/smart-practice" className="btn-primary mt-4 w-full justify-center">
        🎯 স্মার্ট অনুশীলন (১০ প্রশ্ন)
      </Link>
    </section>
  );
}
