"use client";

import Link from "next/link";
import { useState } from "react";
import { bnNum as bn } from "@/lib/bn";
import { chapterPassed, chapterProgress, isStepDone, STEP_KIND, stepHref } from "@/lib/levelProgress";
import type { ChapterOutline, LevelStep } from "@/lib/types";
import { useLearner } from "./LearnerProvider";

/** The lessons of a chapter in order, ticked as they are finished. */
export function ChapterSteps({ steps }: { steps: LevelStep[] }) {
  const { user } = useLearner();
  const next = steps.findIndex((s) => isStepDone(user, s) === false);

  return (
    <ol className="mt-3 divide-y divide-line">
      {steps.map((s, i) => {
        const done = isStepDone(user, s);
        return (
          <li key={`${s.kind}-${s.href}-${i}`}>
            <Link href={stepHref(user, s)} className={`group flex items-center gap-3 rounded-lg px-2 py-2.5 transition hover:bg-brand-soft ${i === next && user ? "bg-brand-soft/60" : ""}`}>
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${done ? "bg-good text-white" : "bg-paper text-muted"}`}
                aria-label={done ? "শেষ" : undefined}
              >
                {done ? "✓" : bn(i + 1)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold group-hover:text-brand">{s.label}</span>
                <span className="bn block text-sm text-muted">{s.labelBn}</span>
              </span>
              <span className="shrink-0 text-sm text-muted">
                <span aria-hidden>{STEP_KIND[s.kind].icon}</span> {STEP_KIND[s.kind].bn}
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

/** In the chapter's header: how far the learner is, and a way to make this their chapter. */
export function ChapterStatus({ chapter }: { chapter: ChapterOutline }) {
  const { user, goToChapter } = useLearner();
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  if (!user) return null;
  const { done, total } = chapterProgress(user, chapter);
  const passed = chapterPassed(user, chapter.n);
  const pct = passed ? 100 : total ? Math.round((done / total) * 100) : 0;
  return (
    <div className="relative mt-5 max-w-md">
      <p className="text-sm text-white/85">
        {passed ? "✓ এই অধ্যায়ের টেস্ট পাস করেছেন" : `${bn(done)}/${bn(total)} পাঠ শেষ`}
        {passed && done < total ? ` · ${bn(done)}/${bn(total)} পাঠ করেছেন` : ""}
      </p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/20" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="অধ্যায়ের অগ্রগতি">
        <div className="h-full rounded-full bg-sun" style={{ width: `${pct}%` }} />
      </div>
      {user.path.chapter === chapter.n ? (
        <p className="mt-3 text-sm font-semibold text-sun">📍 আপনি এখন এই অধ্যায়ে। আজকের সেশনের নতুন পাঠ এখান থেকেই আসে।</p>
      ) : passed ? null : (
        <div className="mt-3 text-sm">
          <button
            type="button"
            disabled={state === "busy"}
            onClick={() => {
              setState("busy");
              goToChapter(chapter.n).then(
                () => setState("idle"),
                () => setState("failed")
              );
            }}
            className="rounded-lg border border-white/40 px-3 py-1.5 font-semibold text-white hover:bg-white/15"
          >
            এই অধ্যায় থেকে এগোব
          </button>
          <p className="bn mt-1 text-white/80">
            {state === "failed" ? "সেভ হয়নি, আবার চাপুন।" : user.path.chapter ? `আপনার রোজের পাঠ এখন অধ্যায় ${bn(user.path.chapter)} থেকে আসে; চাপলে এখান থেকে আসবে।` : "চাপলে রোজের নতুন পাঠ এই অধ্যায় থেকে আসবে।"}
          </p>
        </div>
      )}
    </div>
  );
}
