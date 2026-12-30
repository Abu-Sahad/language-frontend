"use client";

import Link from "next/link";
import { bnNum as bn } from "@/lib/bn";
import { chapterPassed, chapterProgress } from "@/lib/levelProgress";
import { useLevels } from "./CourseProvider";
import { Flower } from "./Flower";
import { useLearner } from "./LearnerProvider";

/** The whole course at a glance: every chapter by its number, level by level; a passed one is a flower. */
export function ChapterMap() {
  const { user } = useLearner();
  const levels = useLevels();
  if (!user || !levels.length) return null;

  return (
    <section aria-labelledby="chapter-map">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="chapter-map" className="text-xl">
          কোর্সের কোথায় আছেন
        </h2>
        <p className="flex flex-wrap gap-x-4 text-sm">
          <span className="flex items-center gap-1.5">
            <Flower className="size-5" />
            টেস্ট পাস
          </span>
          <Key cls="border-ink bg-ink">এখন এখানে</Key>
          <Key cls="border-flag bg-white">কিছু পাঠ শেষ</Key>
        </p>
      </div>
      <ol className="mt-3 border-t-[1.5px] border-line">
        {levels.map((l) => (
          <li key={l.id} data-l={l.id} className="flex items-start gap-4 border-b-[1.5px] border-line py-2.5 last:border-transparent">
            <Link href={`/levels#level-${l.id}`} className="w-16 shrink-0 pt-1 font-bold hover:underline">
              {l.code}
            </Link>
            <ol className="flex flex-wrap gap-1.5">
              {l.chapters.map((c) => {
                const passed = chapterPassed(user, c.n);
                const here = user.path.chapter === c.n;
                const begun = chapterProgress(user, c).done > 0;
                const state = passed ? "টেস্ট পাস" : here ? "আপনি এখানে" : begun ? "কিছু পাঠ শেষ" : "";
                return (
                  <li key={c.n}>
                    <Link
                      href={`/chapter/${c.n}`}
                      title={`${c.titleBn}${state ? ` (${state})` : ""}`}
                      aria-label={`অধ্যায় ${bn(c.n)}: ${c.titleBn}${state ? `, ${state}` : ""}`}
                      aria-current={here ? "step" : undefined}
                      className={`grid size-10 place-items-center rounded-xl font-bold transition hover:-translate-y-0.5 ${
                        here ? "border-[1.5px] border-ink bg-ink text-white" : passed ? "" : begun ? "border-[1.5px] border-flag bg-white" : "border-[1.5px] border-line bg-white text-muted"
                      }`}
                    >
                      {passed && !here ? <Flower className={`size-10 ${c.n > 9 ? "text-xs" : "text-sm"}`}>{bn(c.n)}</Flower> : bn(c.n)}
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

const Key = ({ cls, children }: { cls: string; children: string }) => (
  <span>
    <span className={`mr-1.5 inline-block size-3 rounded-[3px] border-2 align-[-1px] ${cls}`} aria-hidden />
    {children}
  </span>
);
