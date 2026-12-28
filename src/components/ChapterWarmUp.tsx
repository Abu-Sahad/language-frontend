"use client";

import Link from "next/link";
import { useState } from "react";
import { answerPractice } from "@/lib/api";
import type { WarmUp } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { useLearner } from "./LearnerProvider";
import { fitsQuestions, QuestionList, type Picked } from "./QuestionList";
import { speak, SpeakButton } from "./SpeakButton";

const bn = (n: number) => n.toLocaleString("bn-BD");

/**
 * Remembering before learning: a few lines to say from the Bangla and a few
 * questions, from the chapters 1, 2, 4 and 8 places back. Closed until the
 * learner starts it. Not a test: the answers only feed the skills map.
 */
export function ChapterWarmUp({ n, warmUp: { say, questions } }: { n: number; warmUp: WarmUp }) {
  const { user } = useLearner();
  const blank: Picked = questions.map(() => null);
  const [picked, setPicked, clearPicked] = useStoredState<Picked>(`warmup.${n}`, blank, fitsQuestions(questions));
  const [open, setOpen] = useState(false);
  const [round, setRound] = useState(0);

  const answered = picked.filter((p) => p !== null).length;
  const score = picked.filter((p, i) => p === questions[i].answer).length;
  const finished = answered === questions.length;

  function choose(qi: number, oi: number) {
    if (picked[qi] !== null) return;
    setPicked(picked.map((p, i) => (i === qi ? oi : p)));
    const { item } = questions[qi];
    if (item && user) void answerPractice(user.id, item, oi, "quiz").catch(() => {});
  }

  function toggle() {
    if (finished && !open) {
      clearPicked();
      setRound((r) => r + 1);
    }
    setOpen(!open);
  }

  return (
    <section className="card" aria-labelledby="warm-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 basis-72">
          <h2 id="warm-up" className="text-xl font-semibold">
            🧠 আগের পড়া মনে আছে?
          </h2>
          <p className={`bn mt-1 ${finished ? "font-semibold text-good" : "text-muted"}`}>
            {finished
              ? `✓ ঝালাই হয়ে গেছে: ${bn(questions.length)}টার মধ্যে ${bn(score)}টা ঠিক।`
              : `আগের অধ্যায় থেকে ${bn(say.length)}টা কথা আর ${bn(questions.length)}টা প্রশ্ন, ২–৩ মিনিট। মাঝে মাঝে ফিরে দেখলে শেখা জিনিস মনে থাকে।`}
          </p>
        </div>
        <button type="button" className={open || finished ? "btn-ghost" : "btn-primary"} aria-expanded={open} onClick={toggle}>
          {open ? "ভাঁজ করুন" : finished ? "আবার করুন" : answered ? "চালিয়ে যান" : "শুরু করুন"}
        </button>
      </div>

      {open ? (
        <div className="mt-5 space-y-6 border-t border-line pt-5">
          <div>
            <h3 className="font-semibold">১. বাংলা দেখে ইংরেজিতে বলুন</h3>
            <p className="bn text-sm text-muted">আগে জোরে বলুন, তারপর মিলিয়ে নিন। হুবহু না মিললেও মানে ঠিক থাকলেই চলবে।</p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {say.map((s, i) => (
                <SayCard key={`${round}-${i}`} line={s} />
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-semibold">২. ঠিক উত্তরটা বাছুন</h3>
            <QuestionList
              questions={questions}
              picked={picked}
              onChoose={choose}
              after={(q, right) =>
                right ? null : (
                  <Link href={q.from.href} className="mt-1 inline-block text-sm font-semibold text-brand hover:underline">
                    আবার দেখে নিন: {q.from.label} →
                  </Link>
                )
              }
            />
          </div>
          {finished ? (
            <div className="flex flex-wrap items-center gap-3 rounded-xl bg-paper p-4">
              <p className="bn font-semibold">
                {bn(questions.length)}টার মধ্যে {bn(score)}টা ঠিক। {score === questions.length ? "দারুণ! 🎉" : "যেটা ভুল হলো, সেটার পাঠ একবার দেখে নিলেই হবে।"}
              </p>
              <button type="button" className="btn-primary ml-auto" onClick={() => setOpen(false)}>
                এবার নতুন পড়া →
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

/** One line to say; the English appears, and is spoken, after the learner has tried. */
function SayCard({ line }: { line: WarmUp["say"][number] }) {
  const [shown, setShown] = useState(false);
  return (
    <li className="rounded-xl border border-line p-3">
      <div className="flex items-start justify-between gap-3">
        <p className="bn font-medium">{line.bn}</p>
        <Link href={`/chapter/${line.chapter}`} className="shrink-0 pt-0.5 text-xs text-muted hover:text-brand hover:underline">
          অধ্যায় {bn(line.chapter)}
        </Link>
      </div>
      {shown ? (
        <div className="mt-1 flex items-center justify-between gap-2">
          <p className="font-semibold text-brand">{line.en}</p>
          <SpeakButton text={line.en} />
        </div>
      ) : (
        <button
          type="button"
          className="mt-1 py-1 text-sm font-semibold text-brand hover:underline"
          onClick={() => {
            setShown(true);
            speak(line.en);
          }}
        >
          বলেছি, মিলিয়ে দেখি
        </button>
      )}
    </li>
  );
}
