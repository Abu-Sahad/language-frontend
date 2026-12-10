"use client";

import Link from "next/link";
import { useState } from "react";
import { currentLevel, isStepDone as isDone, levelPassed, levelProgress, planDone, stepHref } from "@/lib/levelProgress";
import type { Level, LevelStep } from "@/lib/types";
import { useLearner } from "./LearnerProvider";
import { LessonQuiz } from "./LessonQuiz";

const KIND_ICON: Record<LevelStep["kind"], string> = {
  basics: "🔤",
  grammar: "🧠",
  reading: "📖",
  conversation: "🎭",
  sounds: "🎙️",
  words: "🗂️",
  chat: "💬",
  plan: "🗓️",
  page: "📌",
};

const KIND_BN: Record<LevelStep["kind"], string> = {
  basics: "শুরুর পাঠ",
  grammar: "Grammar",
  reading: "গল্প",
  conversation: "কথোপকথন",
  sounds: "উচ্চারণ",
  words: "শব্দ",
  chat: "চ্যাটবট",
  plan: "প্ল্যান",
  page: "অনুশীলন",
};

/** The 45-day plan days a level covers (levels 1–3), or null. */
const planDays = (l: Level) => l.steps.find((s) => s.kind === "plan" && s.days)?.days ?? null;

/**
 * The Zero -> C1 ladder: where the learner is, what to study next on each
 * level, and the level-up test that moves them on.
 */
export function LevelRoadmap({ levels }: { levels: Level[] }) {
  const { user } = useLearner();
  const passed = (l: Level) => levelPassed(user, l);
  const current = currentLevel(user, levels);
  // Levels the learner has open. Kept so a level stays open after its test is
  // passed (it stops being "current" at that moment).
  const [opened, setOpened] = useState<ReadonlySet<number>>(new Set());

  return (
    <div className="space-y-6">
      {/* The ladder at a glance */}
      <ol className="grid grid-cols-7 gap-1 sm:gap-2" aria-label="লেভেলের সিঁড়ি">
        {levels.map((l) => {
          const state = passed(l) ? "passed" : l === current ? "current" : "ahead";
          return (
            <li key={l.id}>
              <a
                href={`#level-${l.id}`}
                className={`flex h-full flex-col items-center rounded-xl border px-0.5 py-2 text-center transition sm:rounded-2xl sm:p-2.5 ${
                  state === "passed"
                    ? "border-good bg-good-soft text-good"
                    : state === "current"
                      ? "border-brand bg-brand text-white shadow-md"
                      : "border-line bg-white text-muted hover:border-brand"
                }`}
                aria-current={state === "current" ? "step" : undefined}
              >
                <span className="text-xl sm:text-3xl" aria-hidden>
                  {state === "passed" ? "✅" : l.icon}
                </span>
                <span className="mt-1 text-[11px] font-bold sm:text-base">{l.code}</span>
                <span className="bn hidden text-xs leading-tight md:block">{l.titleBn}</span>
                {planDays(l) ? (
                  <span className={`mt-0.5 text-[10px] font-semibold sm:text-xs ${state === "current" ? "text-white/85" : "text-brand"}`}>
                    Day {planDays(l)![0]}–{planDays(l)![1]}
                  </span>
                ) : null}
              </a>
            </li>
          );
        })}
      </ol>

      {!user ? (
        <p className="card bn border-brand/40 bg-brand-soft">
          প্রোফাইল খুললে কোন পাঠ শেষ হলো আর কোন লেভেলে আছেন, সব এখানে দেখাবে। প্রোফাইল ছাড়াও সব পাঠ পড়া যায়।
        </p>
      ) : current ? (
        <p className="card bn border-brand/40 bg-brand-soft">
          👉 আপনি এখন <strong>লেভেল {current.id} ({current.code})</strong>-এ। নিচের তালিকা ধরে এগোন, তারপর লেভেল-আপ টেস্ট দিন।
        </p>
      ) : (
        <p className="card bn border-good bg-good-soft text-good">
          🎉 আপনি সব লেভেল পার হয়েছেন! এখন রোজ চ্যাটবটের সাথে কথা বলুন, ইংরেজি খবর পড়ুন আর ডায়েরি লিখুন। ভাষা অনুশীলনেই টিকে থাকে।
        </p>
      )}

      {user && current && user.testLevel != null && user.testLevel > current.id ? (
        <p className="card bn border-violet/40 bg-violet-soft">
          🎯 স্মার্ট লেভেল টেস্টে আপনি <strong>{levels[user.testLevel]?.code}</strong> পেয়েছেন। আগের লেভেলগুলো চাইলে দ্রুত দেখে নিন (জানা জিনিস বাদ দিন), অথবা সরাসরি{" "}
          <a href={`#level-${user.testLevel}`} className="font-semibold text-violet underline">
            {levels[user.testLevel]?.code} লেভেলে যান
          </a>
          । AI পার্টনার আর শিক্ষক এখন থেকে এই লেভেলে কথা বলবে।
        </p>
      ) : user && user.testLevel == null ? (
        <p className="bn text-sm text-muted">
          কোন লেভেলে আছেন নিশ্চিত না?{" "}
          <Link href="/level-test" className="font-semibold text-brand underline">
            🎯 স্মার্ট লেভেল টেস্ট
          </Link>{" "}
          দিন — ৫–৮ মিনিটে আপনার লেভেল বলে দেবে।
        </p>
      ) : null}

      {levels.map((l) => {
        const p = levelProgress(user, l);
        const pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
        const isPassed = passed(l);
        return (
          <details
            key={l.id}
            id={`level-${l.id}`}
            open={l === current || (!user && l.id === 0) || opened.has(l.id)}
            onToggle={(e) => {
              const isOpen = e.currentTarget.open;
              setOpened((prev) => {
                if (prev.has(l.id) === isOpen) return prev;
                const next = new Set(prev);
                if (isOpen) next.add(l.id);
                else next.delete(l.id);
                return next;
              });
            }}
            className="card group scroll-mt-20 open:border-brand"
          >
            <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-paper text-2xl" aria-hidden>
                {l.icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xl font-bold">
                  লেভেল {l.id} · {l.code}
                  {isPassed ? <span className="chip ml-2 bg-good-soft align-middle text-good">✓ পাস</span> : null}
                </span>
                <span className="bn text-muted">
                  {l.titleBn} · আনুমানিক {l.weeksBn} (দিনে ১ ঘণ্টা)
                </span>
              </span>
              {user ? (
                <span className="w-full sm:w-40">
                  <span className="flex justify-between text-xs text-muted">
                    <span>অগ্রগতি</span>
                    <span>
                      {p.done}/{p.total}
                    </span>
                  </span>
                  <span className="mt-1 block h-2 overflow-hidden rounded-full bg-paper" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`লেভেল ${l.id} অগ্রগতি`}>
                    <span className="block h-full rounded-full bg-good" style={{ width: `${pct}%` }} />
                  </span>
                </span>
              ) : null}
              <span className="text-muted transition group-open:rotate-180" aria-hidden>
                ▾
              </span>
            </summary>

            <div className="mt-5 space-y-5">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl bg-paper p-4">
                  <h3 className="font-semibold">🎯 লক্ষ্য</h3>
                  <p className="bn mt-1">{l.goalBn}</p>
                </div>
                <div className="rounded-xl bg-paper p-4">
                  <h3 className="font-semibold">✅ এই লেভেল শেষে আমি পারব</h3>
                  <ul className="bn mt-1 list-disc space-y-1 pl-5">
                    {l.canDo.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold">📋 ধাপে ধাপে যা করবেন</h3>
                <p className="bn text-sm text-muted">উপর থেকে নিচে ক্রম ধরে। প্রতিটা পাঠ শেষ করলে এখানে ✓ পড়বে।</p>
                <ol className="mt-3 grid gap-2 sm:grid-cols-2">
                  {l.steps.map((s, i) => {
                    const done = isDone(user, s);
                    const plan = s.kind === "plan" && s.days ? planDone(user, s.days) : null;
                    return (
                      <li key={`${s.kind}-${s.slug ?? s.href}-${i}`}>
                        <Link
                          href={stepHref(user, s)}
                          className={`flex items-center gap-3 rounded-xl border px-3 py-2 transition hover:border-brand hover:bg-brand-soft ${
                            done ? "border-good/40 bg-good-soft/60" : "border-line bg-white"
                          }`}
                        >
                          <span className="w-6 shrink-0 text-center text-sm font-bold text-muted">{done ? "✓" : i + 1}</span>
                          <span className="text-xl" aria-hidden>
                            {KIND_ICON[s.kind]}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className={`block truncate font-medium ${done ? "text-good" : ""}`}>{s.label}</span>
                            <span className="bn block truncate text-xs text-muted">
                              {KIND_BN[s.kind]}
                              {s.labelBn ? ` · ${s.labelBn}` : ""}
                              {plan && user ? ` · ${plan.n}/${plan.total} দিন শেষ` : ""}
                            </span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              </div>

              <LessonQuiz
                key={`level-${l.id}`}
                kind="level"
                slug={String(l.id)}
                questions={l.test}
                passMark={l.passMark}
                title={`🏁 লেভেল-আপ টেস্ট (${l.test.length}টার মধ্যে ${l.passMark}টা সঠিক হলে পাস)`}
              />
              <p className="bn text-sm text-muted">
                আগে থেকেই জানেন? পাঠ বাদ দিয়ে সরাসরি টেস্ট দিন, পাস করলে এই লেভেল পার হয়ে যাবে।
              </p>
            </div>
          </details>
        );
      })}
    </div>
  );
}
