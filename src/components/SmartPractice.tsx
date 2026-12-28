"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { bnNum } from "@/lib/bn";
import { answerPractice, getSmartPractice, reportPractice } from "@/lib/api";
import type { PracticeItem, PracticeResult, SmartSession } from "@/lib/types";
import { useLearner } from "./LearnerProvider";
import { MasteryBar } from "./SkillsCard";
import { PageHeader } from "./PageHeader";

type Done = { item: PracticeItem; choice: number; result: PracticeResult };

/**
 * Smart Practice: 10 questions the skill model picked from the learner's
 * weakest grammar topics (or one topic), mixed together. Each answer is
 * checked on the server and moves the topic's mastery at once.
 */
export function SmartPractice({ skill }: { skill?: string }) {
  const { user, loading } = useLearner();
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <PageHeader
        path="/smart-practice"
        icon="🧠"
        title="স্মার্ট অনুশীলন"
        intro="আপনার দক্ষতার মডেল দেখে প্রশ্ন বাছা হয়েছে: যে grammar-এ দুর্বল, সেখান থেকে বেশি; আর আয়ত্তে থাকা টপিক থেকে একটা, যেন ভুলে না যান। বিভিন্ন টপিক মিশিয়ে দেওয়া হয়: এতে একটু কঠিন লাগে, কিন্তু মনে থাকে বেশি।"
      />
      {loading ? (
        <div className="card h-64 animate-pulse" aria-busy="true" />
      ) : user ? (
        <Session key={`${user.id}-${skill ?? ""}`} userId={user.id} skill={skill} />
      ) : (
        <div className="card">
          <p className="text-lg font-semibold">অনুশীলনের জন্য আগে প্রোফাইল খুলুন</p>
          <p className="bn mt-1 text-muted">কোন টপিকে আপনি কেমন, সেটা প্রোফাইলে জমা থাকে বলেই প্রশ্ন আপনার জন্য বাছা যায়।</p>
          <Link href="/" className="btn-primary mt-4">
            হোম পাতায় নাম দিয়ে শুরু করুন
          </Link>
        </div>
      )}
    </div>
  );
}

function Session({ userId, skill }: { userId: string; skill?: string }) {
  const { refresh } = useLearner();
  const [session, setSession] = useState<SmartSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Done[]>([]);
  const [current, setCurrent] = useState<Done | null>(null); // answered, waiting for "next"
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

  if (error) return <p className="card text-bad">{error}</p>;
  if (!session) return <div className="card h-64 animate-pulse" aria-busy="true" />;

  const items = session.items;
  if (!items.length) {
    return (
      <div className="card text-center">
        <p className="bn text-lg">এই সপ্তাহে এই টপিকের সব প্রশ্ন আপনি ঠিক করেছেন! 🎉</p>
        <p className="bn mt-1 text-muted">কয়েক দিন পরে আবার আসুন, বা অন্য টপিক বেছে নিন।</p>
        <Link href="/skills" className="btn-primary mt-4">
          দক্ষতার মানচিত্র
        </Link>
      </div>
    );
  }

  const index = done.length;
  const item = current ? current.item : items[done.length];

  if (!item) return <Summary done={done} onMore={() => setRound((r) => r + 1)} />;

  async function choose(choice: number) {
    if (busy || current) return;
    setBusy(true);
    try {
      const result = await answerPractice(userId, item.id, choice);
      setCurrent({ item, choice, result });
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
      setNote(r.removed ? "ধন্যবাদ! AI-লেখা প্রশ্নটা সবার জন্য সরিয়ে দেওয়া হলো।" : "ধন্যবাদ! জানানো হয়েছে, প্রশ্নটা আবার দেখা হবে। আপনাকে এটা আর দেখানো হবে না।");
    } catch {
      setNote("জানানো যায়নি, একটু পরে চেষ্টা করুন।");
    }
  }

  const res = current?.result;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" aria-label="আজকের টপিক">
        {session.focus.map((f) => (
          <span key={f.slug} className={`chip text-xs ${f.slug === item.skill ? "bg-brand text-white" : "bg-paper"}`}>
            {f.title} · {bnNum(f.mastery)}%
          </span>
        ))}
      </div>
      <div className="flex items-center justify-between text-sm text-muted">
        <span>
          প্রশ্ন {bnNum(index + 1)}/{bnNum(items.length)}
        </span>
        <span>✓ {done.filter((d) => d.result.correct).length}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={index} aria-valuemax={items.length}>
        <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${(index / items.length) * 100}%` }} />
      </div>

      <div key={item.id} className="card animate-rise">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span className="font-semibold">{item.title}</span>
          {item.ai ? <span className="chip bg-violet-soft text-violet">AI-লেখা প্রশ্ন (যাচাই করা)</span> : null}
        </div>
        <p className="mt-3 text-2xl font-semibold">{item.q}</p>
        <div className="mt-5 grid gap-2">
          {item.options.map((o, oi) => {
            const state = !res ? "" : oi === res.answer ? "border-good bg-good-soft" : oi === current?.choice ? "border-bad bg-bad-soft" : "opacity-60";
            return (
              <button
                key={o}
                type="button"
                disabled={busy || !!current}
                onClick={() => void choose(oi)}
                className={`rounded-xl border border-line bg-white px-4 py-3 text-left text-lg font-medium transition enabled:hover:border-brand enabled:hover:bg-brand-soft ${state}`}
              >
                {o}
              </button>
            );
          })}
        </div>

        {res ? (
          <div className="animate-pop mt-4 space-y-3">
            <p className={`text-lg font-bold ${res.correct ? "text-good" : "text-bad"}`}>{res.correct ? "✓ ঠিক!" : "✗ হয়নি"}</p>
            {res.whyBn ? <p className="bn">{res.whyBn}</p> : null}
            <div className="rounded-xl bg-paper p-3">
              <p className="bn text-sm">
                {item.title}: আয়ত্ত {bnNum(res.before)}% → <b>{bnNum(res.after)}%</b>{" "}
                {res.after > res.before ? <span className="text-good">▲</span> : res.after < res.before ? <span className="text-bad">▼</span> : null}
                {res.xp ? <span className="ml-2 text-muted">+{bnNum(res.xp)} XP</span> : null}
              </p>
              <div className="mt-1">
                <MasteryBar mastery={res.after} status={res.after >= 80 ? "strong" : res.after >= 50 ? "learning" : "weak"} />
              </div>
            </div>
            <button type="button" onClick={next} className="btn-primary w-full justify-center py-3 text-lg">
              {done.length + 1 === items.length ? "ফল দেখুন →" : "পরের প্রশ্ন →"}
            </button>
          </div>
        ) : null}

        <div className="mt-3 text-right">
          {note ? (
            <p className="bn text-sm text-muted">{note}</p>
          ) : (
            <button type="button" onClick={() => void report()} className="text-xs text-muted underline">
              ⚑ প্রশ্নে ভুল আছে?
            </button>
          )}
        </div>
      </div>
    </div>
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
    <div className="space-y-4">
      <div className="card text-center">
        <p className="text-5xl" aria-hidden>
          {right >= done.length * 0.8 ? "🌟" : right >= done.length * 0.5 ? "💪" : "🌱"}
        </p>
        <p className="mt-2 text-3xl font-bold">
          {bnNum(right)}/{bnNum(done.length)} ঠিক
        </p>
        {xp ? <p className="text-muted">+{bnNum(xp)} XP</p> : null}
      </div>
      <div className="card">
        <h2 className="font-bold">টপিক অনুযায়ী আয়ত্তের বদল</h2>
        <ul className="mt-3 space-y-3">
          {[...topics.entries()].map(([slug, t]) => (
            <li key={slug}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <Link href={`/grammar/${slug}`} className="font-semibold hover:text-brand">
                  {t.title}
                </Link>
                <span className="text-muted">
                  {t.right}/{t.n} ঠিক · {t.before}% → <b className={t.after >= t.before ? "text-good" : "text-bad"}>{t.after}%</b>
                </span>
              </div>
              <MasteryBar mastery={t.after} status={t.after >= 80 ? "strong" : t.after >= 50 ? "learning" : "weak"} />
            </li>
          ))}
        </ul>
      </div>
      {wrong.length ? (
        <details className="card" open>
          <summary className="cursor-pointer font-semibold">যেগুলো ভুল হয়েছে ({wrong.length})</summary>
          <ul className="mt-3 space-y-3">
            {wrong.map((d) => (
              <li key={d.item.id} className="rounded-xl border border-line p-3 text-sm">
                <p className="font-semibold">{d.item.q}</p>
                <p className="text-good">সঠিক: {d.item.options[d.result.answer]}</p>
                <p className="text-bad">আপনার: {d.item.options[d.choice]}</p>
                {d.result.whyBn ? <p className="bn mt-1 text-muted">{d.result.whyBn}</p> : null}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" onClick={onMore} className="btn-primary">
          আরও ১০টা প্রশ্ন →
        </button>
        <Link href="/skills" className="btn-ghost">
          🧩 দক্ষতার মানচিত্র
        </Link>
      </div>
    </div>
  );
}
