"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { bnNum as bn } from "@/lib/bn";
import { asExercise } from "@/lib/exercise";
import { chapterPassed, chapterProgress, isStepDone, nextPage, STEP_KIND } from "@/lib/levelProgress";
import type { ChapterDetail, Exercise } from "@/lib/types";
import { useLevels } from "../CourseProvider";
import { Icon } from "../Icon";
import { useLearner } from "../LearnerProvider";
import { Runner } from "../lesson/Runner";
import { Tile } from "../Tile";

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

/** How high one stop of the road is, and how far the road swings to each side. */
const STOP = 74;
const SWING = 24;
const MID = 46;
// Whole numbers: the server and the browser do not round a sine alike.
const bend = (i: number) => Math.round(MID + SWING * Math.sin((i * Math.PI) / 3));

/** The lessons of a chapter as stops on a winding road: a flower when done, the next one marked. */
export function LessonRoad({ c }: { c: ChapterDetail }) {
  const { user } = useLearner();
  const nextAt = c.steps.findIndex((s) => !isStepDone(user, s));
  const passed = chapterPassed(user, c.n);
  const rows = [
    ...c.steps.map((s, i) => ({
      href: s.href,
      mark: bn(i + 1) as ReactNode,
      title: s.kind === "grammar" ? s.label : s.labelBn,
      icon: STEP_KIND[s.kind].icon,
      note: `${s.review ? "রিভিশন" : STEP_KIND[s.kind].bn} · ${bn(s.minutes)} মিনিট`,
      done: isStepDone(user, s),
      next: i === nextAt && !passed,
    })),
    { href: `/chapter/${c.n}/speak`, mark: <Icon name="talk" />, title: "বলুন ও লিখুন", icon: "talk" as const, note: "নিজের কথায়, AI ঠিক করে দেবে", done: !!user?.done.speak?.includes(String(c.n)), next: false },
    { href: `/chapter/${c.n}/test`, mark: <Icon name="target" />, title: "অধ্যায়ের টেস্ট", icon: "target" as const, note: `${bn(c.test.questions.length)}টা প্রশ্ন, ${bn(c.test.pass)}টা ঠিক হলে পাস`, done: passed, next: nextAt < 0 && !passed },
  ];
  const y = (i: number) => STOP * (i + 0.5);
  const road = rows.map((_, i) => (i ? `C${bend(i - 1)} ${y(i - 1) + STOP / 2} ${bend(i)} ${y(i) - STOP / 2} ${bend(i)} ${y(i)}` : `M${bend(0)} ${y(0)}`)).join("");
  return (
    <div className="relative mt-4">
      <svg className="absolute top-0 left-0" width={MID * 2} height={STOP * rows.length} aria-hidden>
        <path d={road} fill="none" stroke="#4a5078" strokeWidth="20" strokeLinecap="round" />
        <path d={road} fill="none" stroke="#ffe08a" strokeWidth="2" strokeDasharray="9 9" />
      </svg>
      <ol className="stagger">
        {rows.map((r, i) => (
          <li key={r.href} style={{ height: STOP }}>
            <Link href={r.href} aria-current={r.next ? "step" : undefined} className="group relative flex h-full items-center" style={{ paddingLeft: MID * 2 + 6 }}>
              <span className="absolute top-1/2 -translate-1/2 transition-transform duration-200 group-hover:scale-110" style={{ left: bend(i) }}>
                <Tile done={r.done} now={r.next} className={`text-lg ${r.done ? "size-12" : "size-11"} ${r.next ? "ring-4 ring-flag" : ""}`}>
                  {r.mark}
                </Tile>
              </span>
              <span className={`flex min-w-0 flex-1 items-center gap-2 rounded-xl px-3 py-2 transition-colors group-hover:bg-white ${r.next ? "bg-white" : ""}`}>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-1 leading-snug font-bold">{r.title}</span>
                  <span className="flex items-center gap-1.5 text-sm leading-snug text-muted">
                    <Icon name={r.icon} className="size-4" />
                    <span className="truncate">{r.note}</span>
                  </span>
                </span>
                {r.done ? <span className="sr-only">শেষ</span> : null}
                <Icon name="arrow-right" className={`size-5 transition group-hover:translate-x-1 group-hover:opacity-100 ${r.next ? "" : "opacity-0"}`} />
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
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
    <section className="border-b-[1.5px] border-line" aria-label="আগের পড়া">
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
