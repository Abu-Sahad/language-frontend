"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { checkWordUse, getWordDay, getWordDays, saveWordStep, setWordGoal } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { celebrate } from "@/lib/celebrate";
import type { DayWord, User, WordDaysOverview, WordDayTask, WordStage } from "@/lib/types";
import { Bar } from "./Bar";
import { Choices } from "./Controls";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";
import { NeedProfile } from "./NeedProfile";
import { OpenAnswer } from "./OpenAnswer";
import { PageHeader } from "./PageHeader";
import { SpeakButton } from "./SpeakButton";
import { Recall, Recognize } from "./WordDrill";

// The words of the full lessons (1–45). Each lesson has a set (10 by
// default); a word is "learnt" once the learner can recall it from its Bangla
// meaning, and then it joins the spaced revision. After every six lessons
// comes one that goes over their words.

const TOTAL_LESSONS = 45;

type Mode = "meet" | "recognize" | "recall" | "use" | "review" | "practice";
const STEPS: { stage: Exclude<WordStage, 0>; mode: Mode; title: string; sub: string }[] = [
  { stage: 1, mode: "meet", title: "দেখুন ও শুনুন", sub: "মানে, উচ্চারণ, বাক্যে কীভাবে বসে" },
  { stage: 2, mode: "recognize", title: "মানে চিনুন", sub: "ইংরেজি দেখে ঠিক মানেটা বাছুন" },
  { stage: 3, mode: "recall", title: "মনে করে বলুন", sub: "বাংলা দেখে ইংরেজিটা নিজে" },
  { stage: 4, mode: "use", title: "নিজের বাক্যে", sub: "বাড়তি: শব্দটা দিয়ে একটা বাক্য" },
];
const INTRO = "পাঠের নতুন শব্দ চার ধাপে। বাংলা দেখে ইংরেজিটা নিজে বলতে পারলে তবেই শেখা, তারপর ঠিক সময়ে রিভিশনে ফিরে আসবে।";

export function DailyWords() {
  const { user, loading } = useLearner();
  const params = useSearchParams();
  if (loading) return <div className="h-64 animate-pulse rounded-2xl bg-paper" aria-busy="true" />;
  if (!user)
    return (
      <>
        <PageHeader path="/daily-words" title="আজকের শব্দ" intro={INTRO} />
        <NeedProfile why="কোন শব্দ কতটা শিখলেন, সেটা আপনার নামে জমা থাকে।" />
      </>
    );
  const asked = Number(params.get("day"));
  // Today's full lesson, if there is one; else the page opens at the next one on the way.
  const today = user.path.today.find((u) => u.lesson)?.lesson ?? null;
  const day = Number.isInteger(asked) && asked >= 1 && asked <= TOTAL_LESSONS ? asked : user.path.lesson;
  const pack = today ? undefined : user.path.today.find((u) => u.kind === "words" || u.kind === "basics");
  return (
    <>
      <PageHeader path="/daily-words" title="আজকের শব্দ" intro={INTRO} />
      {pack ? (
        // A day whose new words come from a word pack, not from a full lesson.
        <section className="mb-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-soft p-5">
          <p>
            আজকের নতুন শব্দ Chapter {pack.chapter}-এ
            <b className="block text-xl">{pack.labelBn ?? pack.label}</b>
          </p>
          <Link href={pack.href} className={pack.done ? "btn-ghost" : "btn-primary"}>
            {pack.done ? "আবার দেখি" : "শিখি"}
            <Icon name="arrow-right" />
          </Link>
        </section>
      ) : null}
      <WordDayPage key={`${user.id}-${day}`} user={user} day={day} today={today} />
    </>
  );
}

function WordDayPage({ user, day, today }: { user: User; day: number; today: number | null }) {
  const { refresh } = useLearner();
  const [task, setTask] = useState<WordDayTask | null>(null);
  const [overview, setOverview] = useState<WordDaysOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode | null>(null);
  const [round, setRound] = useState(0);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let alive = true;
    getWordDay(user.id, day).then(
      (t) => alive && setTask(t),
      (e: Error) => alive && setError(e.message)
    );
    return () => {
      alive = false;
    };
  }, [user.id, day, version]);

  useEffect(() => {
    let alive = true;
    getWordDays(user.id).then(
      (o) => alive && setOverview(o),
      () => {}
    );
    return () => {
      alive = false;
    };
  }, [user.id]);

  async function changeGoal(goal: number) {
    try {
      await setWordGoal(user.id, goal);
      setOverview((o) => (o ? { ...o, goal } : o));
      setVersion((v) => v + 1);
      setMode(null);
      refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  /** Saves one step for one word and updates the page from the answer. */
  async function save(en: string, body: { stage: WordStage } | { check: true }) {
    const wasComplete = task ? task.target > 0 && task.done >= task.target : false;
    const res = await saveWordStep(user.id, day, { en, ...body } as { en: string; stage: number } | { en: string; check: true });
    setTask((t) =>
      t
        ? {
            ...t,
            done: res.done,
            target: res.target,
            words: t.words.map((w) => (w.en === en ? { ...w, stage: Math.max(w.stage, res.stage) as WordStage, checked: "check" in body ? true : w.checked } : w)),
          }
        : t
    );
    if (res.xp) refresh();
    if (res.complete && !wasComplete) celebrate();
    return res;
  }

  function start(m: Mode) {
    setMode(m);
    setRound((r) => r + 1);
  }

  if (!task) return error ? <p className="text-bad">{error}</p> : <div className="h-64 animate-pulse rounded-2xl bg-paper" aria-busy="true" />;

  const isLesson = task.kind === "lesson";
  const complete = task.target > 0 && task.done >= task.target;
  const counts = STEPS.map((s) => task.words.filter((w) => w.stage >= s.stage).length);
  const nextStep = isLesson ? STEPS.find((s, i) => s.stage <= 3 && counts[i] < task.words.length) : undefined;
  const seed = `${user.id}-${day}-${round}`;
  const goal = overview?.goal ?? user.stats.wordGoal ?? 10;

  return (
    <div className="space-y-12">
      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 className="text-2xl">
            পাঠ {bn(day)}: {isLesson ? task.titleBn : task.kind === "final" ? "শেষ রিভিশন" : "আগের শব্দ ঝালাই"}
          </h2>
          {today && day !== today ? (
            <Link href="/daily-words" className="link">
              আজকের পাঠে ফিরি
            </Link>
          ) : null}
        </div>
        <p className="mt-2 flex items-baseline justify-between font-bold">
          {complete ? "সব হয়ে গেছে" : isLesson ? "শেখা হয়েছে" : "ঝালাই হয়েছে"}
          <span>
            {bn(task.done)}/{bn(task.target)}
          </span>
        </p>
        <Bar value={task.target ? task.done / task.target : 0} label="কতগুলো শব্দ হলো" fill={complete ? "bg-good" : "bg-flag"} className="mt-1.5 h-3.5" />
        {error ? <p className="mt-2 text-bad">{error}</p> : null}

        {isLesson ? (
          <ol className="mt-5 grid border-y-[1.5px] border-line sm:grid-cols-2 lg:grid-cols-4 lg:divide-x-[1.5px] lg:divide-line">
            {STEPS.map((s, i) => {
              const all = counts[i] >= task.words.length;
              const on = mode === s.mode;
              return (
                <li key={s.stage} className="max-lg:border-b-[1.5px] max-lg:border-line max-lg:last:border-0">
                  <button
                    type="button"
                    disabled={s.stage === 4 && counts[2] === 0}
                    aria-pressed={on}
                    onClick={() => start(s.mode)}
                    className={`flex h-full w-full items-start gap-3 px-3 py-3 text-left transition-colors disabled:opacity-45 ${on ? "bg-soft" : "hover:bg-soft"}`}
                  >
                    <span className={`grid size-9 shrink-0 place-items-center rounded-lg border-[1.5px] font-bold ${all ? "border-flag bg-flag" : "border-edge bg-white"}`}>{all ? <Icon name="check" /> : bn(s.stage)}</span>
                    <span className="leading-snug">
                      <b className="block">{s.title}</b>
                      <span className="text-sm text-muted">{counts[i] && !all ? `${bn(task.words.length)}টার ${bn(counts[i])}টা হয়েছে` : s.sub}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        ) : null}

        {!mode ? (
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
            {isLesson && nextStep ? (
              <button type="button" className="btn-primary px-6 text-lg" onClick={() => start(nextStep.mode)}>
                {counts[0] === 0 ? "শুরু করি" : nextStep.title}
                <Icon name="arrow-right" />
              </button>
            ) : !isLesson && !complete ? (
              <button type="button" className="btn-primary px-6 text-lg" onClick={() => start("review")}>
                {task.done ? "চালিয়ে যাই" : "শুরু করি"}
                <Icon name="arrow-right" />
              </button>
            ) : (
              <button type="button" className="btn-ghost" onClick={() => start("practice")}>
                <Icon name="repeat" />
                আবার অনুশীলন
              </button>
            )}
            {isLesson ? (
              <span className="flex items-center gap-2.5 text-sm">
                পাঠে কয়টা নতুন শব্দ
                <Choices label="পাঠে কয়টা নতুন শব্দ" value={goal} onChange={(g) => g !== goal && void changeGoal(g)} options={(overview?.goals ?? [10, 15, 20]).map((g) => ({ id: g, label: bn(g) }))} />
              </span>
            ) : null}
          </div>
        ) : (
          <div className="mt-7 max-w-3xl">
            {mode === "meet" ? (
              <Meet key={round} words={task.words} onSeen={(en) => save(en, { stage: 1 })} onNext={() => start("recognize")} />
            ) : mode === "recognize" ? (
              <Recognize key={round} words={task.words.filter((w) => w.stage < 2)} all={task.words} seed={seed} onRight={(en) => save(en, { stage: 2 })} onFinish={() => start("recall")} />
            ) : mode === "recall" ? (
              <Recall
                key={round}
                words={task.words.filter((w) => w.stage < 3)}
                all={task.words}
                seed={seed}
                onRight={(en) => save(en, { stage: 3 })}
                doneText="এই পাঠের সব শব্দ শেখা হলো। কাল থেকে রিভিশনে আসবে।"
                onFinish={() => setMode(null)}
              />
            ) : mode === "use" ? (
              <UseInSentence
                key={round}
                day={day}
                words={task.words.filter((w) => w.stage >= 3)}
                onUsed={(en) => setTask((t) => (t ? { ...t, words: t.words.map((w) => (w.en === en ? { ...w, stage: 4 } : w)) } : t))}
                onXp={refresh}
              />
            ) : mode === "review" ? (
              <Recall
                key={round}
                words={task.words.filter((w) => !w.checked).slice(0, Math.max(0, task.target - task.done))}
                all={task.words}
                seed={seed}
                onRight={(en) => save(en, { check: true })}
                doneText="ঝালাই শেষ। দুর্বল শব্দগুলো রিভিশনে আবার আসবে।"
                onFinish={() => setMode(null)}
              />
            ) : (
              <Recall key={round} words={task.words.slice(0, 20)} all={task.words} seed={seed} doneText="অনুশীলন শেষ" onFinish={() => setMode(null)} />
            )}
            <button type="button" className="mt-5 text-sm font-bold text-muted hover:text-ink hover:underline" onClick={() => setMode(null)}>
              এখন থাক
            </button>
          </div>
        )}
      </section>

      {user.stats.wordsDue > 0 && !mode ? (
        <p>
          আগে শেখা {bn(user.stats.wordsDue)}টা শব্দ আজ আবার দেখার পালা।{" "}
          <Link href="/review" className="link">
            রিভিশন করি
          </Link>
        </p>
      ) : null}

      {mode ? null : <Words task={task} />}
      {overview ? <LessonMap user={user} overview={overview} day={day} today={today} /> : null}
    </div>
  );
}

function Meet({ words, onSeen, onNext }: { words: DayWord[]; onSeen: (en: string) => Promise<unknown>; onNext: () => void }) {
  const [busy, setBusy] = useState(false);

  async function seeAll() {
    setBusy(true);
    try {
      for (const w of words) if (w.stage < 1) await onSeen(w.en);
      onNext();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <p>প্রতিটা শব্দ শুনে জোরে বলুন, তারপর বাক্যটা পড়ুন।</p>
      <ul className="mt-3 border-t-[1.5px] border-line">
        {words.map((w) => (
          <li key={w.en} className="grid gap-x-6 border-b-[1.5px] border-line py-3 last:border-transparent sm:grid-cols-[1fr_1.4fr]">
            <p className="flex items-start justify-between gap-2">
              <span className="leading-snug">
                <b className="text-xl">{w.en}</b>
                <span className="block">{w.bn}</span>
              </span>
              <SpeakButton text={w.en} />
            </p>
            {w.example ? (
              <p className="flex items-start gap-1 text-lg leading-snug">
                <SpeakButton text={w.example} className="-ml-2 sm:ml-0" />
                <span className="pt-1">{w.example}</span>
              </p>
            ) : null}
          </li>
        ))}
      </ul>
      <button type="button" className="btn-primary mt-5" disabled={busy} onClick={() => void seeAll()}>
        {busy ? "সেভ হচ্ছে…" : "সব দেখা হলো, এবার মানে চিনি"}
        <Icon name="arrow-right" />
      </button>
    </div>
  );
}

function UseInSentence({ day, words, onUsed, onXp }: { day: number; words: DayWord[]; onUsed: (en: string) => void; onXp: () => void }) {
  const [en, setEn] = useState((words.find((w) => w.stage < 4) ?? words[0])?.en ?? "");
  const word = words.find((w) => w.en === en);
  if (!word) return <p>আগে কয়েকটা শব্দ “মনে করে বলুন” ধাপে শিখে নিন, তারপর বাক্যে বসান।</p>;
  return (
    <div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="কোন শব্দ">
        {words.map((w) => (
          <button
            key={w.en}
            type="button"
            aria-pressed={w.en === en}
            onClick={() => setEn(w.en)}
            className={`flex items-center gap-1 rounded-lg border-[1.5px] px-2.5 pb-0.5 font-bold ${w.en === en ? "border-ink bg-ink text-white" : w.stage >= 4 ? "border-flag bg-flag" : "border-edge bg-white hover:bg-soft"}`}
          >
            {w.stage >= 4 ? <Icon name="check" className="size-4" /> : null}
            {w.en}
          </button>
        ))}
      </div>
      <div className="mt-4">
        <OpenAnswer
          key={en}
          label={`${en} দিয়ে একটা বাক্য`}
          start="নিজের জীবনের একটা কথা লিখুন"
          sample={word.example ?? undefined}
          head={
            <p className="text-lg">
              <b>{word.en}</b> ({word.bn}) দিয়ে নিজের একটা বাক্য
            </p>
          }
          check={async (sentence, userId) => {
            const r = await checkWordUse({ userId, day, en, sentence });
            if (r.usedRight) onUsed(en);
            if (r.xp) onXp();
            return {
              ok: r.usedRight,
              verdict: r.usedRight ? (r.correct ? "চমৎকার" : "শব্দটা ঠিক বসেছে, বাক্যটা একটু ঠিক করুন") : "আরেকবার চেষ্টা করুন",
              corrected: r.corrected,
              tip: [r.tipBn, r.betterBn].filter(Boolean).join(" "),
            };
          }}
        />
      </div>
    </div>
  );
}

const STAGE_BN = ["নতুন", "দেখেছেন", "মানে চেনেন", "শেখা", "বাক্যে বসিয়েছেন"];

function Words({ task }: { task: WordDayTask }) {
  const lesson = task.kind === "lesson";
  const shown = lesson ? task.words : task.words.slice(0, task.target);
  return (
    <section aria-labelledby="words-h">
      <h2 id="words-h" className="text-xl">
        {lesson ? "এই পাঠের শব্দ" : "ঝালাইয়ের শব্দ, দুর্বলগুলো আগে"}
      </h2>
      <ul className="mt-3 grid gap-x-12 border-t-[1.5px] border-line md:grid-cols-2">
        {shown.map((w) => {
          const good = lesson ? w.stage >= 3 : w.checked;
          return (
            <li key={w.en} className="flex items-center gap-2 border-b-[1.5px] border-line py-1.5">
              <SpeakButton text={w.en} />
              <span className="min-w-0 flex-1 leading-snug">
                <b>{w.en}</b> <span className="text-muted">{w.bn}</span>
              </span>
              <span className={`shrink-0 text-sm ${good ? "font-bold text-good" : "text-muted"}`}>{lesson ? STAGE_BN[w.stage] : w.checked ? "হয়েছে" : `পাঠ ${bn(w.day)}`}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function LessonMap({ user, overview, day, today }: { user: User; overview: WordDaysOverview; day: number; today: number | null }) {
  const counts = user.stats.wordDays ?? {};
  return (
    <details className="group border-y-[1.5px] border-line">
      <summary className="flex list-none items-center justify-between gap-3 py-3 font-bold">
        অন্য পাঠের শব্দ
        <Icon name="down" className="transition group-open:rotate-180" />
      </summary>
      <ol className="flex flex-wrap gap-1.5 pb-5">
        {overview.days.map((d) => {
          const [done, target] = counts[d.day] ?? [d.done, d.target];
          const full = target > 0 && done >= target;
          return (
            <li key={d.day}>
              <Link
                href={`/daily-words?day=${d.day}`}
                title={`পাঠ ${bn(d.day)}: ${d.titleBn}, ${bn(done)}/${bn(target)}`}
                aria-current={d.day === day ? "page" : undefined}
                className={`grid size-11 place-items-center rounded-lg border-[1.5px] font-bold ${
                  d.day === day ? "border-ink bg-ink text-white" : full ? "border-flag bg-flag" : done || d.day === today ? "border-flag bg-white" : "border-line text-muted hover:border-ink"
                }`}
              >
                {bn(d.day)}
              </Link>
            </li>
          );
        })}
      </ol>
    </details>
  );
}
