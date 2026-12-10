"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { checkWordUse, getWordDay, getWordDays, getWordExamples, saveWordStep, setWordGoal } from "@/lib/api";
import { celebrate } from "@/lib/celebrate";
import { useListen } from "@/lib/listen";
import { sessionDay } from "@/lib/session";
import type { DayWord, User, WordDaysOverview, WordDayTask, WordStage, WordUseCheck } from "@/lib/types";
import { useLearner } from "./LearnerProvider";
import { MicLevel } from "./AiPronounce";
import { SpeakButton, speak } from "./SpeakButton";

// The daily word task. Each plan day has a set of words (10 by default); a
// word is "learnt" once the learner can recall it from its Bangla meaning,
// and then it joins the spaced revision deck. Review days quiz the week.

const bn = (n: number) => n.toLocaleString("bn-BD");
const TOTAL_DAYS = 45;

const STEPS: { stage: Exclude<WordStage, 0>; icon: string; title: string; sub: string }[] = [
  { stage: 1, icon: "👀", title: "দেখুন ও শুনুন", sub: "শব্দ, উচ্চারণ, মানে আর বাক্যে কীভাবে বসে" },
  { stage: 2, icon: "🎯", title: "চিনুন", sub: "ইংরেজি শব্দ দেখে ঠিক মানেটা বাছুন" },
  { stage: 3, icon: "🧠", title: "মনে করে বলুন", sub: "বাংলা দেখে ইংরেজিটা নিজে লিখুন বা বলুন: এটাই আসল শেখা" },
  { stage: 4, icon: "✍️", title: "নিজের বাক্যে", sub: "শেখা শব্দ দিয়ে একটা বাক্য (বোনাস)" },
];
type Mode = "meet" | "recognize" | "recall" | "use" | "review" | "practice";

// ---------- Helpers ----------

/** A stable shuffle (same order on every render), so quizzes don't jump around. */
function seeded<T>(items: T[], seed: string): T[] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const j = h % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

function distance(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/** right, close (a small spelling slip) or wrong. Spoken answers may come as a short sentence. */
export function judgeWord(answer: string, en: string): "right" | "close" | "wrong" {
  const a = norm(answer).replace(/^(a|an|the|to) /, "");
  if (!a) return "wrong";
  for (const alt of en.split("/").map(norm).filter(Boolean)) {
    if (a === alt || ` ${a} `.includes(` ${alt} `)) return "right";
    if (alt.length >= 4 && distance(a, alt) <= (alt.length >= 8 ? 2 : 1)) return "close";
  }
  return "wrong";
}

/** The example with the word hidden, for recall ("I live in ____."). */
function blankOut(example: string, en: string) {
  const first = en.split("/")[0].trim();
  const stem = first.length > 3 && /[ey]$/.test(first) ? first.slice(0, -1) : first;
  const re = new RegExp(`\\b${stem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+")}[a-z']*`, "i");
  return re.test(example) ? example.replace(re, "_____") : null;
}

function Pips({ stage }: { stage: number }) {
  return (
    <span className="flex gap-1" role="img" aria-label={`${bn(Math.min(stage, 4))}/৪ ধাপ`}>
      {[1, 2, 3, 4].map((s) => (
        <span
          key={s}
          className={`h-2 w-4 rounded-full ${stage >= s ? (s === 3 ? "bg-good" : s === 4 ? "bg-violet" : "bg-brand") : "bg-line"}`}
        />
      ))}
    </span>
  );
}

function Bar({ done, target, className = "" }: { done: number; target: number; className?: string }) {
  const pct = target ? Math.min(100, Math.round((done / target) * 100)) : 0;
  return (
    <div className={`h-2.5 rounded-full bg-line ${className}`} role="img" aria-label={`${bn(done)}/${bn(target)}`}>
      <div className={`h-2.5 rounded-full ${pct >= 100 ? "bg-good" : "bg-brand"}`} style={{ width: `${Math.max(pct ? 3 : 0, pct)}%` }} />
    </div>
  );
}

// ---------- Page ----------

export function DailyWords() {
  const { user, loading } = useLearner();
  const params = useSearchParams();
  if (loading) return <div className="card h-64 animate-pulse" aria-busy="true" />;
  if (!user) {
    return (
      <div className="card space-y-3">
        <h1 className="text-2xl font-bold">📚 দৈনিক শব্দের কাজ</h1>
        <p className="bn text-muted">কোন দিন কয়টা শব্দ শিখলেন, তার হিসাব রাখতে আগে প্রোফাইল খুলুন।</p>
        <Link href="/" className="btn-primary">
          হোম পাতায় নাম দিয়ে শুরু করুন
        </Link>
      </div>
    );
  }
  const asked = Number(params.get("day"));
  const today = sessionDay(user).day;
  const day = Number.isInteger(asked) && asked >= 1 && asked <= TOTAL_DAYS ? asked : today;
  return <WordDayPage key={`${user.id}-${day}`} user={user} day={day} today={today} />;
}

function WordDayPage({ user, day, today }: { user: User; day: number; today: number }) {
  const { refresh } = useLearner();
  const [task, setTask] = useState<WordDayTask | null>(null);
  const [overview, setOverview] = useState<WordDaysOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode | null>(null);
  const [round, setRound] = useState(0);
  const [version, setVersion] = useState(0);
  const [goalBusy, setGoalBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    getWordDay(user.id, day).then(
      (t) => {
        if (!alive) return;
        setTask(t);
        // Pack words have no written example yet: ask the AI once (it is kept for everyone).
        const missing = t.kind === "lesson" ? t.words.filter((w) => !w.example).map((w) => w.en) : [];
        if (missing.length) {
          getWordExamples(missing).then(
            ({ examples }) =>
              alive &&
              setTask((cur) =>
                cur ? { ...cur, words: cur.words.map((w) => (w.example ? w : { ...w, example: examples[w.en.toLowerCase()] ?? null })) } : cur
              ),
            () => {}
          );
        }
      },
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
    setGoalBusy(true);
    try {
      await setWordGoal(user.id, goal);
      setOverview((o) => (o ? { ...o, goal } : o));
      setVersion((v) => v + 1);
      setMode(null);
      refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGoalBusy(false);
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
            words: t.words.map((w) =>
              w.en === en ? { ...w, stage: Math.max(w.stage, res.stage) as WordStage, checked: "check" in body ? true : w.checked } : w
            ),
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

  const goal = overview?.goal ?? user.stats.wordGoal ?? 10;
  const isLesson = task?.kind === "lesson";
  const complete = task ? task.target > 0 && task.done >= task.target : false;
  const counts = task ? STEPS.map((s) => task.words.filter((w) => w.stage >= s.stage).length) : [0, 0, 0, 0];
  const nextStep = isLesson && task ? STEPS.find((s, i) => s.stage <= 3 && counts[i] < task.words.length) : undefined;

  return (
    <div className="space-y-6">
      <header className="card space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="eyebrow">📚 দৈনিক শব্দের কাজ{day === today ? " · আজ" : ""}</p>
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
              Day {bn(day)}
              {task ? <span className="font-normal text-muted">: {task.kind === "lesson" ? task.titleBn : task.kind === "final" ? "শেষ রিভিশন" : "সপ্তাহের শব্দ-রিভিশন"}</span> : null}
            </h1>
            {task?.covers ? (
              <p className="bn mt-1 text-muted">
                Day {bn(task.covers[0])}–{bn(task.covers[1])}-এর শব্দ থেকে, আগে দুর্বলগুলো। মনে করে ঠিক বললেই গোনা হবে।
              </p>
            ) : null}
          </div>
          {day !== today ? (
            <Link href="/daily-words" className="btn-ghost text-sm">
              ← আজকের দিনে (Day {bn(today)})
            </Link>
          ) : null}
        </div>

        {task ? (
          <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
            <div>
              <p className="text-lg">
                <b className={`text-3xl ${complete ? "text-good" : "text-brand"}`}>{bn(task.done)}</b>
                <span className="text-muted">/{bn(task.target)}</span>{" "}
                {isLesson ? "শব্দ শেখা হয়েছে" : "শব্দ রিভিশন হয়েছে"}
                {complete ? " 🎉" : ""}
              </p>
              <Bar done={task.done} target={task.target} className="mt-2" />
            </div>
            {isLesson ? (
              <div className="text-sm">
                <p className="text-muted">দিনে কয়টা নতুন শব্দ?</p>
                <div className="mt-1 flex gap-1.5" role="radiogroup" aria-label="দিনে কয়টা নতুন শব্দ">
                  {(overview?.goals ?? [10, 15, 20]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      role="radio"
                      aria-checked={g === goal}
                      disabled={goalBusy}
                      onClick={() => g !== goal && void changeGoal(g)}
                      className={`rounded-full border px-3 py-1 font-semibold ${g === goal ? "border-brand bg-brand text-white" : "border-line bg-white hover:border-brand"}`}
                    >
                      {bn(g)}
                      {g === 10 ? <span className="font-normal"> (সুপারিশ)</span> : null}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : error ? (
          <p className="text-bad">{error}</p>
        ) : (
          <div className="h-16 animate-pulse rounded-xl bg-paper" />
        )}

        {isLesson && task ? (
          <ol className="grid gap-2 sm:grid-cols-4">
            {STEPS.map((s, i) => {
              const all = counts[i] >= task.words.length;
              const locked = s.stage === 4 && counts[2] === 0;
              const m: Mode = s.stage === 1 ? "meet" : s.stage === 2 ? "recognize" : s.stage === 3 ? "recall" : "use";
              return (
                <li key={s.stage}>
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => start(m)}
                    className={`h-full w-full rounded-xl border p-3 text-left transition ${mode === m ? "border-brand ring-2 ring-brand/30" : all ? "border-good/40 bg-good-soft/50" : "border-line bg-white hover:border-brand"} disabled:opacity-50`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-semibold">
                        {s.icon} {bn(s.stage)}. {s.title}
                      </span>
                      <span className={`text-sm font-bold ${all ? "text-good" : "text-muted"}`}>
                        {all ? "✓" : `${bn(counts[i])}/${bn(task.words.length)}`}
                      </span>
                    </span>
                    <span className="bn mt-1 block text-xs text-muted">{s.sub}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        ) : null}

        {task && !mode ? (
          <div className="flex flex-wrap items-center gap-3">
            {isLesson ? (
              nextStep ? (
                <button type="button" className="btn-primary" onClick={() => start(nextStep.stage === 1 ? "meet" : nextStep.stage === 2 ? "recognize" : "recall")}>
                  {counts[0] === 0 ? "▶ শুরু করুন" : `▶ চালিয়ে যান: ${nextStep.title}`}
                </button>
              ) : (
                <>
                  <button type="button" className="btn-primary" onClick={() => start("use")}>
                    ✍️ বাক্যে ব্যবহার করুন (বোনাস)
                  </button>
                  <button type="button" className="btn-ghost" onClick={() => start("practice")}>
                    🔁 এই দিনের শব্দ আবার অনুশীলন
                  </button>
                </>
              )
            ) : complete ? (
              <button type="button" className="btn-ghost" onClick={() => start("practice")}>
                🔁 আবার অনুশীলন
              </button>
            ) : (
              <button type="button" className="btn-primary" onClick={() => start("review")}>
                ▶ {task.done ? "রিভিশন চালিয়ে যান" : "রিভিশন শুরু করুন"}
              </button>
            )}
          </div>
        ) : null}
      </header>

      {task && mode ? (
        <section className="card animate-rise space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">
              {mode === "meet"
                ? "👀 দেখুন ও শুনুন"
                : mode === "recognize"
                  ? "🎯 মানে চিনুন"
                  : mode === "recall"
                    ? "🧠 মনে করে বলুন"
                    : mode === "use"
                      ? "✍️ নিজের বাক্যে"
                      : mode === "review"
                        ? "🔁 সপ্তাহের রিভিশন"
                        : "🔁 আবার অনুশীলন"}
            </h2>
            <button type="button" className="btn-ghost text-sm" onClick={() => setMode(null)}>
              বন্ধ করুন
            </button>
          </div>
          {mode === "meet" ? (
            <Meet key={round} words={task.words} onSeen={(en) => save(en, { stage: 1 })} onNext={() => start("recognize")} />
          ) : mode === "recognize" ? (
            <Recognize
              key={round}
              words={task.words.filter((w) => w.stage < 2)}
              all={task.words}
              seed={`${user.id}-${day}-${round}`}
              onRight={(en) => save(en, { stage: 2 })}
              onFinish={() => start("recall")}
            />
          ) : mode === "recall" ? (
            <Recall
              key={round}
              userId={user.id}
              words={task.words.filter((w) => w.stage < 3).sort((a, b) => b.stage - a.stage)}
              seed={`${user.id}-${day}-${round}`}
              onRight={(en) => save(en, { stage: 3 })}
              doneText="✅ আজকের সব শব্দ শেখা হলো! কাল থেকে রিভিশনে আসবে।"
              onFinish={() => setMode(null)}
            />
          ) : mode === "use" ? (
            <UseInSentence
              key={round}
              user={user}
              day={day}
              words={task.words.filter((w) => w.stage >= 3)}
              onUsed={(en) =>
                setTask((t) => (t ? { ...t, words: t.words.map((w) => (w.en === en ? { ...w, stage: 4 } : w)) } : t))
              }
              onXp={refresh}
            />
          ) : mode === "review" ? (
            <Recall
              key={round}
              userId={user.id}
              words={task.words.filter((w) => !w.checked).slice(0, Math.max(0, task.target - task.done))}
              seed={`${user.id}-${day}-${round}`}
              onRight={(en) => save(en, { check: true })}
              doneText="✅ রিভিশন শেষ! দুর্বল শব্দগুলো রিভিশন ডেকে আবার আসবে।"
              onFinish={() => setMode(null)}
            />
          ) : (
            <Recall
              key={round}
              userId={user.id}
              words={task.words.slice(0, 20)}
              seed={`${user.id}-${day}-${round}`}
              doneText="✅ অনুশীলন শেষ!"
              onFinish={() => setMode(null)}
            />
          )}
        </section>
      ) : null}

      {user.stats.wordsDue > 0 && !mode ? <RevisionBox user={user} /> : null}

      {task ? <WordList task={task} /> : null}

      {user.stats.wordsDue > 0 && !mode ? null : <RevisionBox user={user} />}

      <DayMap user={user} overview={overview} day={day} today={today} />

      <details className="card">
        <summary className="cursor-pointer font-semibold">📖 কেন এভাবে শেখানো হচ্ছে?</summary>
        <ul className="bn mt-3 space-y-2 text-sm">
          <li>
            <b>অল্প অল্প করে, রোজ।</b> শব্দ শেখার নামকরা বইগুলো (Word Power Made Easy, English Vocabulary in Use, 4000 Essential English Words, 1100 Words You Need to Know) দিনে ৫–২০টার বেশি নতুন শব্দ দেয় না। নতুনদের জন্য দিনে ১০টা সবচেয়ে টেকসই।
          </li>
          <li>
            <b>বেশি দরকারি শব্দ আগে।</b> ৪৫ দিনের শব্দগুলো রোজকার জীবনের; ১৫ বা ২০ বাছলে বাকি শব্দ আসে বিষয়ভিত্তিক প্যাক থেকে, A1 → A2 → B1 ক্রমে।
          </li>
          <li>
            <b>বাক্যে দেখা।</b> প্রতিটা শব্দ উচ্চারণ আর একটা উদাহরণসহ, যাতে বোঝা যায় শব্দটা কোথায় কীভাবে বসে।
          </li>
          <li>
            <b>বারবার পড়া নয়, মনে করে বলা।</b> গবেষণা বলে, নিজে মনে করার চেষ্টাতেই শব্দ সবচেয়ে ভালো মনে থাকে। তাই বাংলা দেখে নিজে ইংরেজি বলতে পারলে তবেই &quot;শেখা&quot; ধরা হয়।
          </li>
          <li>
            <b>নিজে ব্যবহার করা।</b> নিজের বাক্যে বসালে শব্দটা &quot;চেনা&quot; থেকে &quot;নিজের&quot; হয়ে যায়।
          </li>
          <li>
            <b>ফাঁক দিয়ে রিভিশন।</b> শেখা শব্দ পরদিন, তারপর ২, ৪, ৭, ১৫, ৩০ দিন পর আবার আসে; ভুল হলে আবার শুরু থেকে। আর প্রতি সপ্তাহের শেষ দিনে পুরো সপ্তাহের শব্দের রিভিশন।
          </li>
        </ul>
      </details>
    </div>
  );
}

// ---------- Steps ----------

function Meet({ words, onSeen, onNext }: { words: DayWord[]; onSeen: (en: string) => Promise<unknown>; onNext: () => void }) {
  const [busy, setBusy] = useState(false);
  const unseen = words.filter((w) => w.stage < 1);

  async function seeAll() {
    setBusy(true);
    try {
      for (const w of unseen) await onSeen(w.en);
      onNext();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="bn text-sm text-muted">প্রতিটা শব্দ শুনুন, জোরে বলুন, তারপর উদাহরণটা পড়ুন। মানে মনে রাখার চেষ্টা করুন: পরের ধাপে জিজ্ঞেস করা হবে।</p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {words.map((w) => (
          <li key={w.en} className={`rounded-2xl border p-4 ${w.stage >= 1 ? "border-line bg-white" : "border-brand/30 bg-brand-soft/40"}`}>
            <div className="flex items-start justify-between gap-2">
              <p className="flex items-center gap-2 text-xl font-bold">
                {w.en} <SpeakButton text={w.en} />
              </p>
              {w.source === "extra" ? <span className="chip bg-violet-soft text-xs text-violet">{w.pack ?? "প্যাক"}</span> : null}
            </div>
            <p className="bn text-lg">{w.bn}</p>
            {w.example ? (
              <p className="mt-2 flex items-start gap-2 text-sm text-ink/80">
                <span>“{w.example}”</span>
                <SpeakButton text={w.example} slow />
              </p>
            ) : null}
            {w.stage < 1 ? (
              <button type="button" className="mt-2 text-sm font-semibold text-brand hover:underline" onClick={() => void onSeen(w.en)}>
                ✓ দেখেছি
              </button>
            ) : (
              <p className="mt-2 text-xs text-good">✓ দেখা হয়েছে</p>
            )}
          </li>
        ))}
      </ul>
      <button type="button" className="btn-primary" disabled={busy} onClick={() => void seeAll()}>
        {busy ? "সেভ হচ্ছে…" : "সব দেখা হলো, এবার চিনুন →"}
      </button>
    </div>
  );
}

function Recognize({
  words,
  all,
  seed,
  onRight,
  onFinish,
}: {
  words: DayWord[];
  all: DayWord[];
  seed: string;
  onRight: (en: string) => Promise<unknown>;
  onFinish: () => void;
}) {
  const [queue, setQueue] = useState(() => seeded(words, seed));
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const total = words.length;
  const w = queue[0];

  if (!total || !w) {
    return (
      <div className="space-y-3 text-center">
        <p className="text-lg font-semibold text-good">✓ {total ? `${bn(score)}টা মানে চিনেছেন!` : "সব শব্দের মানে আগেই চেনা হয়েছে।"}</p>
        <button type="button" className="btn-primary" onClick={onFinish}>
          এবার মনে করে বলুন →
        </button>
      </div>
    );
  }

  const others = seeded(
    all.filter((x) => x.en !== w.en && x.bn !== w.bn),
    seed + w.en
  )
    .slice(0, 3)
    .map((x) => x.bn);
  const options = seeded([w.bn, ...others], w.en);
  const right = picked === w.bn;

  function pick(o: string) {
    if (picked) return;
    setPicked(o);
    if (o === w.bn) {
      setScore((s) => s + 1);
      void onRight(w.en);
      setTimeout(() => {
        setPicked(null);
        setQueue((q) => q.slice(1));
      }, 700);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        {bn(total - queue.length + 1)}/{bn(total)} · ভুল হলে শব্দটা পরে আবার আসবে
      </p>
      <div className="flex items-center justify-center gap-3 rounded-2xl bg-paper p-6">
        <p className="text-3xl font-bold">{w.en}</p>
        <button type="button" className="btn-ghost" onClick={() => speak(w.en, 0.8)} aria-label="শুনুন">
          🔊
        </button>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => pick(o)}
            className={`bn rounded-xl border p-3 text-left text-lg transition ${
              picked && o === w.bn ? "border-good bg-good-soft" : picked === o ? "border-bad bg-bad-soft" : "border-line bg-white hover:border-brand"
            }`}
          >
            {o}
          </button>
        ))}
      </div>
      {picked && !right ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="bn text-bad">
            ঠিক মানে: <b>{w.bn}</b>
          </p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setPicked(null);
              setQueue((q) => [...q.slice(1), q[0]]);
            }}
          >
            পরেরটা →
          </button>
        </div>
      ) : null}
    </div>
  );
}

function Recall({
  userId,
  words,
  seed,
  onRight,
  doneText,
  onFinish,
}: {
  userId: string;
  words: DayWord[];
  seed: string;
  onRight?: (en: string) => Promise<unknown>;
  doneText: string;
  onFinish: () => void;
}) {
  const [queue, setQueue] = useState(() => seeded(words, seed));
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<null | { kind: "right" | "close" | "wrong" | "shown"; said: string }>(null);
  const [hint, setHint] = useState(false);
  const [score, setScore] = useState(0);
  const mic = useListen({ userId, src: "words" });
  const total = words.length;
  const w = queue[0];

  if (!total || !w) {
    return (
      <div className="space-y-3 text-center">
        <p className="text-lg font-semibold text-good">{total ? `${doneText} (${bn(score)}/${bn(total)} প্রথমবারেই)` : "এখানে আর কোনো শব্দ বাকি নেই।"}</p>
        <button type="button" className="btn-primary" onClick={onFinish}>
          ঠিক আছে
        </button>
      </div>
    );
  }

  const blank = w.example ? blankOut(w.example, w.en) : null;

  function check(said: string) {
    if (result || !said.trim()) return;
    const kind = judgeWord(said, w.en);
    setResult({ kind, said });
    if (kind !== "wrong") {
      if (!hint) setScore((s) => s + 1);
      speak(w.en, 0.9);
      void onRight?.(w.en);
    }
  }

  function next() {
    const again = result?.kind === "wrong" || result?.kind === "shown";
    setQueue((q) => (again ? [...q.slice(1), q[0]] : q.slice(1)));
    setAnswer("");
    setResult(null);
    setHint(false);
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        বাকি {bn(queue.length)}টা · ভুল হলে শব্দটা পরে আবার আসবে
      </p>
      <div className="rounded-2xl bg-paper p-5 text-center">
        <p className="bn text-3xl font-bold">{w.bn}</p>
        {blank ? <p className="mt-2 text-ink/80">“{blank}”</p> : null}
        {hint ? (
          <p className="mt-2 font-mono text-lg tracking-widest text-brand" aria-label="ইঙ্গিত">
            {w.en
              .split("")
              .map((c, i) => (i === 0 || c === " " ? c : "_"))
              .join(" ")}
          </p>
        ) : null}
      </div>

      {!result ? (
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            check(answer);
          }}
        >
          <input
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            className="min-w-0 flex-1 rounded-xl border border-line bg-white px-4 py-3 text-lg"
            placeholder="ইংরেজি শব্দটা লিখুন…"
            aria-label="ইংরেজি শব্দ"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            autoFocus
          />
          <button type="submit" className="btn-primary" disabled={!answer.trim()}>
            যাচাই
          </button>
          {mic.mode ? (
            <button
              type="button"
              className="btn-ghost"
              disabled={mic.busy}
              onClick={() =>
                mic.listening
                  ? mic.stop()
                  : mic.start({
                      lang: "en",
                      onText: (t) => {
                        setAnswer(t);
                        check(t);
                      },
                    })
              }
            >
              {mic.busy ? "AI শুনছে…" : mic.listening ? <><MicLevel level={mic.level} /> থামুন</> : "🎤 বলুন"}
            </button>
          ) : null}
          <div className="flex w-full gap-3 text-sm">
            {!hint ? (
              <button type="button" className="text-brand hover:underline" onClick={() => setHint(true)}>
                💡 ইঙ্গিত
              </button>
            ) : null}
            <button type="button" className="text-muted hover:underline" onClick={() => setResult({ kind: "shown", said: "" })}>
              জানি না, দেখান
            </button>
          </div>
          {mic.error ? <p className="w-full text-sm text-bad">{mic.error}</p> : null}
        </form>
      ) : (
        <div
          className={`space-y-2 rounded-2xl p-4 ${result.kind === "right" || result.kind === "close" ? "bg-good-soft" : "bg-warn-soft"}`}
          aria-live="polite"
        >
          <p className="flex flex-wrap items-center gap-2 text-lg">
            {result.kind === "right" ? "✅ ঠিক!" : result.kind === "close" ? "✅ প্রায় ঠিক, বানানটা দেখুন:" : result.kind === "shown" ? "শব্দটা:" : "❌ হয়নি। ঠিক শব্দ:"}
            <b>{w.en}</b>
            <SpeakButton text={w.en} />
          </p>
          {result.kind === "wrong" && result.said ? <p className="text-sm text-muted">আপনি: {result.said}</p> : null}
          {w.example ? <p className="text-sm">“{w.example}”</p> : null}
          {result.kind === "wrong" || result.kind === "shown" ? (
            <p className="bn text-sm text-muted">জোরে ৩ বার বলুন: {w.en}। একটু পরে আবার জিজ্ঞেস করা হবে।</p>
          ) : null}
          <button type="button" className="btn-primary" onClick={next} autoFocus>
            পরেরটা →
          </button>
        </div>
      )}
    </div>
  );
}

function UseInSentence({
  user,
  day,
  words,
  onUsed,
  onXp,
}: {
  user: User;
  day: number;
  words: DayWord[];
  onUsed: (en: string) => void;
  onXp: () => void;
}) {
  const fresh = words.filter((w) => w.stage < 4);
  const [en, setEn] = useState(fresh[0]?.en ?? words[0]?.en ?? "");
  const [sentence, setSentence] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<WordUseCheck | null>(null);
  const [error, setError] = useState<string | null>(null);
  const word = words.find((w) => w.en === en);

  if (!words.length) return <p className="bn text-muted">আগে কয়েকটা শব্দ &quot;মনে করে বলুন&quot; ধাপে শিখে নিন, তারপর বাক্যে ব্যবহার করুন।</p>;

  async function submit() {
    setBusy(true);
    setError(null);
    setRes(null);
    try {
      const r = await checkWordUse({ userId: user.id, day, en, sentence });
      setRes(r);
      if (r.usedRight) onUsed(en);
      if (r.xp) onXp();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="bn text-sm text-muted">একটা শব্দ বাছুন, তারপর নিজের জীবনের কথা দিয়ে একটা বাক্য লিখুন। AI দেখবে শব্দটা ঠিক মানে বসেছে কি না।</p>
      <div className="flex flex-wrap gap-1.5">
        {words.map((w) => (
          <button
            key={w.en}
            type="button"
            onClick={() => {
              setEn(w.en);
              setRes(null);
            }}
            className={`chip border ${w.en === en ? "border-brand bg-brand text-white" : "border-line bg-white"}`}
          >
            {w.stage >= 4 ? "✓ " : ""}
            {w.en}
          </button>
        ))}
      </div>
      {word ? (
        <p className="bn text-sm">
          <b>{word.en}</b> = {word.bn}
          {word.example ? <span className="text-muted"> · যেমন: {word.example}</span> : null}
        </p>
      ) : null}
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (sentence.trim()) void submit();
        }}
      >
        <textarea
          value={sentence}
          onChange={(e) => {
            setSentence(e.target.value);
            setRes(null);
          }}
          rows={2}
          maxLength={300}
          className="w-full rounded-xl border border-line px-4 py-3 text-lg"
          placeholder={`"${en}" দিয়ে একটা বাক্য…`}
          aria-label="আপনার বাক্য"
          spellCheck={false}
        />
        <button type="submit" className="btn-primary" disabled={busy || (sentence.match(/[A-Za-z']+/g) ?? []).length < 3}>
          {busy ? "দেখছি…" : "যাচাই করুন"}
        </button>
      </form>
      {error ? <p className="text-bad">{error}</p> : null}
      {res ? (
        <div className={`space-y-1 rounded-2xl p-4 ${res.usedRight ? "bg-good-soft" : "bg-warn-soft"}`} aria-live="polite">
          <p className="font-semibold">{res.usedRight ? (res.correct ? "✅ চমৎকার!" : "✅ শব্দটা ঠিক বসেছে, ব্যাকরণ একটু দেখুন") : "আরেকবার চেষ্টা করুন"}</p>
          {res.tipBn ? <p className="bn">{res.tipBn}</p> : null}
          {res.corrected && norm(res.corrected) !== norm(sentence) ? (
            <p className="flex flex-wrap items-center gap-2">
              <span className="text-muted">ঠিক রূপ:</span> <b>{res.corrected}</b> <SpeakButton text={res.corrected} />
            </p>
          ) : null}
          {res.betterBn ? <p className="bn text-sm text-muted">💡 {res.betterBn}</p> : null}
          {res.xp ? <p className="text-sm text-good">+{bn(res.xp)} XP</p> : null}
        </div>
      ) : null}
    </div>
  );
}

// ---------- Lists ----------

function WordList({ task }: { task: WordDayTask }) {
  const shown = task.kind === "lesson" ? task.words : task.words.slice(0, task.target);
  return (
    <section className="card">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">{task.kind === "lesson" ? "এই দিনের শব্দ" : "রিভিশনের শব্দ (দুর্বলগুলো আগে)"}</h2>
        {task.kind === "lesson" ? (
          <p className="flex items-center gap-2 text-xs text-muted">
            <Pips stage={3} /> দেখা · চেনা · <span className="text-good">শেখা</span> · <span className="text-violet">বাক্যে</span>
          </p>
        ) : null}
      </div>
      <ul className="mt-3 divide-y divide-line">
        {shown.map((w) => (
          <li key={w.en} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
            <span className="w-28 font-semibold sm:w-40">{w.en}</span>
            <span className="bn min-w-[6rem] flex-1 text-muted">{w.bn}</span>
            <span className="ml-auto flex items-center gap-2">
              {w.box > 0 ? <span className="text-xs text-muted">বাক্স {bn(w.box)}</span> : null}
              {task.kind === "lesson" ? (
                <Pips stage={w.stage} />
              ) : (
                <span className={`text-sm ${w.checked ? "text-good" : "text-muted"}`}>{w.checked ? "✓ হয়েছে" : `Day ${bn(w.day)}`}</span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function RevisionBox({ user }: { user: User }) {
  const due = user.stats.wordsDue;
  return (
    <section className="card flex flex-wrap items-center gap-4">
      <span className="hidden text-4xl sm:block" aria-hidden>
        🔁
      </span>
      <div className="min-w-[14rem] flex-1">
        <h2 className="text-lg font-semibold">রিভিশন</h2>
        <p className="bn text-sm text-muted">
          {due > 0 ? `আগে শেখা ${bn(due)}টা শব্দ আজ আবার দেখার পালা।` : "আজ রিভিশনের কোনো শব্দ বাকি নেই।"} শেখা শব্দ পরদিন, তারপর ২, ৪, ৭, ১৫, ৩০ দিন পর ফিরে আসে।
          মোট {bn(user.stats.wordsLearned)}টা শব্দ পাকা হওয়ার পথে, {bn(user.stats.wordsMastered)}টা পুরো পাকা।
        </p>
      </div>
      <Link href="/review" className={due > 0 ? "btn-primary" : "btn-ghost"}>
        {due > 0 ? `রিভিশন করুন (${bn(due)})` : "রিভিশন পাতা"}
      </Link>
    </section>
  );
}

function DayMap({ user, overview, day, today }: { user: User; overview: WordDaysOverview | null; day: number; today: number }) {
  const counts = user.stats.wordDays ?? {};
  const list = overview?.days ?? [];
  if (!list.length) return <div className="card h-48 animate-pulse" aria-busy="true" />;
  const weeks: (typeof list)[] = [];
  for (let i = 0; i < list.length; i += 7) weeks.push(list.slice(i, i + 7));
  const totalDone = list.reduce((s, d) => s + (d.kind === "lesson" ? (counts[d.day]?.[0] ?? d.done) : 0), 0);
  const totalTarget = list.reduce((s, d) => s + (d.kind === "lesson" ? (counts[d.day]?.[1] ?? d.target) : 0), 0);

  return (
    <section className="card space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">🗓️ ৪৫ দিনের শব্দের হিসাব</h2>
        <p className="text-sm text-muted">
          মোট {bn(totalDone)}/{bn(totalTarget)} নতুন শব্দ শেখা
        </p>
      </div>
      <div className="space-y-1.5">
        {weeks.map((week, wi) => (
          <div key={wi} className="grid grid-cols-7 gap-1.5">
            {week.map((d) => {
              const [done, target] = counts[d.day] ?? [d.done, d.target];
              const full = target > 0 && done >= target;
              const started = done > 0;
              return (
                <Link
                  key={d.day}
                  href={`/daily-words?day=${d.day}`}
                  title={`Day ${d.day}: ${d.titleBn}`}
                  aria-current={d.day === day ? "page" : undefined}
                  className={`rounded-lg border p-1.5 text-center text-xs transition hover:border-brand sm:p-2 ${
                    d.day === day ? "border-brand ring-2 ring-brand/30" : full ? "border-good/40 bg-good-soft" : started ? "border-brand/30 bg-brand-soft/50" : "border-line bg-white"
                  }`}
                >
                  <span className="block font-semibold">
                    {d.kind === "final" ? "🏁" : d.kind === "review" ? "🔁" : ""}
                    {bn(d.day)}
                    {d.day === today ? <span className="text-brand">•</span> : null}
                  </span>
                  <span className={`block tabular-nums ${full ? "text-good" : "text-muted"}`}>{full ? "✓" : `${bn(done)}/${bn(target)}`}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </div>
      <p className="text-xs text-muted">🔁 = সপ্তাহের শব্দ-রিভিশন · 🏁 = শেষ রিভিশন · • = আজ</p>
    </section>
  );
}
