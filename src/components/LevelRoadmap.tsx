"use client";

import Link from "next/link";
import { chapterPassed, chapterProgress, currentChapter, currentLevel, levelPassed } from "@/lib/levelProgress";
import type { ChapterOutline, Level } from "@/lib/types";
import { useLearner } from "./LearnerProvider";

const bn = (n: number) => n.toLocaleString("bn-BD");

/**
 * The course contents, like the first pages of a book: every level with its
 * chapters in order, what is finished, where the learner is now, and the
 * level-up test that closes each level.
 */
export function LevelRoadmap({ levels }: { levels: Level[] }) {
  const { user } = useLearner();
  const current = currentLevel(user, levels);
  const here = user ? currentChapter(user, levels) : null;

  return (
    <div className="space-y-6">
      <ol className="grid grid-cols-7 gap-1 sm:gap-2" aria-label="লেভেলের সিঁড়ি">
        {levels.map((l) => {
          const state = levelPassed(user, l) ? "passed" : user && l === current ? "current" : "ahead";
          return (
            <li key={l.id}>
              <a
                href={`#level-${l.id}`}
                className={`flex h-full flex-col items-center rounded-xl border px-0.5 py-2 text-center transition sm:p-2.5 ${
                  state === "passed"
                    ? "border-good bg-good-soft text-good"
                    : state === "current"
                      ? "border-brand bg-brand text-white"
                      : "border-line bg-white text-muted hover:border-brand"
                }`}
                aria-current={state === "current" ? "step" : undefined}
              >
                <span className="text-[11px] font-bold sm:text-lg">
                  {state === "passed" ? "✓ " : ""}
                  {l.code}
                </span>
                <span className="mt-0.5 text-[10px] sm:text-xs">
                  অধ্যায় {bn(l.chapters[0].n)}–{bn(l.chapters.at(-1)!.n)}
                </span>
              </a>
            </li>
          );
        })}
      </ol>

      {here && current ? (
        <section className="card flex flex-wrap items-center justify-between gap-4 border-brand bg-brand-soft/50">
          <div>
            <p className="text-sm text-muted">আপনি এখন এখানে · {current.code}</p>
            <p className="text-xl font-bold">
              অধ্যায় {bn(here.n)}: {here.titleBn}
            </p>
          </div>
          <Link href={`/chapter/${here.n}`} className="btn-primary">
            চালিয়ে যান →
          </Link>
        </section>
      ) : user && current ? (
        <section className="card flex flex-wrap items-center justify-between gap-4 border-good bg-good-soft">
          <p className="text-xl font-bold text-good">✓ {current.code}-এর সব অধ্যায় শেষ, এবার লেভেল-আপ টেস্ট</p>
          <Link href={`/levels/${current.id}`} className="btn-primary">
            🏁 টেস্ট দিন →
          </Link>
        </section>
      ) : user ? (
        <p className="card bn border-good bg-good-soft text-good">🎉 আপনি সব লেভেল পার হয়েছেন! যেকোনো অধ্যায় আবার দেখতে পারেন; রোজ একটু কথা বলা আর লেখা চালিয়ে যান।</p>
      ) : (
        <section className="card flex flex-wrap items-center justify-between gap-4">
          <p className="bn max-w-2xl">
            একদম নতুন হলে <b>অধ্যায় ১</b> থেকে শুরু করুন। একটু-আধটু জানলে লেভেল টেস্ট ৫–৮ মিনিটে বলে দেবে কোন অধ্যায় থেকে শুরু।
          </p>
          <span className="flex flex-wrap gap-2">
            <Link href="/chapter/1" className="btn-primary">
              অধ্যায় ১ →
            </Link>
            <Link href="/level-test" className="btn-ghost">
              🎯 লেভেল টেস্ট
            </Link>
          </span>
        </section>
      )}

      {levels.map((l) => {
        const passed = levelPassed(user, l);
        const donePassed = l.chapters.filter((c) => chapterPassed(user, c.n)).length;
        return (
          <section key={l.id} id={`level-${l.id}`} aria-labelledby={`level-${l.id}-title`} className="card reveal scroll-mt-20">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="max-w-3xl">
                <h2 id={`level-${l.id}-title`} className="text-2xl font-bold">
                  <span aria-hidden>{l.icon}</span> {l.code} <span className="text-lg font-semibold text-muted">{l.titleBn}</span>
                </h2>
                <p className="bn mt-1 text-muted">{l.goalBn}</p>
              </div>
              {passed ? (
                <span className="chip bg-good-soft text-good">✓ লেভেল পার</span>
              ) : user ? (
                <span className="chip bg-paper text-muted">
                  {bn(donePassed)}/{bn(l.chapters.length)} অধ্যায়ের টেস্ট পাস
                </span>
              ) : null}
            </div>
            <ol className="mt-4 divide-y divide-line border-y border-line">
              {l.chapters.map((c) => (
                <ChapterRow key={c.n} chapter={c} here={c === here} />
              ))}
            </ol>
            <Link href={`/levels/${l.id}`} className="btn-ghost mt-4">
              🏁 {l.code} লেভেল-আপ টেস্ট
            </Link>
          </section>
        );
      })}
    </div>
  );
}

function ChapterRow({ chapter: c, here }: { chapter: ChapterOutline; here: boolean }) {
  const { user } = useLearner();
  const passed = chapterPassed(user, c.n);
  const { done, total } = chapterProgress(user, c);
  return (
    <li>
      <Link href={`/chapter/${c.n}`} className={`group flex items-start gap-4 px-2 py-3 transition hover:bg-brand-soft ${here ? "bg-brand-soft/60" : ""}`} aria-current={here ? "step" : undefined}>
        <span className={`w-9 shrink-0 text-right text-2xl leading-8 font-bold ${passed ? "text-good" : "text-brand"}`}>{bn(c.n)}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-semibold group-hover:text-brand">
            {c.titleBn} <span className="text-base font-normal text-muted">{c.title}</span>
          </span>
          <span className="bn block text-sm text-muted">{c.goalBn}</span>
        </span>
        <span className="shrink-0 pt-1 text-sm">
          {passed ? (
            <span className="font-semibold text-good">✓ শেষ</span>
          ) : user && done ? (
            <span className="text-muted">
              {bn(done)}/{bn(total)}
            </span>
          ) : here ? (
            <span className="font-semibold text-brand">এখন</span>
          ) : null}
        </span>
      </Link>
    </li>
  );
}
