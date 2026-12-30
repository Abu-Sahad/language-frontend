"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSkills } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import type { SkillRec, SkillStatus, SkillsOverview } from "@/lib/types";
import { Icon } from "./Icon";

const FILL: Record<SkillStatus, string> = { strong: "bg-good", learning: "bg-flag", weak: "bg-bad", new: "bg-muted/40" };
export const KIND_BN: Record<SkillRec["kind"], string> = { practice: "অনুশীলন দরকার", review: "ঝালিয়ে নিন", new: "নতুন" };
/** The status a mastery stands for, as the server counts it. */
export const statusOf = (mastery: number): SkillStatus => (mastery >= 80 ? "strong" : mastery >= 50 ? "learning" : "weak");

/** A topic's mastery (the skill model's chance the learner knows it), as a bar. */
export function MasteryBar({ mastery, status, label = "আয়ত্ত" }: { mastery: number; status: SkillStatus; label?: string }) {
  return (
    <div className="flex items-center gap-2.5" title={`${label} ${bn(mastery)}%`}>
      <div className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-line" role="meter" aria-valuenow={mastery} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <div className={`grow-x h-full rounded-full transition-[width] duration-500 ${FILL[status]}`} style={{ width: `${Math.max(3, mastery)}%` }} />
      </div>
      <span className="w-11 shrink-0 text-right text-sm font-bold">{bn(mastery)}%</span>
    </div>
  );
}

/** On the learner's own page: what the skill model says to practise next. */
export function SkillsCard({ userId }: { userId: string }) {
  const [data, setData] = useState<SkillsOverview | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    getSkills(userId).then(setData, () => setFailed(true));
  }, [userId]);
  if (failed) return null;
  if (!data) return <div className="h-52 animate-pulse rounded-2xl bg-paper" aria-busy="true" />;
  const { summary, recommend } = data;
  return (
    <section data-l="4" aria-labelledby="skills-card">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="skills-card" className="text-xl">
          Grammar-এ কোথায় আছেন
        </h2>
        <Link href="/skills" className="link text-sm">
          পুরো মানচিত্র
        </Link>
      </div>
      <p className="mt-1 text-sm text-muted">
        আয়ত্তে {bn(summary.strong)}, শিখছেন {bn(summary.learning)}, কাঁচা {bn(summary.weak)}, শুরু হয়নি {bn(summary.new)}
      </p>
      {recommend.length ? (
        <ul className="mt-3 border-t-[1.5px] border-line">
          {recommend.map((r) => (
            <li key={r.slug} className="border-b-[1.5px] border-line py-2.5 last:border-transparent">
              <div className="flex items-baseline justify-between gap-2">
                <Link href={`/smart-practice?skill=${r.slug}`} className="leading-snug font-bold hover:underline">
                  {r.title}
                </Link>
                <span className="shrink-0 text-sm text-deep">{KIND_BN[r.kind]}</span>
              </div>
              <MasteryBar mastery={r.mastery} status={r.status} />
              <p className="text-sm text-muted">{r.whyBn}</p>
            </li>
          ))}
        </ul>
      ) : null}
      <Link href="/smart-practice" className="btn-primary mt-4">
        স্মার্ট অনুশীলন, ১০টা প্রশ্ন
        <Icon name="arrow-right" />
      </Link>
    </section>
  );
}
