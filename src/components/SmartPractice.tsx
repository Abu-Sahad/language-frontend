"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { answerPractice, getSmartPractice, reportPractice } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import type { PracticeItem, PracticeResult, SmartSession } from "@/lib/types";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";
import { NeedProfile } from "./NeedProfile";
import { PageHeader } from "./PageHeader";
import { Options, QuestionLine, Sheet, Verdict } from "./Sheet";
import { MasteryBar, statusOf } from "./SkillsCard";

type Done = { item: PracticeItem; choice: number; result: PracticeResult };

/**
 * Smart practice: ten questions the skill model picked from the learner's
 * weakest grammar topics (or one topic), mixed together. Each answer is
 * checked on the server and moves the topic's mastery at once.
 */
export function SmartPractice({ skill }: { skill?: string }) {
  const { user, loading } = useLearner();
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        path="/smart-practice"
        title="স্মার্ট অনুশীলন"
        intro="দশটা প্রশ্ন, আপনি যেখানে কাঁচা সেখান থেকে বেশি, আর জানা নিয়ম থেকে একটা, যেন ভুলে না যান। সব মিশিয়ে আসে বলে একটু কঠিন লাগবে; ওতেই মনে থাকে বেশি।"
      />
      {loading ? (
        <div className="h-72 animate-pulse rounded-2xl bg-paper" aria-busy="true" />
      ) : user ? (
        <Session key={`${user.id}-${skill ?? ""}`} userId={user.id} skill={skill} />
      ) : (
        <NeedProfile why="আপনি কোন নিয়মে কেমন, তা জানা থাকে বলেই প্রশ্ন আপনার জন্য বাছা যায়।" />
      )}
    </div>
  );
}

function Session({ userId, skill }: { userId: string; skill?: string }) {
  const { refresh } = useLearner();
  const [session, setSession] = useState<SmartSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Done[]>([]);
  /** Answered, waiting for "next". */
  const [current, setCurrent] = useState<Done | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [round, setRound] = useState(0);

  const load = useCallback(() => {
    getSmartPractice(userId, skill).then(
      (s) => {
        setSession(s);
        setDone([]);
        setCurrent(null);
        setNote(null);
      },
      (e: unknown) => setError(e instanceof Error ? e.message : "লোড হয়নি")
    );
  }, [userId, skill]);

  useEffect(() => {
    load();
  }, [load, round]);

  if (error) {
    return (
      <div role="alert">
        <p className="text-bad">{error}</p>
        <button
          type="button"
          className="btn-ghost mt-3"
          onClick={() => {
            setError(null);
            setRound((r) => r + 1);
          }}
        >
          <Icon name="repeat" />
          আবার চেষ্টা করুন
        </button>
      </div>
    );
  }
  if (!session) return <div className="h-72 animate-pulse rounded-2xl bg-paper" aria-busy="true" />;

  const { items } = session;
  if (!items.length) {
    return (
      <div>
        <Verdict ok>এই সপ্তাহে এই নিয়মের সব প্রশ্ন আপনি ঠিক করেছেন</Verdict>
        <p className="mt-2">কয়েক দিন পরে আবার আসুন, বা অন্য নিয়ম বেছে নিন।</p>
        <Link href="/skills" className="btn-primary mt-4">
          দক্ষতার মানচিত্র
          <Icon name="arrow-right" />
        </Link>
      </div>
    );
  }

  const item = current ? current.item : items[done.length];
  if (!item) return <Summary done={done} onMore={() => setRound((r) => r + 1)} />;

  async function choose(choice: number) {
    if (busy || current) return;
    setBusy(true);
    try {
      setCurrent({ item, choice, result: await answerPractice(userId, item.id, choice) });
    } catch (e) {
      setError(e instanceof Error ? e.message : "সেভ হয়নি");
    } finally {
      setBusy(false);
    }
  }

  function next() {
    if (!current) return;
    const all = [...done, current];
    setDone(all);
    setCurrent(null);
    setNote(null);
    if (all.length === items.length) refresh();
  }

  async function report() {
    try {
      const r = await reportPractice(userId, item.id);
      setNote(r.removed ? "ধন্যবাদ! AI-এর লেখা প্রশ্নটা সবার জন্য সরিয়ে দেওয়া হলো।" : "ধন্যবাদ! প্রশ্নটা আবার দেখা হবে, আপনাকে আর দেখানো হবে না।");
    } catch {
      setNote("জানানো যায়নি, একটু পরে চেষ্টা করুন।");
    }
  }

  const res = current?.result ?? null;
  const all = current ? [...done, current] : done;
  return (
    <section aria-label="প্রশ্ন">
      <div className="flex items-center gap-4">
        <div className="flex flex-1 gap-[3px]" aria-hidden>
          {items.map((x, i) => (
            <span key={x.id} className={`h-2.5 flex-1 rounded-full border-[1.5px] ${all[i] ? (all[i].result.correct ? "border-good bg-good" : "border-bad bg-bad") : i === done.length ? "border-ink bg-ink" : "border-edge bg-white"}`} />
          ))}
        </div>
        <b>
          {bn(done.length + 1)}/{bn(items.length)}
        </b>
      </div>

      <div key={item.id} className="mt-5 animate-slide">
        <p className="flex flex-wrap items-baseline justify-between gap-2">
          <b className="text-deep">{item.title}</b>
          {item.ai ? <span className="text-sm text-muted">AI-এর লেখা, যাচাই করা প্রশ্ন</span> : null}
        </p>
        <Sheet>
          <QuestionLine q={item.q} filled={current ? item.options[current.choice] : null} ok={res?.correct} />
        </Sheet>
        <Options options={item.options} right={res?.answer ?? -1} picked={res ? current!.choice : null} onPick={(i) => void choose(i)} />

        <div aria-live="polite">
          {res ? (
            <div className="mt-4 animate-rise">
              <Verdict ok={res.correct}>
                {res.correct ? "ঠিক হয়েছে" : "হয়নি"}
                {res.xp ? <span className="flag ml-2">+{bn(res.xp)} XP</span> : null}
              </Verdict>
              {res.whyBn ? <p className="mt-2">{res.whyBn}</p> : null}
              <div className="mt-4 rounded-xl bg-soft px-4 py-3">
                <p className="text-sm">
                  {item.title}: আয়ত্ত আগে {bn(res.before)}%, এখন {bn(res.after)}%
                </p>
                <MasteryBar mastery={res.after} status={statusOf(res.after)} />
              </div>
              { }
              <button type="button" onClick={next} autoFocus className="btn-primary mt-4 w-full sm:w-auto">
                {done.length + 1 === items.length ? "ফল দেখুন" : "পরেরটা"}
                <Icon name="arrow-right" />
              </button>
            </div>
          ) : null}
        </div>

        <p className="mt-6 text-sm text-muted">
          {note ?? (
            <button type="button" onClick={() => void report()} className="underline underline-offset-4 hover:text-ink">
              প্রশ্নটাতেই ভুল আছে?
            </button>
          )}
        </p>
      </div>
    </section>
  );
}

function Summary({ done, onMore }: { done: Done[]; onMore: () => void }) {
  const right = done.filter((d) => d.result.correct).length;
  const xp = done.reduce((a, d) => a + d.result.xp, 0);
  // Each topic: mastery before its first question and after its last.
  const topics = new Map<string, { title: string; before: number; after: number; right: number; n: number }>();
  for (const d of done) {
    const t = topics.get(d.item.skill) ?? { title: d.item.title, before: d.result.before, after: d.result.after, right: 0, n: 0 };
    t.after = d.result.after;
    t.n++;
    if (d.result.correct) t.right++;
    topics.set(d.item.skill, t);
  }
  const wrong = done.filter((d) => !d.result.correct);
  return (
    <div className="animate-rise space-y-9">
      <Sheet className="mt-0">
        <p className="ruled -mx-4 px-4 text-4xl font-bold">
          {bn(right)}/{bn(done.length)}
        </p>
        <p className="mt-2.5 text-lg font-bold">
          {right >= done.length * 0.8 ? "দারুণ হয়েছে।" : right >= done.length * 0.5 ? "ভালোর দিকেই যাচ্ছে।" : "শুরুতে এমনই হয়। ভুলগুলোর কারণ পড়ে আবার আসুন।"}
          {xp ? <span className="flag ml-2">+{bn(xp)} XP</span> : null}
        </p>
      </Sheet>
      <section>
        <h2 className="text-xl">কোন নিয়মে কতটা বদলাল</h2>
        <ul className="mt-2 border-t-[1.5px] border-line">
          {[...topics.entries()].map(([slug, t]) => (
            <li key={slug} className="border-b-[1.5px] border-line py-2.5 last:border-transparent">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <Link href={`/grammar/${slug}`} className="font-bold hover:underline">
                  {t.title}
                </Link>
                <span className="text-sm text-muted">
                  {bn(t.n)}টার {bn(t.right)}টা ঠিক, আয়ত্ত {bn(t.before)}% থেকে {bn(t.after)}%
                </span>
              </div>
              <MasteryBar mastery={t.after} status={statusOf(t.after)} />
            </li>
          ))}
        </ul>
      </section>
      {wrong.length ? (
        <section>
          <h2 className="text-xl">যেগুলো ভুল হয়েছে</h2>
          <ul className="mt-2 border-t-[1.5px] border-line">
            {wrong.map((d) => (
              <li key={d.item.id} className="border-b-[1.5px] border-line py-3 last:border-transparent">
                <p className="text-lg leading-snug font-bold">{d.item.q}</p>
                <p className="mt-1 flex flex-wrap gap-x-5">
                  <span className="flex items-center gap-1.5 font-bold text-good">
                    <Icon name="check" className="size-4" />
                    {d.item.options[d.result.answer]}
                  </span>
                  <span className="flex items-center gap-1.5 text-muted line-through decoration-bad">{d.item.options[d.choice]}</span>
                </p>
                {d.result.whyBn ? <p className="mt-1">{d.result.whyBn}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onMore} className="btn-primary">
          আরও দশটা
          <Icon name="arrow-right" />
        </button>
        <Link href="/skills" className="btn-ghost">
          <Icon name="map" />
          দক্ষতার মানচিত্র
        </Link>
      </div>
    </div>
  );
}
