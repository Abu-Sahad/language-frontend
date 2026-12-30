"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AiPronounce } from "@/components/AiPronounce";
import { Bar } from "@/components/Bar";
import { Choices } from "@/components/Controls";
import { Icon } from "@/components/Icon";
import { useLearner } from "@/components/LearnerProvider";
import { NeedProfile } from "@/components/NeedProfile";
import { PageHeader } from "@/components/PageHeader";
import { AnswerLine, Sheet, Verdict } from "@/components/Sheet";
import { SpeakButton } from "@/components/SpeakButton";
import { getMistakes, markMistake } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { celebrate } from "@/lib/celebrate";
import { compareWords } from "@/lib/compare";
import type { Mistake, MistakeList, User } from "@/lib/types";

// The mistakes notebook: every sentence the chat tutor, the teacher or a
// speaking partner put right, with a practice mode to write or say each one.

const PASS = 90;
/** Typing "doesnt" for "doesn't" on a phone keyboard still counts as right. */
const loose = (s: string) => s.replace(/['’‘`]/g, "");
const scoreOf = (target: string, text: string) => compareWords(loose(target), loose(text)).score;

/** To practise now: never put right, or due to come back. */
const todo = (m: Mistake) => !m.fixed || !!m.due;
const dayMonth = (iso: string) => new Date(iso).toLocaleDateString("bn-BD", { day: "numeric", month: "short" });

type Filter = "open" | "fixed" | "all";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "open", label: "বাকি" },
  { id: "fixed", label: "ঠিক করেছি" },
  { id: "all", label: "সব" },
];

function when(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  return days < 1 ? "আজ" : days < 2 ? "গতকাল" : days < 7 ? `${bn(days)} দিন আগে` : dayMonth(iso);
}

export default function MistakesPage() {
  const { user, loading } = useLearner();
  return (
    <>
      <PageHeader
        path="/mistakes"
        title="ভুলের খাতা"
        intro="চ্যাট, শিক্ষকের ক্লাস আর পার্টনারের সাথে কথায় আপনার যত বাক্য ঠিক করে দেওয়া হয়েছে, সব এখানে জমা। প্রতিটা নিজে ঠিক করে বলুন। ১, ৩, ৭ আর ২১ দিন পরে আবার ফিরে আসবে, যতক্ষণ না পাকা হয়।"
      />
      {loading ? <div className="h-72 animate-pulse rounded-2xl bg-paper" aria-busy="true" /> : user ? <Notebook key={user.id} user={user} /> : <NeedProfile why="নাম থাকলে চ্যাট, ক্লাস আর কলের সব সংশোধন এখানে নিজে থেকেই জমা হয়।" />}
    </>
  );
}

function Notebook({ user }: { user: User }) {
  const { refresh } = useLearner();
  const [data, setData] = useState<MistakeList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("open");
  const [queue, setQueue] = useState<number[] | null>(null);
  const [step, setStep] = useState(0);
  const [earned, setEarned] = useState(0);

  useEffect(() => {
    let alive = true;
    getMistakes(user.id).then(
      (d) => alive && setData(d),
      (e: Error) => alive && setError(e.message)
    );
    return () => {
      alive = false;
    };
  }, [user.id]);

  function update(id: number, change: Partial<Mistake> | null) {
    setData((d) => {
      if (!d) return d;
      const items = change ? d.items.map((m) => (m.id === id ? { ...m, ...change } : m)) : d.items.filter((m) => m.id !== id);
      const fixed = items.filter((m) => m.fixed).length;
      const due = items.filter((m) => m.fixed && m.due).length;
      return { items, counts: { total: items.length, open: items.filter(todo).length, fixed, due } };
    });
  }

  async function act(m: Mistake, action: "fixed" | "missed" | "hide") {
    try {
      const { xp, learnt, next } = await markMistake(user.id, m.id, action);
      if (action === "missed") return 0;
      if (action === "hide") update(m.id, null);
      // Practising one before it is due changes nothing.
      else if (todo(m)) update(m.id, { fixed: true, fixes: m.fixes + 1, due: false, learnt: !!learnt, recall: 100, next: next ?? null });
      if (xp) setEarned((e) => e + xp);
      refresh();
      return xp;
    } catch (e) {
      setError((e as Error).message);
      return 0;
    }
  }

  function startPractice(first?: number) {
    if (!data) return;
    // First the ones the memory model thinks are most likely forgotten, then new ones.
    const open = data.items
      .filter(todo)
      .sort((a, b) => (a.fixed ? (a.recall ?? 50) : 101) - (b.fixed ? (b.recall ?? 50) : 101))
      .map((m) => m.id);
    const ids = first !== undefined ? [first, ...open.filter((id) => id !== first)] : open;
    if (!ids.length) return;
    setQueue(ids);
    setStep(0);
    setEarned(0);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (error && !data) return <p className="text-bad">{error}</p>;
  if (!data) return <div className="h-72 animate-pulse rounded-2xl bg-paper" aria-busy="true" />;

  if (!data.items.length) {
    return (
      <div className="max-w-xl">
        <h2 className="text-xl">খাতা এখনো খালি</h2>
        <p className="mt-1">পার্টনার বা চ্যাটে ইংরেজিতে কথা বলুন। কোনো বাক্যে ভুল হলে ঠিক রূপটা এখানে জমা হবে।</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/partner" className="btn-primary">
            <Icon name="phone" />
            পার্টনারের সাথে কথা বলুন
          </Link>
          <Link href="/chat" className="btn-ghost">
            <Icon name="chat" />
            চ্যাট
          </Link>
        </div>
      </div>
    );
  }

  if (queue) {
    const current = data.items.find((m) => m.id === queue[step]);
    if (step >= queue.length || !current) {
      return (
        <div className="max-w-xl animate-rise">
          <Verdict ok>{bn(queue.length)}টা বাক্য দেখা হলো</Verdict>
          <p className="mt-2 text-lg">
            {data.counts.open ? `আরও ${bn(data.counts.open)}টা বাকি আছে।` : "খাতার সব ভুল এখন ঠিক।"}
            {earned ? <span className="flag ml-2">+{bn(earned)} XP</span> : null}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {data.counts.open ? (
              <button type="button" className="btn-primary" onClick={() => startPractice()}>
                বাকিগুলোও করি
              </button>
            ) : null}
            <button type="button" className="btn-ghost" onClick={() => setQueue(null)}>
              খাতায় ফিরি
            </button>
          </div>
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center gap-4">
          <button type="button" className="flex items-center gap-1 font-bold hover:underline" onClick={() => setQueue(null)}>
            <Icon name="left" />
            খাতা
          </button>
          <Bar value={step / queue.length} label={`${bn(step + 1)}/${bn(queue.length)}`} className="h-3 flex-1" fill="bg-flag" />
          <b>
            {bn(step + 1)}/{bn(queue.length)}
          </b>
        </div>
        <Practice key={current.id} m={current} onFixed={() => act(current, "fixed")} onMissed={() => void act(current, "missed")} onNext={() => setStep((s) => s + 1)} />
      </div>
    );
  }

  const shown = data.items.filter((m) => (filter === "all" ? true : filter === "fixed" ? !todo(m) : todo(m)));
  const { counts } = data;
  return (
    <>
      <div className="grid items-end gap-x-10 gap-y-5 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="max-w-md">
          <p className="flex items-baseline justify-between gap-3">
            <b className="text-lg">
              {bn(counts.total)}টার {bn(counts.fixed)}টা ঠিক করেছেন
            </b>
            {counts.due ? <span className="text-sm">{bn(counts.due)}টা আবার দেখার সময় হয়েছে</span> : null}
          </p>
          <Bar value={counts.fixed / counts.total} label="ঠিক করা ভুল" className="mt-2 h-4" fill="bg-good" />
        </div>
        {counts.open ? (
          <button type="button" className="btn-primary px-6 text-lg" onClick={() => startPractice()}>
            {bn(counts.open)}টা ঠিক করি
            <Icon name="arrow-right" />
          </button>
        ) : (
          <Verdict ok>এখন আর কিছু বাকি নেই</Verdict>
        )}
      </div>

      <div className="mt-9">
        <Choices value={filter} onChange={setFilter} options={FILTERS} label="কোনগুলো দেখাবে" />
      </div>
      {error ? <p className="mt-3 text-bad">{error}</p> : null}
      {shown.length ? (
        <ul className="mt-4 border-t-[1.5px] border-line">
          {shown.map((m) => (
            <Row key={m.id} m={m} onPractice={() => startPractice(m.id)} onHide={() => void act(m, "hide")} />
          ))}
        </ul>
      ) : (
        <p className="mt-5 text-muted">{filter === "open" ? "বাকি কিছু নেই, সব ঠিক করা হয়ে গেছে।" : "এখানে এখনো কিছু নেই।"}</p>
      )}
    </>
  );
}

/** The learner's sentence with the wrong parts underlined, as a teacher does with a red pen. */
function Said({ text, tips }: { text: string; tips: Mistake["tips"] }) {
  const parts = tips.map((t) => t.excerpt.trim()).filter((x) => x.length > 1 && text.toLowerCase().includes(x.toLowerCase()));
  if (!parts.length) return <>{text}</>;
  const re = new RegExp(`(${parts.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
  return (
    <>
      {text.split(re).map((piece, i) =>
        i % 2 ? (
          <mark key={i} className="bg-transparent text-bad underline decoration-bad decoration-wavy decoration-[1.5px] underline-offset-4">
            {piece}
          </mark>
        ) : (
          piece
        )
      )}
    </>
  );
}

function Tips({ tips }: { tips: Mistake["tips"] }) {
  if (!tips.length) return null;
  return (
    <ul className="mt-1.5 space-y-1">
      {tips.map((t, i) => (
        <li key={i}>
          {t.excerpt ? <b>{t.excerpt}: </b> : null}
          {t.tip}
        </li>
      ))}
    </ul>
  );
}

function Row({ m, onPractice, onHide }: { m: Mistake; onPractice: () => void; onHide: () => void }) {
  return (
    <li className="grid gap-x-8 gap-y-3 border-b-[1.5px] border-line py-4 last:border-transparent md:grid-cols-[minmax(0,1fr)_auto]">
      <div className="min-w-0">
        <p className="text-sm text-muted">
          <Link href={m.where.href} className="font-bold underline-offset-4 hover:underline">
            {m.where.label}
          </Link>
          , {when(m.at)}
          {m.due ? <b className="text-deep">, আবার দেখার সময় হয়েছে</b> : m.learnt ? <b className="text-good">, পাকা হয়ে গেছে</b> : m.fixed ? <span>, ঠিক করেছেন{m.next ? `, আবার আসবে ${dayMonth(m.next)}` : ""}</span> : null}
        </p>
        <p className="mt-1 flex items-start gap-2 text-lg leading-snug text-muted">
          <Icon name="close" className="mt-0.5 text-bad" />
          <span>
            <Said text={m.said} tips={m.tips} />
          </span>
        </p>
        {m.corrected ? (
          <p className="mt-1 flex items-start gap-2 text-lg leading-snug font-bold">
            <Icon name="check" className="mt-0.5 text-good" />
            <span>{m.corrected}</span>
            <SpeakButton text={m.corrected} className="-mt-1.5" />
          </p>
        ) : null}
        <div className="pl-7">
          <Tips tips={m.tips} />
        </div>
      </div>
      <div className="flex items-start gap-1">
        <button type="button" className="btn-ghost" onClick={onPractice}>
          {todo(m) ? "ঠিক করে বলি" : "আবার বলি"}
        </button>
        <button type="button" className="grid size-10 place-items-center rounded-lg text-muted hover:bg-paper hover:text-bad" onClick={onHide} title="AI ভুল ধরেছে মনে হলে খাতা থেকে সরিয়ে দিন" aria-label="খাতা থেকে সরান">
          <Icon name="trash" />
        </button>
      </div>
    </li>
  );
}

/** One mistake in practice: write or say it right, and see which words still differ. */
function Practice({ m, onFixed, onMissed, onNext }: { m: Mistake; onFixed: () => Promise<number>; onMissed: () => void; onNext: () => void }) {
  const [checked, setChecked] = useState<string | null>(null);
  const [reveal, setReveal] = useState(false);
  const [done, setDone] = useState<{ xp: number } | null>(null);
  const [missSent, setMissSent] = useState(false);

  const result = m.corrected && checked !== null ? compareWords(m.corrected, checked) : null;
  const passed = !!m.corrected && checked !== null && scoreOf(m.corrected, checked) >= PASS;

  async function succeed() {
    celebrate({ pieces: 50 });
    setDone({ xp: await onFixed() });
  }

  function check(t: string) {
    setChecked(t);
    if (m.corrected && scoreOf(m.corrected, t) >= PASS) void succeed();
    // The first try of one that came back isn't right: the memory model learns it was forgotten.
    else if (m.corrected && m.fixed && m.due && !missSent) {
      setMissSent(true);
      onMissed();
    }
  }

  return (
    <article className="mt-6 animate-slide">
      <p className="text-sm text-muted">আপনি বলেছিলেন</p>
      <p className="text-xl">
        <Said text={m.said} tips={m.tips} />
      </p>
      <Tips tips={m.tips} />

      <p className="mt-6 font-bold">{m.corrected ? "এবার ঠিক করে লিখুন বা মুখে বলুন" : "টিপস দেখে নিজে ঠিক করে লিখুন"}</p>
      <Sheet>{done ? <p className="ruled -mx-4 px-4 text-[1.375rem] font-bold">{m.corrected ?? checked}</p> : <AnswerLine label="ঠিক বাক্যটা" hint={m.corrected ?? undefined} src="mistakes" autoFocus onAnswer={check} />}</Sheet>

      <div aria-live="polite">
        {result && !passed ? (
          <div className="mt-4 animate-rise">
            <p className="font-bold">{bn(scoreOf(m.corrected!, checked!))}% মিলেছে। যেগুলো মেলেনি সেগুলো দেখুন।</p>
            <p className="mt-1.5 flex flex-wrap gap-x-2 gap-y-1 text-lg font-bold">
              {result.marks.map((mk, i) => (
                <span key={i} className={mk.ok ? "text-good" : reveal ? "text-bad" : "border-b-2 border-bad text-transparent select-none"}>
                  {mk.word}
                </span>
              ))}
            </p>
            {!reveal ? (
              <button type="button" className="link mt-2" onClick={() => setReveal(true)}>
                ঠিক বাক্যটা দেখান
              </button>
            ) : null}
          </div>
        ) : null}

        {!m.corrected && checked !== null && !done ? (
          <div className="mt-4 animate-rise">
            <p>এই বাক্যের ঠিক রূপটা জমা নেই। ওপরের টিপসের সাথে মিলিয়ে দেখুন।</p>
            <button type="button" className="btn-primary mt-3" onClick={() => void succeed()}>
              <Icon name="check" />
              ঠিক করেছি
            </button>
          </div>
        ) : null}

        {done ? (
          <div className="mt-4 animate-rise">
            <Verdict ok>
              একদম ঠিক
              {done.xp ? <span className="flag ml-2">+{bn(done.xp)} XP</span> : null}
            </Verdict>
            {m.corrected ? (
              <>
                <p className="mt-2 flex items-center gap-1">
                  <SpeakButton text={m.corrected} className="-ml-2" />
                  শুনুন, তারপর জোরে একবার বলুন।
                </p>
                <div className="mt-2">
                  <AiPronounce target={m.corrected} intro={false} label="বলে উচ্চারণ মিলিয়ে দেখুন" />
                </div>
              </>
            ) : null}
          </div>
        ) : null}
      </div>

      <button type="button" className={`${done ? "btn-primary" : "btn-ghost"} mt-6`} onClick={onNext}>
        {done ? "পরেরটা" : "এটা এখন থাক"}
        <Icon name="arrow-right" />
      </button>
    </article>
  );
}
