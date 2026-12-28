"use client";

import Link from "next/link";
import { bnNum as bn } from "@/lib/bn";
import { chapterPassed, chapterProgress } from "@/lib/levelProgress";
import { useLevels } from "@/lib/useLevels";
import { useLearner } from "./LearnerProvider";

/** The whole course at a glance: every chapter as a numbered square, level by level. */
export function ChapterMap() {
  const { user } = useLearner();
  const levels = useLevels();
  if (!user) return null;
  if (!levels) return <div className="card h-72 animate-pulse" aria-busy="true" />;

  return (
    <section className="card" aria-labelledby="chapter-map">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="chapter-map" className="text-lg font-semibold">
          কোর্সের কোথায় আছেন
        </h2>
        <p className="flex flex-wrap gap-x-4 text-xs text-muted">
          <span>
            <Key cls="bg-good" /> টেস্ট পাস
          </span>
          <span>
            <Key cls="bg-brand" /> এখন
          </span>
          <span>
            <Key cls="border border-good bg-good-soft" /> কিছু পাঠ করা
          </span>
        </p>
      </div>
      <ol className="mt-4 space-y-2">
        {levels.map((l) => (
          <li key={l.id} className="flex items-start gap-3">
            <Link href={`/levels#level-${l.id}`} className="w-14 shrink-0 pt-1 text-sm font-bold text-muted hover:text-brand">
              {l.code}
            </Link>
            <ol className="flex flex-wrap gap-1.5">
              {l.chapters.map((c) => {
                const passed = chapterPassed(user, c.n);
                const here = user.path.chapter === c.n;
                const begun = chapterProgress(user, c).done > 0;
                const state = passed ? "টেস্ট পাস" : here ? "আপনি এখানে" : begun ? "কিছু পাঠ করা" : "";
                return (
                  <li key={c.n}>
                    <Link
                      href={`/chapter/${c.n}`}
                      title={`${c.titleBn}${state ? ` · ${state}` : ""}`}
                      aria-label={`অধ্যায় ${bn(c.n)}: ${c.titleBn}${state ? `, ${state}` : ""}`}
                      aria-current={here ? "step" : undefined}
                      className={`flex h-8 w-8 items-center justify-center rounded-lg text-sm font-semibold transition hover:ring-2 hover:ring-brand/40 ${
                        passed ? "bg-good text-white" : here ? "bg-brand text-white" : begun ? "border border-good bg-good-soft text-good" : "bg-paper text-muted"
                      }`}
                    >
                      {bn(c.n)}
                    </Link>
                  </li>
                );
              })}
            </ol>
          </li>
        ))}
      </ol>
    </section>
  );
}

const Key = ({ cls }: { cls: string }) => <span className={`mr-1 inline-block h-3 w-3 rounded align-[-1px] ${cls}`} aria-hidden />;
