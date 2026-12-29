"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { bnNum } from "@/lib/bn";
import { useLearner } from "@/components/LearnerProvider";
import { KIND_BN, MasteryBar } from "@/components/SkillsCard";
import { getSkillModel, getSkills } from "@/lib/api";
import type { Skill, SkillModel, SkillsOverview } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";

const LEVEL_NAMES = ["Starter", "A1", "A2", "B1−", "B1", "B2", "C1"];
const STATUS_CHIP: Record<Skill["status"], string> = {
  strong: "bg-good-soft text-good",
  learning: "bg-brand-soft text-brand",
  weak: "bg-warn-soft text-warn",
  new: "bg-paper text-muted",
};

export default function SkillsPage() {
  const { user, loading } = useLearner();
  return (
    <div className="space-y-6">
      <PageHeader
        path="/skills"
        icon="🗺️"
        title="আপনার grammar দক্ষতার মানচিত্র"
        intro="প্রতিটা grammar টপিক (A1 থেকে C1) আপনি কতটা পারেন, তার হিসাব। পাঠের যাচাই, স্মার্ট অনুশীলন, লেভেল টেস্ট, tense অনুশীলন আর AI শিক্ষক/পার্টনারের সাথে কথা বলার সময়ের ভুল, সব জায়গার প্রমাণ মিলিয়ে একটা ML মডেল প্রতিটা উত্তরের পর হিসাব নতুন করে করে। অনেক দিন অনুশীলন না করলে আয়ত্ত একটু একটু কমে, যেমন মানুষের মনে হয়।"
      />
      {loading ? (
        <div className="card h-64 animate-pulse" aria-busy="true" />
      ) : user ? (
        <SkillMap key={user.id} userId={user.id} />
      ) : (
        <div className="card">
          <p className="text-lg font-semibold">দক্ষতার মানচিত্র দেখতে আগে প্রোফাইল খুলুন</p>
          <Link href="/" className="btn-primary mt-4">
            হোম পাতায় নাম দিয়ে শুরু করুন
          </Link>
        </div>
      )}
    </div>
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

  if (error) return <p className="card text-bad">{error}</p>;
  if (!data) return <div className="card h-64 animate-pulse" aria-busy="true" />;
  const { summary, recommend, skills } = data;
  const practised = skills.filter((s) => s.evidence > 0).length;

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="সংক্ষেপে">
        {(
          [
            ["strong", "আয়ত্তে", "৮০%+"],
            ["learning", "শিখছেন", "৫০–৮০%"],
            ["weak", "দুর্বল", "৫০%-এর কম"],
            ["new", "শুরু হয়নি", "এখনো প্রমাণ নেই"],
          ] as const
        ).map(([k, label, sub]) => (
          <div key={k} className="card text-center">
            <p className="text-3xl font-bold">{bnNum(summary[k])}</p>
            <p className="font-semibold">{label}</p>
            <p className="text-xs text-muted">{sub}</p>
          </div>
        ))}
      </section>

      <section className="card space-y-4" aria-labelledby="next-h">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="next-h" className="text-xl font-bold">
            🎯 এখন যা অনুশীলন করলে সবচেয়ে লাভ
          </h2>
          <span className="text-sm text-muted">আপনার উত্তর দেখাচ্ছে লেভেল: {data.levelCode}</span>
        </div>
        {recommend.length ? (
          <ul className="grid gap-4 md:grid-cols-3">
            {recommend.map((r) => (
              <li key={r.slug} className="rounded-2xl border border-line p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{r.title}</p>
                    <p className="bn text-sm text-muted">{r.titleBn}</p>
                  </div>
                  <span className="chip shrink-0 bg-paper text-xs">{KIND_BN[r.kind]}</span>
                </div>
                <div className="mt-3">
                  <MasteryBar mastery={r.mastery} status={r.status} />
                </div>
                <p className="bn mt-2 text-sm">{r.whyBn}</p>
                {r.example ? (
                  <p className="mt-2 rounded-xl bg-paper p-2 text-sm">
                    <span className="text-bad line-through decoration-1">{r.example.said}</span>
                    <br />
                    <span className="text-good">✓ {r.example.fixed}</span>
                  </p>
                ) : null}
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link href={`/smart-practice?skill=${r.slug}`} className="btn-primary text-sm">
                    ▶ অনুশীলন
                  </Link>
                  <Link href={`/grammar/${r.slug}`} className="btn-ghost text-sm">
                    📖 পাঠ
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="bn text-muted">দারুণ! আপনার লেভেলের সব টপিক আয়ত্তে। পরের লেভেলের পাঠ শুরু করুন।</p>
        )}
        <Link href="/smart-practice" className="btn-primary w-full justify-center py-3 text-lg">
          🎯 স্মার্ট অনুশীলন শুরু করুন (১০ প্রশ্ন, দুর্বল জায়গা মিলিয়ে)
        </Link>
      </section>

      <section className="space-y-4" aria-label="সব টপিক">
        {LEVEL_NAMES.map((name, level) => {
          const list = skills.filter((s) => s.level === level);
          if (!list.length) return null;
          const avg = Math.round(list.reduce((a, s) => a + s.mastery, 0) / list.length);
          return (
            <details key={level} className="card reveal group" open={level <= data.level + 1}>
              <summary className="flex cursor-pointer items-center justify-between gap-3">
                <span className="text-lg font-bold">
                  {name} <span className="text-sm font-normal text-muted">· {bnNum(list.length)}টা টপিক</span>
                </span>
                <span className="text-sm text-muted">গড় আয়ত্ত {bnNum(avg)}%</span>
              </summary>
              <ul className="mt-3 divide-y divide-line">
                {list.map((s) => (
                  <li key={s.slug} className="grid gap-1 py-2.5 sm:grid-cols-[1.3fr_1fr_auto] sm:items-center sm:gap-4">
                    <div className="min-w-0">
                      <Link href={`/grammar/${s.slug}`} className="font-medium hover:text-brand">
                        {s.title}
                      </Link>
                      <span className={`chip ml-2 text-xs ${STATUS_CHIP[s.status]}`}>{s.statusBn}</span>
                      <p className="bn truncate text-xs text-muted">
                        {s.titleBn}
                        {s.evidence ? ` · ${bnNum(s.evidence)}টা প্রমাণ` : ""}
                        {s.speakWrong ? ` · কথায় ${bnNum(s.speakWrong)} ভুল` : ""}
                      </p>
                    </div>
                    <MasteryBar mastery={s.mastery} status={s.status} />
                    <div className="flex items-center gap-3 text-sm">
                      <span className={`w-12 tabular-nums ${s.trend > 0 ? "text-good" : s.trend < 0 ? "text-bad" : "text-muted"}`} title="গত ১৪ দিনে বদল">
                        {s.trend > 0 ? `▲${bnNum(s.trend)}` : s.trend < 0 ? `▼${bnNum(-s.trend)}` : "—"}
                      </span>
                      <Link href={`/smart-practice?skill=${s.slug}`} className="font-semibold text-brand underline">
                        অনুশীলন
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            </details>
          );
        })}
      </section>

      <details className="card">
        <summary className="cursor-pointer font-semibold">🧠 মডেলটা কীভাবে কাজ করে</summary>
        <div className="bn mt-3 space-y-2 text-sm">
          <p>
            <b>Bayesian Knowledge Tracing:</b> প্রতিটা টপিকের জন্য মডেল রাখে “আপনি এটা জানেন” এর সম্ভাবনা। ঠিক উত্তরে বাড়ে, ভুলে কমে — তবে
            হিসাব করে যে জানা মানুষও মাঝে মাঝে অসাবধানে ভুল করে (slip), আর না জেনেও আন্দাজে ঠিক হয় (৩টা অপশনে ৩৩%)। কথা বলার ভুল কম ওজন পায়,
            কারণ সেটার হিসাব একটু অনিশ্চিত।
          </p>
          <p>
            <b>নিজে শেখে:</b> শেখার হার আর slip সব শিক্ষার্থীর উত্তর থেকে মডেল নিজে মেলায়, আর প্রত্যেক শিক্ষার্থীর শেষ ২০% উত্তর আগে থেকে
            অনুমান করে যাচাই করে কতটা ঠিক বলছে।
          </p>
          <p>
            <b>আন্দাজ:</b> যে টপিক এখনো অনুশীলন করেননি, তার শুরুর মান আসে আপনার লেভেল আর একই লেভেলের অন্য টপিকে আপনি কেমন করছেন তা থেকে।
          </p>
          {model ? (
            <p className="text-muted">
              এখন: {bnNum(model.topics)}টা টপিক · প্রশ্ন: পাঠের {bnNum(model.questions.quiz)} + বইয়ের ধাঁচে {bnNum(model.questions.book)} + AI-লেখা (যাচাই করা){" "}
              {bnNum(model.questions.ai)} · {bnNum(model.answers)}টা উত্তর থেকে শেখা · শেখার হার {model.params.learn}, slip {model.params.slip}
              {model.quality?.model.auc != null ? ` · আগাম অনুমানের নির্ভুলতা (AUC) ${model.quality.model.auc.toFixed(2)}` : ""} · আপনার {bnNum(practised)}টা টপিকে
              প্রমাণ আছে
            </p>
          ) : null}
        </div>
      </details>
    </div>
  );
}
