"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { useLearner } from "@/components/LearnerProvider";
import { NeedProfile } from "@/components/NeedProfile";
import { PageHeader } from "@/components/PageHeader";
import { KIND_BN, MasteryBar } from "@/components/SkillsCard";
import { getSkillModel, getSkills } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import type { SkillModel, SkillsOverview } from "@/lib/types";

const LEVEL_NAMES = ["Starter", "A1", "A2", "B1−", "B1", "B2", "C1"];

export default function SkillsPage() {
  const { user, loading } = useLearner();
  return (
    <>
      <PageHeader
        path="/skills"
        title="দক্ষতার মানচিত্র"
        intro="কোন নিয়ম আপনি কতটা পারেন, তার হিসাব। পাঠের প্রশ্ন, স্মার্ট অনুশীলন, টেস্ট, আর AI-এর সাথে কথা বলার সময়ের ভুল মিলিয়ে প্রতিটা উত্তরের পরে হিসাবটা নতুন হয়। অনেক দিন না ধরলে একটু একটু করে কমে, ঠিক মনের মতোই।"
      />
      {loading ? (
        <div className="h-72 animate-pulse rounded-2xl bg-paper" aria-busy="true" />
      ) : user ? (
        <SkillMap key={user.id} userId={user.id} />
      ) : (
        <NeedProfile why="প্রতিটা উত্তরের হিসাব আপনার নামেই জমা থাকে।" />
      )}
    </>
  );
}

function SkillMap({ userId }: { userId: string }) {
  const [data, setData] = useState<SkillsOverview | null>(null);
  const [model, setModel] = useState<SkillModel | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    getSkills(userId).then(setData, (e: unknown) => setError(e instanceof Error ? e.message : "লোড হয়নি"));
    getSkillModel().then(setModel, () => {});
  }, [userId]);

  if (error) return <p className="text-bad">{error}</p>;
  if (!data) return <div className="h-72 animate-pulse rounded-2xl bg-paper" aria-busy="true" />;
  const { summary, recommend, skills } = data;

  return (
    <div className="space-y-12">
      <section aria-labelledby="next-h">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id="next-h" className="text-2xl">
            এখন যা ধরলে সবচেয়ে লাভ
          </h2>
          <p className="text-sm">
            আয়ত্তে <b>{bn(summary.strong)}</b>, শিখছেন <b>{bn(summary.learning)}</b>, কাঁচা <b>{bn(summary.weak)}</b>, শুরু হয়নি <b>{bn(summary.new)}</b>
          </p>
        </div>
        {recommend.length ? (
          <ol className="mt-4 grid gap-px border-y-[1.5px] border-line md:grid-cols-3 md:divide-x-[1.5px] md:divide-line">
            {recommend.map((r) => (
              <li key={r.slug} className="flex flex-col py-4 max-md:border-b-[1.5px] max-md:border-line max-md:last:border-0 md:px-5 md:first:pl-0 md:last:pr-0">
                <p className="text-sm font-bold text-deep">{KIND_BN[r.kind]}</p>
                <p className="text-lg leading-snug font-bold">{r.title}</p>
                <p className="text-sm text-muted">{r.titleBn}</p>
                <div className="mt-2">
                  <MasteryBar mastery={r.mastery} status={r.status} />
                </div>
                <p className="mt-1.5 text-sm">{r.whyBn}</p>
                {r.example ? (
                  <p className="mt-2 text-sm">
                    <span className="block text-muted line-through decoration-bad">{r.example.said}</span>
                    <b className="block">{r.example.fixed}</b>
                  </p>
                ) : null}
                <p className="mt-auto flex flex-wrap gap-x-5 pt-3">
                  <Link href={`/smart-practice?skill=${r.slug}`} className="link">
                    অনুশীলন করি
                  </Link>
                  <Link href={`/grammar/${r.slug}`} className="link">
                    পাঠটা পড়ি
                  </Link>
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-2">আপনার লেভেলের সব নিয়ম আয়ত্তে। পরের লেভেলের পাঠ শুরু করুন।</p>
        )}
        <Link href="/smart-practice" className="btn-primary mt-5 px-6 text-lg">
          সবগুলো মিশিয়ে দশটা প্রশ্ন
          <Icon name="arrow-right" />
        </Link>
      </section>

      <section aria-label="সব নিয়ম">
        {LEVEL_NAMES.map((name, level) => {
          const list = skills.filter((s) => s.level === level);
          if (!list.length) return null;
          const avg = Math.round(list.reduce((a, s) => a + s.mastery, 0) / list.length);
          return (
            <details key={level} data-l={level} className="group border-t-[1.5px] border-line last:border-b-[1.5px]" open={level === data.level}>
              <summary className="flex list-none items-center gap-3 py-3.5">
                <span className="rounded-lg bg-flag px-2.5 pt-0.5 pb-1 text-xl leading-tight font-bold">{name}</span>
                <span className="flex-1 font-bold">{bn(list.length)}টা নিয়ম</span>
                <span className="text-sm text-muted">গড়ে {bn(avg)}%</span>
                <Icon name="down" className="transition group-open:rotate-180" />
              </summary>
              <ul className="pb-4">
                {list.map((s) => (
                  <li key={s.slug} className="grid items-center gap-x-6 gap-y-1 border-t-[1.5px] border-line py-2.5 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto]">
                    <div className="min-w-0">
                      <Link href={`/grammar/${s.slug}`} className="leading-snug font-bold hover:underline">
                        {s.title}
                      </Link>
                      <p className="text-sm leading-snug text-muted">
                        {s.titleBn}
                        {s.speakWrong ? `, কথায় ${bn(s.speakWrong)} বার ভুল` : ""}
                      </p>
                    </div>
                    <MasteryBar mastery={s.mastery} status={s.evidence ? s.status : "new"} />
                    <p className="flex items-center gap-4 text-sm">
                      <span className={`w-16 ${s.trend > 0 ? "text-good" : s.trend < 0 ? "text-bad" : "text-muted"}`} title="গত ১৪ দিনে বদল">
                        {s.trend > 0 ? `+${bn(s.trend)}` : s.trend < 0 ? `−${bn(-s.trend)}` : s.evidence ? "একই" : "নতুন"}
                      </span>
                      <Link href={`/smart-practice?skill=${s.slug}`} className="link">
                        অনুশীলন
                      </Link>
                    </p>
                  </li>
                ))}
              </ul>
            </details>
          );
        })}
      </section>

      <details className="rounded-2xl bg-paper px-5 py-4">
        <summary className="font-bold">হিসাবটা কীভাবে হয়</summary>
        <div className="mt-3 max-w-3xl space-y-2.5">
          <p>
            প্রতিটা নিয়মের জন্য একটা ML মডেল (Bayesian Knowledge Tracing) ধরে রাখে আপনি সেটা জানেন, তার সম্ভাবনা কত। ঠিক উত্তরে বাড়ে, ভুলে কমে। তবে জানা মানুষও মাঝে মাঝে অসাবধানে ভুল করে, আবার না জেনেও আন্দাজে ঠিক হয়, মডেল সেটা মাথায় রাখে। কথা বলার ভুলের ওজন একটু কম, কারণ সেটা মাপা কঠিন।
          </p>
          <p>যে নিয়ম এখনো ধরেননি, তার শুরুর মান আসে আপনার লেভেল আর কাছাকাছি নিয়মগুলোয় আপনি কেমন করছেন, তা থেকে।</p>
          {model ? (
            <p className="text-muted">
              এখন {bn(model.topics)}টা নিয়মে {bn(model.questions.quiz + model.questions.book + model.questions.ai)}টা প্রশ্ন আছে; মডেল শিখেছে {bn(model.answers)}টা উত্তর থেকে।
              {model.quality?.model.auc != null ? ` আগে থেকে বলে দেওয়া উত্তর কতটা মেলে (AUC): ${bn(Number(model.quality.model.auc.toFixed(2)))}।` : ""}
            </p>
          ) : null}
        </div>
      </details>
    </div>
  );
}
