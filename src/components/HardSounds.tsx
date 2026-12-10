"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getHardSounds, getSound } from "@/lib/api";
import type { HardSound, SoundLesson } from "@/lib/types";
import { useLearner } from "./LearnerProvider";
import { Shadowing } from "./Shadowing";
import { speak } from "./SpeakButton";

// "Your hard sounds": every AI pronunciation check (and shadowing try) is
// evidence for the pronunciation model (backend soundModel.js), which gives
// each sound a mastery: the chance the learner says it right on a typical
// word, weighing recent tries more and knowing which words are hard for
// everyone. The weakest sounds come first, with the very words that went
// wrong, words other learners find hard, and a drill made from them.

const bn = (n: number) => n.toLocaleString("bn-BD");
/** Enough tries to judge, and the model says it is not yet reliable. */
const isWeak = (s: HardSound) => s.tries >= 3 && (s.mastery != null ? s.mastery < 80 : s.rate >= 20);
const SURE_BN = { low: "আরও যাচাই লাগবে", medium: "মোটামুটি নিশ্চিত", high: "নিশ্চিত" } as const;

function PersonalDrill({ s }: { s: HardSound }) {
  const [lesson, setLesson] = useState<SoundLesson | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!s.lesson) return;
    let alive = true;
    getSound(s.lesson).then(
      (l) => alive && setLesson(l),
      () => alive && setFailed(true)
    );
    return () => {
      alive = false;
    };
  }, [s.lesson]);
  if (s.lesson && !lesson && !failed) return <div className="h-40 animate-pulse rounded-2xl bg-paper" />;
  const lines = [
    ...s.words.slice(0, 5).map((w) => ({ en: w })),
    ...(s.practice ?? []).slice(0, 3).map((w) => ({ en: w })),
    ...(lesson?.practice ?? []).slice(0, 3).map(([en, bnText]) => ({ en, bn: bnText })),
  ];
  return (
    <Shadowing
      lines={lines}
      storeKey={`drill-${s.sound}`}
      title={`🎯 নিজের ড্রিল: ${s.label}`}
      intro="আগে আপনার ভুল হওয়া শব্দগুলো, তারপর এই ধ্বনির বাক্য। শুনুন, তারপর বলুন; ঠিক হলে শব্দটা তালিকা থেকে সরে যাবে।"
    />
  );
}

export function HardSoundsCard({ userId }: { userId?: string }) {
  const { user } = useLearner();
  const id = userId ?? user?.id;
  const [data, setData] = useState<{ sounds: HardSound[]; attempts: number } | null>(null);
  const [drill, setDrill] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    getHardSounds(id).then(
      (d) => alive && setData(d),
      () => alive && setData({ sounds: [], attempts: 0 })
    );
    return () => {
      alive = false;
    };
  }, [id]);

  if (!id) return null;
  if (!data) return <div className="card h-40 animate-pulse" aria-busy="true" />;

  const weak = data.sounds.filter(isWeak).slice(0, 4);
  const fine = data.sounds.filter((s) => s.tries >= 3 && !isWeak(s));
  const open = weak.find((s) => s.sound === drill) ?? null;

  return (
    <section className="card space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">🎙️ আপনার কঠিন ধ্বনি</h2>
        <p className="bn text-sm text-muted">AI উচ্চারণ যাচাই আর শ্যাডোয়িংয়ের {bn(data.attempts)}টা শব্দ-চেষ্টা থেকে, ML মডেলে</p>
      </div>

      {!data.attempts ? (
        <p className="bn rounded-xl bg-paper p-3 text-sm text-muted">
          এখনো হিসাব নেই। দিনের পাঠ বা{" "}
          <Link href="/sounds" className="font-semibold text-brand underline">
            উচ্চারণের পাঠে
          </Link>{" "}
          🎯 AI উচ্চারণ যাচাই করলে, বা কথোপকথনে শ্যাডোয়িং করলে, এখানে দেখাবে কোন ধ্বনিতে বারবার ভুল হচ্ছে।
        </p>
      ) : !weak.length ? (
        <p className="bn rounded-xl bg-good-soft p-3 text-sm text-good">
          ✓ এখন পর্যন্ত কোনো ধ্বনিতে বারবার ভুল নেই। আরও যাচাই করলে হিসাব আরও ঠিক হবে।
        </p>
      ) : (
        <ul className="space-y-3">
          {weak.map((s) => (
            <li key={s.sound} className="rounded-2xl bg-paper p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{s.label}</span>
                <span className="text-xs text-muted">
                  {bn(s.tries)} বারে {bn(s.misses)} বার ঠিক শোনা যায়নি
                </span>
                <span className="ml-auto text-sm font-bold text-warn" title="মডেলের হিসাবে সাধারণ একটা শব্দে ঠিক বলার সম্ভাবনা">
                  আয়ত্ত {bn(s.mastery ?? 100 - s.rate)}%
                </span>
              </div>
              <div className="mt-1.5 h-2 rounded-full bg-line" role="img" aria-label={`আয়ত্ত ${bn(s.mastery ?? 100 - s.rate)}%`}>
                <div className="h-2 rounded-full bg-warn" style={{ width: `${Math.max(4, s.mastery ?? 100 - s.rate)}%` }} />
              </div>
              {s.mastery != null && s.everyone != null ? (
                <p className="bn mt-1 text-xs text-muted">
                  {SURE_BN[s.sure ?? "low"]} · সব শিক্ষার্থীর গড় {bn(s.everyone)}%{s.mastery < s.everyone - 5 ? " — আপনার জন্য এটা বেশি কঠিন" : ""}
                </p>
              ) : null}
              {s.words.length ? (
                <p className="mt-2 flex flex-wrap items-center gap-1.5 text-sm">
                  <span className="text-muted">যে শব্দে ভুল:</span>
                  {s.words.map((w) => (
                    <button key={w} type="button" className="chip bg-white hover:text-brand" onClick={() => speak(w, 0.7)} title="শুনুন">
                      🔊 {w}
                    </button>
                  ))}
                </p>
              ) : null}
              {s.practice?.length ? (
                <p className="mt-2 flex flex-wrap items-center gap-1.5 text-sm">
                  <span className="text-muted">অন্যদেরও যেখানে ভুল হয়:</span>
                  {s.practice.map((w) => (
                    <button key={w} type="button" className="chip bg-white hover:text-brand" onClick={() => speak(w, 0.7)} title="শুনুন">
                      🔊 {w}
                    </button>
                  ))}
                </p>
              ) : null}
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" className={drill === s.sound ? "btn-ghost" : "btn-primary"} onClick={() => setDrill(drill === s.sound ? null : s.sound)}>
                  {drill === s.sound ? "ড্রিল বন্ধ" : "🎯 নিজের ড্রিল"}
                </button>
                {s.lesson ? (
                  <Link href={`/sounds/${s.lesson}`} className="btn-ghost">
                    📖 মুখ কীভাবে নাড়াবেন
                  </Link>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}

      {open ? <PersonalDrill key={open.sound} s={open} /> : null}

      {fine.length ? (
        <p className="text-xs text-muted">
          ভালো চলছে: {fine.map((s) => `${s.label} (আয়ত্ত ${bn(s.mastery ?? 100 - s.rate)}%)`).join(" · ")}
        </p>
      ) : null}
    </section>
  );
}
