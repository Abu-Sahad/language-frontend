"use client";

import Link from "next/link";
import { useState } from "react";
import { bnNum } from "@/lib/bn";
import { answerPractice, markDone } from "@/lib/api";
import type { ChapterQuestion, DoneKind } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { useLearner } from "./LearnerProvider";
import { NextStepAfter } from "./NextStepAfter";
import { fitsQuestions, QuestionList, type Picked } from "./QuestionList";

/**
 * A short multiple-choice check. Each answer shows right/wrong at once;
 * finishing it records the lesson as done (XP the first time). With
 * `passMark`, it is recorded only when at least that many are right.
 * Answers are kept in the browser, so a reload doesn't lose them.
 */
export function LessonQuiz({
  kind,
  slug,
  questions,
  title = "নিজেকে যাচাই করুন",
  passMark,
  after,
}: {
  kind: DoneKind;
  slug: string;
  questions: ChapterQuestion[];
  title?: string;
  passMark?: number;
  /** Chapter tests: where to go once it is passed. */
  after?: { href: string; label: string };
}) {
  const { user, learnerId, refresh } = useLearner();
  const blank: Picked = questions.map(() => null);
  const [picked, setPicked, clearPicked] = useStoredState<Picked>(`quiz.${kind}.${slug}`, blank, fitsQuestions(questions));
  const [xp, setXp] = useState<number | null>(null);
  const [unsaved, setUnsaved] = useState(false);

  const answered = picked.filter((p) => p !== null).length;
  const score = picked.filter((p, i) => p === questions[i].answer).length;
  const finished = answered === questions.length;
  const alreadyDone = !!user?.done[kind]?.includes(slug);
  const passed = passMark === undefined || score >= passMark;

  function choose(qi: number, oi: number) {
    if (picked[qi] !== null) return;
    const next = picked.map((p, i) => (i === qi ? oi : p));
    setPicked(next);
    // A grammar lesson's quiz answer is evidence for the skill model (দক্ষতার মানচিত্র).
    if (kind === "grammar" && learnerId) void answerPractice(learnerId, `q-${slug}-${qi}`, oi, "quiz").catch(() => {});
    // Chapter tests use questions of the practice bank, which feed the same model.
    const item = questions[qi].item;
    if (item && learnerId) void answerPractice(learnerId, item, oi, "quiz").catch(() => {});
    const s = next.filter((p, i) => p === questions[i].answer).length;
    if (next.every((p) => p !== null) && (passMark === undefined || s >= passMark)) save(s);
  }

  function save(right: number) {
    if (!learnerId) return;
    setUnsaved(false);
    markDone(learnerId, kind, slug, right, questions.length).then(
      (r) => {
        setXp(r.xp);
        refresh();
      },
      () => setUnsaved(true)
    );
  }

  return (
    <section className="card" aria-labelledby={`quiz-${slug}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`quiz-${slug}`} className="text-xl font-semibold">
          {title}
        </h2>
        <span className="flex flex-wrap items-center gap-2">
          {alreadyDone && !finished ? <span className="chip bg-good-soft text-good">✓ আগে শেষ করেছেন</span> : null}
          {answered > 0 && !finished ? (
            <span className="chip bg-paper text-muted" title="উত্তরগুলো এই ব্রাউজারে সেভ থাকে">
              {bnNum(answered)}/{bnNum(questions.length)} উত্তর · সেভ আছে
            </span>
          ) : null}
        </span>
      </div>
      <QuestionList questions={questions} picked={picked} onChoose={choose} />
      {finished ? (
        <div className="animate-pop mt-5 flex flex-wrap items-center gap-3 rounded-xl bg-paper p-4">
          <p className={`text-lg font-bold ${score === questions.length ? "text-good" : "text-warn"}`}>
            {bnNum(score)}/{bnNum(questions.length)} সঠিক {score === questions.length ? "🎉" : ""}
          </p>
          {xp ? <span className="chip bg-violet-soft text-violet">+{bnNum(xp)} XP</span> : null}
          {passMark !== undefined ? (
            <span className={`bn font-semibold ${passed ? "text-good" : "text-warn"}`}>
              {passed ? (kind === "chapter" ? "পাস! 🎉 এই অধ্যায় শেষ।" : "পাস! 🎉 পরের লেভেলে যেতে পারেন।") : `পাস করতে অন্তত ${passMark.toLocaleString("bn-BD")}টা সঠিক লাগবে। ভুলগুলো আবার পড়ে চেষ্টা করুন।`}
            </span>
          ) : null}
          {!learnerId ? <span className="text-sm text-muted">প্রোফাইল খুললে অগ্রগতি সেভ হবে।</span> : null}
          {unsaved ? (
            <span className="flex flex-wrap items-center gap-2 text-bad" role="alert">
              সেভ হয়নি, ইন্টারনেট দেখে নিন।
              <button type="button" className="btn-ghost px-3 py-1.5 text-sm" onClick={() => save(score)}>
                আবার সেভ করুন
              </button>
            </span>
          ) : null}
          <span className="ml-auto flex flex-wrap items-center gap-2">
            {kind === "chapter" ? (
              passed && after ? (
                <Link href={after.href} className="btn-primary">
                  {after.label} →
                </Link>
              ) : null
            ) : kind === "level" ? (
              passed ? (
                <Link href={`/levels#level-${Number(slug) + 1}`} className="btn-primary">
                  পরের লেভেলে যান →
                </Link>
              ) : null
            ) : (
              <NextStepAfter kind={kind} slug={slug} />
            )}
          </span>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              clearPicked();
              setXp(null);
              setUnsaved(false);
            }}
          >
            আবার চেষ্টা করুন
          </button>
        </div>
      ) : null}
    </section>
  );
}

/** A ✓ for list pages when the learner has finished a lesson. */
export function DoneCheck({ kind, slug }: { kind: DoneKind; slug: string }) {
  const { user } = useLearner();
  if (!user?.done[kind]?.includes(slug)) return null;
  return (
    <span className="chip bg-good-soft text-good" title="শেষ করেছেন">
      ✓
    </span>
  );
}

/** Counts finished lessons of a kind, for list-page headers. */
export function DoneCount({ kind, total }: { kind: DoneKind; total: number }) {
  const { user } = useLearner();
  if (!user) return null;
  const n = user.done[kind]?.length ?? 0;
  return (
    <span className="chip bg-good-soft text-good">
      {bnNum(n)}/{bnNum(total)} শেষ
    </span>
  );
}

/** Button for lessons without a quiz (basics sections, dialogues). */
export function MarkDoneButton({ kind, slug, label = "শিখেছি ✓" }: { kind: DoneKind; slug: string; label?: string }) {
  const { user, refresh } = useLearner();
  const [busy, setBusy] = useState(false);
  const [xp, setXp] = useState<number | null>(null);
  if (!user) return null;
  const done = !!user.done[kind]?.includes(slug);

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={busy || done}
        onClick={() => {
          setBusy(true);
          markDone(user.id, kind, slug)
            .then((r) => {
              setXp(r.xp);
              refresh();
            })
            .catch(() => {})
            .finally(() => setBusy(false));
        }}
        className={done ? "chip bg-good-soft text-good" : "btn-ghost px-3 py-1.5 text-sm"}
      >
        {done ? "✓ শেষ" : label}
      </button>
      {xp ? <span className="chip bg-violet-soft text-violet">+{bnNum(xp)} XP</span> : null}
      {xp !== null && kind !== "level" ? <NextStepAfter kind={kind} slug={slug} /> : null}
    </span>
  );
}
