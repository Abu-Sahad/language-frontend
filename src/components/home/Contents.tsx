"use client";

import Link from "next/link";
import { bnNum as bn } from "@/lib/bn";
import { chapterPassed, chapterProgress, levelPassed } from "@/lib/levelProgress";
import { useLevels } from "../CourseProvider";
import { Icon } from "../Icon";
import { useLearner } from "../LearnerProvider";

/** What the contents page says about a level and its chapters, besides their names. */
export type ContentsNotes = { goals: Record<number, string>; chapters?: Record<number, string> };

/**
 * All chapters, level by level, like the first pages of a book: what is
 * finished, where the learner is, and the test that closes each level.
 */
export function Contents({ notes }: { notes: ContentsNotes }) {
  const levels = useLevels();
  const { user } = useLearner();
  const here = user?.path.chapter ?? null;
  return (
    <div>
      {levels.map((l) => {
        const passed = levelPassed(user, l);
        return (
          <section key={l.id} id={`level-${l.id}`} data-l={l.id} aria-labelledby={`level-${l.id}-h`} className="grid scroll-mt-20 gap-x-10 gap-y-4 border-t-[1.5px] border-ink py-7 lg:grid-cols-[13rem_minmax(0,1fr)]">
            <div>
              <h2 id={`level-${l.id}-h`} className="flex items-center gap-2.5 text-xl">
                <span className="rounded-lg bg-flag px-2.5 pt-0.5 pb-1 text-2xl leading-tight">{l.code}</span>
                {passed ? <Icon name="check" className="size-6 text-good" /> : null}
              </h2>
              <p className="mt-2 leading-snug font-bold">{l.titleBn}</p>
              <p className="mt-1 text-sm leading-snug text-muted">{notes.goals[l.id]}</p>
              <Link href={`/levels/${l.id}`} className="link mt-3 inline-block text-sm">
                {passed ? "লেভেল পার, টেস্টটা আবার দেখুন" : "জানা থাকলে লেভেল-আপ টেস্ট"}
              </Link>
            </div>
            <ol className="-mx-2.5 -mt-2 grid content-start gap-x-6 gap-y-1 sm:grid-cols-2">
              {l.chapters.map((c) => {
                const done = chapterPassed(user, c.n);
                const at = chapterProgress(user, c);
                const now = c.n === here;
                return (
                  <li key={c.n}>
                    <Link href={`/chapter/${c.n}`} aria-current={now ? "step" : undefined} className={`group flex h-full items-start gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-soft ${now ? "bg-soft" : ""}`}>
                      <span
                        className={`grid size-11 shrink-0 place-items-center rounded-lg border-[1.5px] text-xl leading-none font-bold transition-colors ${
                          done ? "border-flag bg-flag" : now ? "border-ink bg-ink text-white" : "border-ink bg-white group-hover:bg-flag"
                        }`}
                      >
                        {bn(c.n)}
                      </span>
                      <span className="min-w-0 flex-1 pt-0.5">
                        <span className="block leading-snug font-bold">{c.titleBn}</span>
                        <span className="block text-sm leading-snug text-muted">{notes.chapters?.[c.n] ?? c.title}</span>
                        {done || at.done ? (
                          <span className={`mt-0.5 flex items-center gap-1 text-sm font-bold ${done ? "text-good" : ""}`}>
                            {done ? (
                              <>
                                <Icon name="check" className="size-4" />
                                শেষ
                              </>
                            ) : (
                              `${bn(at.total)}টা পাঠের ${bn(at.done)}টা`
                            )}
                          </span>
                        ) : null}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
