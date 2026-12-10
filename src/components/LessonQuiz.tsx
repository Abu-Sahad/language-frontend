"use client";

import { useState } from "react";
import { answerPractice, markDone } from "@/lib/api";
import type { DoneKind, QuizQuestion } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { useLearner } from "./LearnerProvider";
import { NextStepAfter } from "./NextStepAfter";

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
}: {
  kind: DoneKind;
  slug: string;
  questions: QuizQuestion[];
  title?: string;
  passMark?: number;
}) {
  const { user, refresh } = useLearner();
  const [round, setRound] = useState(0);
  const blank: (number | null)[] = questions.map(() => null);
  const [picked, setPicked, clearPicked] = useStoredState<(number | null)[]>(
    `quiz.${kind}.${slug}`,
    blank,
    (v): v is (number | null)[] =>
      Array.isArray(v) &&
      v.length === questions.length &&
      v.every((p, i) => p === null || (Number.isInteger(p) && p >= 0 && p < questions[i].options.length))
  );
  const [xp, setXp] = useState<number | null>(null);

  const answered = picked.filter((p) => p !== null).length;
  const score = picked.filter((p, i) => p === questions[i].answer).length;
  const finished = answered === questions.length;
  const alreadyDone = !!user?.done[kind].includes(slug);
  const passed = passMark === undefined || score >= passMark;

  function choose(qi: number, oi: number) {
    if (picked[qi] !== null) return;
    const next = picked.map((p, i) => (i === qi ? oi : p));
    setPicked(next);
    // A grammar lesson's quiz answer is evidence for the skill model (দক্ষতার মানচিত্র).
    if (kind === "grammar" && user) void answerPractice(user.id, `q-${slug}-${qi}`, oi, "quiz").catch(() => {});
    const s = next.filter((p, i) => p === questions[i].answer).length;
    if (next.every((p) => p !== null) && user && (passMark === undefined || s >= passMark)) {
      void markDone(user.id, kind, slug, s, questions.length).then((r) => {
        setXp(r.xp);
        refresh();
      }, () => {});
    }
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
              {answered}/{questions.length} উত্তর · সেভ আছে
            </span>
          ) : null}
        </span>
      </div>
      <ol className="mt-4 space-y-5">
        {questions.map((q, qi) => {
          const chosen = picked[qi];
          return (
            <li key={`${round}-${qi}`}>
              <p className="font-semibold">
                {qi + 1}. {q.q}
              </p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {q.options.map((o, oi) => {
                  const state =
                    chosen === null ? "idle" : oi === q.answer ? "right" : oi === chosen ? "wrong" : "muted";
                  return (
                    <button
                      key={o}
                      type="button"
                      onClick={() => choose(qi, oi)}
                      disabled={chosen !== null}
                      className={`rounded-xl border px-3 py-2.5 text-left font-medium transition ${
                        state === "right"
                          ? "border-good bg-good-soft text-good"
                          : state === "wrong"
                            ? "border-bad bg-bad-soft text-bad"
                            : state === "muted"
                              ? "border-line text-muted"
                              : "border-line bg-white hover:border-brand hover:bg-brand-soft"
                      }`}
                    >
                      {state === "right" ? "✓ " : state === "wrong" ? "✗ " : ""}
                      {o}
                    </button>
                  );
                })}
              </div>
              {chosen !== null && q.whyBn ? <p className="bn mt-1.5 text-sm text-muted">💡 {q.whyBn}</p> : null}
            </li>
          );
        })}
      </ol>
      {finished ? (
        <div className="animate-pop mt-5 flex flex-wrap items-center gap-3 rounded-xl bg-paper p-4">
          <p className={`text-lg font-bold ${score === questions.length ? "text-good" : "text-warn"}`}>
            {score}/{questions.length} সঠিক {score === questions.length ? "🎉" : ""}
          </p>
          {xp ? <span className="chip bg-violet-soft text-violet">+{xp} XP</span> : null}
          {passMark !== undefined ? (
            <span className={`bn font-semibold ${passed ? "text-good" : "text-warn"}`}>
              {passed ? "পাস! 🎉 পরের লেভেলে যেতে পারেন।" : `পাস করতে অন্তত ${passMark.toLocaleString("bn-BD")}টা সঠিক লাগবে। ভুলগুলো আবার পড়ে চেষ্টা করুন।`}
            </span>
          ) : null}
          {!user ? <span className="text-sm text-muted">প্রোফাইল খুললে অগ্রগতি সেভ হবে।</span> : null}
          <span className="ml-auto flex flex-wrap items-center gap-2">
            {kind === "level" ? (
              passed ? (
                <a href={`#level-${Number(slug) + 1}`} className="btn-primary">
                  পরের লেভেলে যান →
                </a>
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
              setRound((r) => r + 1);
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
  if (!user?.done[kind].includes(slug)) return null;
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
  const n = user.done[kind].length;
  return (
    <span className="chip bg-good-soft text-good">
      {n}/{total} শেষ
    </span>
  );
}

/** Button for lessons without a quiz (basics sections, dialogues). */
export function MarkDoneButton({ kind, slug, label = "শিখেছি ✓" }: { kind: DoneKind; slug: string; label?: string }) {
  const { user, refresh } = useLearner();
  const [busy, setBusy] = useState(false);
  const [xp, setXp] = useState<number | null>(null);
  if (!user) return null;
  const done = user.done[kind].includes(slug);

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
      {xp ? <span className="chip bg-violet-soft text-violet">+{xp} XP</span> : null}
      {xp !== null && kind !== "level" ? <NextStepAfter kind={kind} slug={slug} /> : null}
    </span>
  );
}
