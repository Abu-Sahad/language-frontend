"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveTest } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { celebrate } from "@/lib/celebrate";
import type { Question, TestInfo } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";
import { Options, Sheet, Verdict } from "./Sheet";
import { SpeakButton } from "./SpeakButton";

/** One sitting of a test. Kept in the browser with its questions, so a reload goes on with it. */
type Sitting = { questions: Question[]; index: number; picked: number | null; score: number; missed: number[]; finished: boolean };

const isSitting = (v: unknown): v is Sitting => {
  const s = v as Sitting;
  return (
    typeof v === "object" && v !== null && Array.isArray(s.questions) && s.questions.length > 0 &&
    Number.isInteger(s.index) && s.index >= 0 && s.index < s.questions.length && Array.isArray(s.missed)
  );
};

export function Quiz({ test, questions: fresh, back }: { test: TestInfo; questions: Question[]; back: { href: string; label: string } }) {
  const router = useRouter();
  const { learnerId, setTestResult } = useLearner();
  const [sitting, setSitting, clearSitting] = useStoredState<Sitting>(`test.${test.id}`, { questions: fresh, index: 0, picked: null, score: 0, missed: [], finished: false }, isSitting);
  const [note, setNote] = useState<string | null>(null);

  const { questions, index, picked, score, finished } = sitting;
  const q = questions[index];

  function choose(i: number) {
    if (picked !== null) return;
    const ok = i === q.answer;
    setSitting({ ...sitting, picked: i, score: score + (ok ? 1 : 0), missed: ok ? sitting.missed : [...sitting.missed, index] });
  }

  async function next() {
    if (index + 1 < questions.length) return setSitting({ ...sitting, index: index + 1, picked: null });
    setSitting({ ...sitting, finished: true });
    if (score >= questions.length * 0.8) celebrate({ pieces: 60 });
    if (!learnerId) return setNote("নাম দেননি, তাই ফল সেভ হয়নি।");
    try {
      const result = await saveTest(learnerId, test.id, score, questions.length);
      setTestResult(test.id, result);
      setNote(`সেভ হয়েছে। আপনার সেরা ফল ${bn(result.best)}/${bn(result.total)}।`);
    } catch (e) {
      setNote(e instanceof Error ? e.message : "ফল সেভ হয়নি।");
    }
  }

  if (finished) {
    const passed = score >= questions.length * 0.8;
    const missed = sitting.missed.map((i) => questions[i]).filter(Boolean);
    return (
      <div className="animate-rise space-y-6">
        <div className="overflow-hidden rounded-2xl border-[1.5px] border-edge px-5 pt-3 pb-5">
          <p className="ruled -mx-5 px-5 text-5xl font-bold">
            {bn(score)}/{bn(questions.length)}
          </p>
          <p className="mt-3 text-lg font-bold">{passed ? "পাস। সামনের পাঠের জন্য আপনি তৈরি।" : "আরেকটু রিভিশন দরকার। নিচের শব্দগুলো দেখে আবার দিন।"}</p>
          {note ? <p className="text-sm text-muted">{note}</p> : null}
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={back.href} className={passed ? "btn-primary" : "btn-ghost"}>
              পাঠে ফিরে যান
            </Link>
            <button
              type="button"
              className={passed ? "btn-ghost" : "btn-primary"}
              onClick={() => {
                clearSitting();
                setNote(null);
                router.refresh();
              }}
            >
              <Icon name="repeat" />
              নতুন প্রশ্নে আবার
            </button>
          </div>
        </div>
        {missed.length ? (
          <section>
            <h2 className="text-xl">যেগুলো ভুল হয়েছে</h2>
            <ul className="mt-2 divide-y-[1.5px] divide-line border-y-[1.5px] border-line">
              {missed.map((m) => (
                <li key={`${m.id}-${m.prompt}`} className="flex items-center justify-between gap-2 py-1.5">
                  <span>
                    <b>{m.prompt}</b> · {m.options[m.answer]}
                  </span>
                  <SpeakButton text={m.speak} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between text-sm font-bold">
        <span>
          প্রশ্ন {bn(index + 1)}/{bn(questions.length)}
        </span>
        <span className="text-good">{bn(score)}টা ঠিক</span>
      </div>
      <div className="mt-1.5 h-2.5 overflow-hidden rounded-full border-[1.5px] border-edge" role="progressbar" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={index}>
        <div className="h-full bg-ink transition-[width]" style={{ width: `${(index / questions.length) * 100}%` }} />
      </div>
      <div key={index} className="mt-5 animate-slide">
        <p className="font-bold">{q.askBn}</p>
        <Sheet>
          <div className="flex items-center gap-1">
            <p className={`${q.promptLang === "en" ? "ruled -ml-4 flex-1 pl-4" : "py-2"} text-[1.75rem] font-bold`}>{q.prompt}</p>
            {q.promptLang === "en" ? <SpeakButton text={q.prompt} /> : null}
          </div>
        </Sheet>
        <Options options={q.options} right={q.answer} picked={picked} onPick={choose} className="grid gap-2 sm:grid-cols-2" />
        {picked !== null ? (
          <div className="mt-4 flex animate-rise flex-wrap items-center justify-between gap-3" aria-live="polite">
            <Verdict ok={picked === q.answer} />
            <span className="flex items-center gap-2">
              <SpeakButton text={q.speak} label="শুনুন" />
              { }
              <button type="button" autoFocus className="btn-primary" onClick={() => void next()}>
                {index + 1 < questions.length ? "পরেরটা" : "ফল দেখুন"}
                <Icon name="arrow-right" />
              </button>
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
