"use client";

import Link from "next/link";
import { useState } from "react";
import { bnNum as bn } from "@/lib/bn";
import { asExercise } from "@/lib/exercise";
import { chapterPassed, chapterProgress, isStepDone, nextPage, STEP_KIND } from "@/lib/levelProgress";
import type { ChapterDetail, Exercise } from "@/lib/types";
import { useLevels } from "../CourseProvider";
import { Icon } from "../Icon";
import { useLearner } from "../LearnerProvider";
import { Runner } from "../lesson/Runner";

/** The one big button of a chapter: into its first lesson, or on from where the learner stopped. */
export function StartButton({ c }: { c: ChapterDetail }) {
  const { user, goToChapter } = useLearner();
  const levels = useLevels();
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  const { done, total } = chapterProgress(user, c);
  const passed = chapterPassed(user, c.n);
  const next = nextPage(user, levels, c.n);
  const label = !next
    ? null
    : next.kind === "test"
      ? "অধ্যায়ের টেস্ট দিন"
      : next.kind === "level"
        ? `${next.labelBn} দিন`
        : next.kind === "chapter"
          ? `অধ্যায় ${bn(next.n!)}-এ যান`
          : done
            ? `পাঠ ${bn(next.n!)} থেকে চালিয়ে যান`
            : "পাঠ ১ শুরু করুন";

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        {next ? (
          <Link href={next.href} className="btn-primary px-7 pt-3 pb-3.5 text-xl">
            {label}
            <Icon name="arrow-right" className="size-6" />
          </Link>
        ) : null}
        {done || passed ? (
          <p className="font-bold">
            {passed ? (
              <span className="flex items-center gap-1.5 text-good">
                <Icon name="check" />
                টেস্ট পাস
              </span>
            ) : (
              `${bn(total)}টা পাঠের ${bn(done)}টা শেষ`
            )}
          </p>
        ) : (
          <Link href={`/chapter/${c.n}/test`} className="link">
            জানা থাকলে সরাসরি টেস্ট দিন
          </Link>
        )}
      </div>
      {user && user.path.chapter !== c.n && !passed ? (
        <p className="mt-4 text-sm">
          {state === "failed" ? "সেভ হয়নি। " : user.path.chapter ? `আপনার রোজের পাঠ এখন অধ্যায় ${bn(user.path.chapter)} থেকে আসে। ` : ""}
          <button
            type="button"
            className="link"
            disabled={state === "busy"}
            onClick={() => {
              setState("busy");
              goToChapter(c.n).then(
                () => setState("idle"),
                () => setState("failed")
              );
            }}
          >
            {state === "failed" ? "আবার চাপুন" : "এখন থেকে এই অধ্যায়ের পাঠ দিন"}
          </button>
        </p>
      ) : null}
    </div>
  );
}

/** The lessons of a chapter in order, like the contents of a book: ticked when done, the next one marked. */
export function LessonList({ c }: { c: ChapterDetail }) {
  const { user } = useLearner();
  const nextAt = c.steps.findIndex((s) => !isStepDone(user, s));
  const rows = [
    ...c.steps.map((s, i) => ({
      href: s.href,
      n: bn(i + 1),
      title: s.kind === "grammar" ? s.label : s.labelBn,
      icon: STEP_KIND[s.kind].icon,
      note: `${s.review ? "রিভিশন" : STEP_KIND[s.kind].bn} · ${bn(s.minutes)} মিনিট`,
      done: isStepDone(user, s),
      next: i === nextAt,
    })),
    { href: `/chapter/${c.n}/speak`, n: null, title: "বলুন ও লিখুন", icon: "talk" as const, note: "নিজের কথায়, AI ঠিক করে দেবে", done: !!user?.done.speak?.includes(String(c.n)), next: false },
    { href: `/chapter/${c.n}/test`, n: null, title: "অধ্যায়ের টেস্ট", icon: "target" as const, note: `${bn(c.test.questions.length)}টা প্রশ্ন, ${bn(c.test.pass)}টা ঠিক হলে পাস`, done: chapterPassed(user, c.n), next: nextAt < 0 && !chapterPassed(user, c.n) },
  ];
  return (
    <ol className="mt-3 border-t-[1.5px] border-ink">
      {rows.map((r) => (
        <li key={r.href} className="border-b-[1.5px] border-ink/25 last:border-b-ink">
          <Link href={r.href} className="group -mx-2 flex items-center gap-3.5 rounded-lg px-2 py-2.5 transition-colors hover:bg-white">
            <span
              className={`grid size-10 shrink-0 place-items-center rounded-lg border-[1.5px] text-lg leading-none font-bold ${
                r.done ? "border-flag bg-flag" : r.next ? "border-ink bg-ink text-white" : "border-ink bg-white"
              }`}
            >
              {r.done ? <Icon name="check" /> : (r.n ?? <Icon name={r.icon} />)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block leading-snug font-bold">{r.title}</span>
              <span className="flex items-center gap-1.5 text-sm leading-snug text-muted">
                <Icon name={r.icon} className="size-4" />
                {r.note}
              </span>
            </span>
            <Icon name="arrow-right" className="size-5 opacity-0 transition group-hover:translate-x-1 group-hover:opacity-100" />
          </Link>
        </li>
      ))}
    </ol>
  );
}

/**
 * Remembering before learning: lines to say from the Bangla and a few
 * questions from the chapters 1, 2, 4 and 8 places back. Closed until the
 * learner opens it; not a test.
 */
export function WarmUpStrip({ c }: { c: ChapterDetail }) {
  const [open, setOpen] = useState(false);
  if (!c.warmUp) return null;
  const { say, questions } = c.warmUp;
  const items: Exercise[] = [
    ...say.map((s): Exercise => ({ type: "type", bn: s.bn, hint: `অধ্যায় ${bn(s.chapter)} থেকে`, accept: [s.en] })),
    ...questions.map(asExercise),
  ];
  return (
    <section className="border-b-[1.5px] border-ink" aria-label="আগের পড়া">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3.5 sm:px-8 lg:px-12">
        <p>
          <b>শুরুর আগে একটু ঝালাই।</b> আগের অধ্যায়গুলোর {bn(items.length)}টা জিনিস মনে আছে কি না দেখুন, ৩ মিনিট।
        </p>
        <button type="button" className="btn-ghost" aria-expanded={open} onClick={() => setOpen(!open)}>
          <Icon name={open ? "up" : "repeat"} />
          {open ? "ভাঁজ করুন" : "ঝালিয়ে নিন"}
        </button>
      </div>
      {open ? (
        <div className="animate-rise border-t-[1.5px] border-line bg-soft px-4 py-7 sm:px-8">
          <div className="mx-auto max-w-xl">
            <Runner
              key={c.n}
              kind="warmup"
              slug={String(c.n)}
              items={items}
              title="মনে আছে?"
              after={
                <Link href={`/chapter/${c.n}/1`} className="btn-primary">
                  এবার নতুন পড়া
                  <Icon name="arrow-right" />
                </Link>
              }
            />
          </div>
        </div>
      ) : null}
    </section>
  );
}
