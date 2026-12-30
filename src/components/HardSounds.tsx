"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getHardSounds, getSound } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import type { HardSound, SoundLesson } from "@/lib/types";
import { Bar } from "./Bar";
import { useLevels } from "./CourseProvider";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";
import { Shadowing } from "./Shadowing";
import { speak } from "./SpeakButton";

// "Your hard sounds": every AI pronunciation check (and shadowing try) is
// evidence for the pronunciation model (backend soundModel.js), which gives
// each sound a mastery: the chance the learner says it right on a typical
// word, weighing recent tries more and knowing which words are hard for
// everyone. The weakest sounds come first, with the very words that went
// wrong, words other learners find hard, and a drill made from them.

/** Enough tries to judge, and the model says it is not yet reliable. */
const isWeak = (s: HardSound) => s.tries >= 3 && (s.mastery != null ? s.mastery < 80 : s.rate >= 20);
const masteryOf = (s: HardSound) => s.mastery ?? 100 - s.rate;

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
    <div className="mt-5 max-w-2xl">
      <Shadowing lines={lines} storeKey={`drill-${s.sound}`} intro="আগে যে শব্দগুলোতে আপনার ভুল হয়েছে, তারপর এই ধ্বনির বাক্য। শুনুন, তারপর বলুন; ঠিক হলে শব্দটা তালিকা থেকে সরে যাবে।" />
    </div>
  );
}

function Words({ label, words }: { label: string; words: string[] }) {
  if (!words.length) return null;
  return (
    <p className="mt-2 flex flex-wrap items-center gap-1.5 text-sm">
      <span className="text-muted">{label}</span>
      {words.map((w) => (
        <button key={w} type="button" className="inline-flex items-center gap-1 rounded-md border-[1.5px] border-line px-2 pb-0.5 font-bold hover:border-ink" onClick={() => speak(w, 0.7)} title="শুনুন">
          <Icon name="speaker" className="size-4" />
          {w}
        </button>
      ))}
    </p>
  );
}

export function HardSoundsCard({ userId }: { userId?: string }) {
  const { user } = useLearner();
  const id = userId ?? user?.id;
  const levels = useLevels();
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
  if (!data) return <div className="h-32 animate-pulse rounded-2xl bg-paper" aria-busy="true" />;

  const weak = data.sounds.filter(isWeak).slice(0, 4);
  const fine = data.sounds.filter((s) => s.tries >= 3 && !isWeak(s));
  const lessonOf = (slug: string) => levels.flatMap((l) => l.chapters.flatMap((c) => c.steps)).find((s) => s.kind === "sounds" && s.slug === slug)?.href;

  return (
    <section className="rounded-2xl border-[1.5px] border-edge p-5 sm:p-6" aria-labelledby="hard-sounds">
      <h2 id="hard-sounds" className="text-xl">
        আপনার কঠিন ধ্বনি
      </h2>
      {!data.attempts ? (
        <p className="mt-1 max-w-2xl">এখনো হিসাব নেই। উচ্চারণের পাঠে মাইকে বলে মিলিয়ে নিলে এখানে দেখা যাবে কোন ধ্বনিতে বারবার ভুল হচ্ছে, আর সেই শব্দগুলোর আলাদা অনুশীলন তৈরি হবে।</p>
      ) : !weak.length ? (
        <p className="mt-1 flex items-center gap-2 font-bold text-good">
          <Icon name="check" />
          আপনার বলা {bn(data.attempts)}টা শব্দ দেখা হয়েছে, কোনো ধ্বনিতে বারবার ভুল নেই।
        </p>
      ) : (
        <>
          <p className="text-muted">আপনার বলা {bn(data.attempts)}টা শব্দ থেকে হিসাব।</p>
          <ul className="mt-3 divide-y-[1.5px] divide-line border-t-[1.5px] border-line">
            {weak.map((s) => {
              const lesson = s.lesson ? lessonOf(s.lesson) : undefined;
              return (
                <li key={s.sound} className="py-4">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="text-lg font-bold">{s.label}</span>
                    <Bar value={masteryOf(s) / 100} label={`${s.label}: ${masteryOf(s)}% ঠিক হয়`} fill="bg-flag" className="h-3 w-32 sm:w-48" />
                    <span className="text-sm font-bold">{bn(masteryOf(s))}% ঠিক হয়</span>
                    <span className="text-sm text-muted">
                      {bn(s.tries)} বারে {bn(s.misses)} বার ভুল
                      {s.everyone != null ? `, সবার গড় ${bn(s.everyone)}%` : ""}
                    </span>
                  </div>
                  <Words label="আপনার ভুল:" words={s.words} />
                  <Words label="অন্যদেরও ভুল হয়:" words={s.practice ?? []} />
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" className={drill === s.sound ? "btn-ghost" : "btn-primary"} aria-expanded={drill === s.sound} onClick={() => setDrill(drill === s.sound ? null : s.sound)}>
                      <Icon name={drill === s.sound ? "up" : "mic"} />
                      {drill === s.sound ? "অনুশীলন বন্ধ করুন" : "এই শব্দগুলো বলুন"}
                    </button>
                    {lesson ? (
                      <Link href={lesson} className="btn-ghost">
                        মুখ কীভাবে নাড়াবেন
                      </Link>
                    ) : null}
                  </div>
                  {drill === s.sound ? <PersonalDrill s={s} /> : null}
                </li>
              );
            })}
          </ul>
        </>
      )}
      {fine.length ? <p className="mt-2 text-sm text-muted">ভালো চলছে: {fine.map((s) => `${s.label} ${bn(masteryOf(s))}%`).join(", ")}</p> : null}
    </section>
  );
}
