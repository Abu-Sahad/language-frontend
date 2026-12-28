"use client";

import type { ReactNode } from "react";
import { bnNum } from "@/lib/bn";
import type { ChapterQuestion } from "@/lib/types";

/** The option chosen for each question, or null while it is unanswered. */
export type Picked = (number | null)[];

/** Whether saved answers still fit the questions (their number and options may have changed). */
export const fitsQuestions =
  (questions: ChapterQuestion[]) =>
  (v: unknown): v is Picked =>
    Array.isArray(v) &&
    v.length === questions.length &&
    v.every((p, i) => p === null || (Number.isInteger(p) && p >= 0 && p < questions[i].options.length));

/** Multiple-choice questions; each shows right or wrong, and why, as soon as it is answered. */
export function QuestionList<Q extends ChapterQuestion>({
  questions,
  picked,
  onChoose,
  after,
}: {
  questions: Q[];
  picked: Picked;
  onChoose: (question: number, option: number) => void;
  /** Extra line under an answered question. */
  after?: (question: Q, right: boolean) => ReactNode;
}) {
  return (
    <ol className="mt-4 space-y-5">
      {questions.map((q, qi) => {
        const chosen = picked[qi];
        return (
          <li key={qi}>
            <p className="font-semibold">
              {bnNum(qi + 1)}. {q.q}
            </p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {q.options.map((o, oi) => {
                const state = chosen === null ? "idle" : oi === q.answer ? "right" : oi === chosen ? "wrong" : "muted";
                return (
                  <button
                    key={o}
                    type="button"
                    onClick={() => onChoose(qi, oi)}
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
            {chosen !== null ? after?.(q, chosen === q.answer) : null}
          </li>
        );
      })}
    </ol>
  );
}
