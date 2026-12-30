"use client";

import Link from "next/link";
import { bnNum as bn } from "@/lib/bn";
import { chapterPassed, chapterProgress, levelPassed } from "@/lib/levelProgress";
import { useLevels } from "../CourseProvider";
import { Flower } from "../Flower";
import { Icon } from "../Icon";
import { SceneBand } from "../journey/SceneBand";
import { useLearner } from "../LearnerProvider";
import { Tile } from "../Tile";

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
          <section key={l.id} id={`level-${l.id}`} data-l={l.id} aria-labelledby={`level-${l.id}-h`} className="reveal mb-7 scroll-mt-20 overflow-hidden rounded-3xl border-[1.5px] border-line">
            <SceneBand level={l.id}>
              <h2 id={`level-${l.id}-h`} className="flex items-center gap-2.5 text-xl">
                <span className="rounded-lg bg-ink px-2.5 pt-0.5 pb-1 text-2xl leading-tight text-white">{l.code}</span>
                {l.titleBn}
                {passed ? <Icon name="check" className="size-6 text-good" /> : null}
              </h2>
              <p className="mt-2 max-w-xl leading-snug">{notes.goals[l.id]}</p>
              <Link href={`/levels/${l.id}`} className="mt-1.5 inline-block text-sm font-bold underline decoration-ink/40 decoration-[1.5px] underline-offset-4 hover:decoration-ink">
                {passed ? "লেভেল পার, টেস্টটা আবার দেখুন" : "জানা থাকলে লেভেল-আপ টেস্ট"}
              </Link>
            </SceneBand>
            <ol className="grid px-2 py-4 sm:px-3.5 content-start gap-x-6 gap-y-1 sm:grid-cols-2">
              {l.chapters.map((c) => {
                const done = chapterPassed(user, c.n);
                const at = chapterProgress(user, c);
                const now = c.n === here;
                return (
                  <li key={c.n}>
                    <Link href={`/chapter/${c.n}`} aria-current={now ? "step" : undefined} className={`group flex h-full items-start gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-soft ${now ? "bg-soft" : ""}`}>
                      {done ? (
                        <Flower className="size-12 text-base transition-transform duration-300 group-hover:rotate-12">{bn(c.n)}</Flower>
                      ) : (
                        <Tile done={false} now={now} className="size-11 text-xl">
                          {bn(c.n)}
                        </Tile>
                      )}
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
