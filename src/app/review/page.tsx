"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { nextDayFor } from "@/components/ContinueCard";
import { useLearner } from "@/components/LearnerProvider";
import { SpeakButton, speak } from "@/components/SpeakButton";
import { addToDeck, answerReview, getReview } from "@/lib/api";
import type { DeckSummary, MemorySummary, ReviewWord, User } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";

const BOX_LABELS = ["নতুন", "ধাপ ১", "ধাপ ২", "ধাপ ৩", "ধাপ ৪", "ধাপ ৫", "আয়ত্তে"];
const bnNum = (n: number) => n.toLocaleString("bn-BD");

export default function ReviewPage() {
  const { user, loading } = useLearner();

  return (
    <div className="space-y-6">
      <PageHeader
        path="/review"
        icon="🔁"
        title="আজকের রিভিশন"
        intro="একটা ML মডেল হিসাব করে কোন শব্দ আপনি কবে ভুলে যাবেন, আর ঠিক ভোলার আগে (যখন মনে থাকার সম্ভাবনা ৯০%-এ নামে) সেটা ফিরিয়ে আনে। যেটা ভোলার ঝুঁকি বেশি সেটা আগে আসে, যেটা পারেন না সেটা কালই আবার। প্রতিদিন শুধু এখানে যা আসে, সেটুকু করলেই শব্দ মনে থাকবে।"
      >
        <Link href="/daily-words" className="btn-ghost mt-4 text-sm">
          📚 নতুন শব্দ শিখুন: দৈনিক শব্দের কাজ →
        </Link>
      </PageHeader>
      {loading ? (
        <div className="card h-64 animate-pulse" aria-busy="true" />
      ) : user ? (
        <Review key={user.id} user={user} />
      ) : (
        <div className="card">
          <p className="text-lg font-semibold">রিভিশনের জন্য আগে প্রোফাইল খুলুন</p>
          <p className="mt-1 text-muted">আপনার কোন শব্দ কবে আবার দেখতে হবে, সেটা প্রোফাইলে সেভ থাকে।</p>
          <Link href="/" className="btn-primary mt-4">
            হোম পাতায় নাম দিয়ে শুরু করুন
          </Link>
        </div>
      )}
    </div>
  );
}

type Card = ReviewWord & { again?: boolean };

function Review({ user }: { user: User }) {
  const { refresh } = useLearner();
  const [queue, setQueue] = useState<Card[] | null>(null);
  const [deck, setDeck] = useState<DeckSummary | null>(null);
  const [memory, setMemory] = useState<MemorySummary | null>(null);
  // When the last word answered right comes back, for a one-line note.
  const [lastNext, setLastNext] = useState<{ en: string; days: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [session, setSession] = useState({ right: 0, wrong: 0, xp: 0 });
  const [upTo, setUpTo] = useState(() => Math.max(1, nextDayFor(user) - 1));

  useEffect(() => {
    let cancelled = false;
    getReview(user.id)
      .then((r) => {
        if (cancelled) return;
        setQueue(r.due);
        setDeck(r.deck);
        setMemory(r.memory);
      })
      .catch((e: unknown) => !cancelled && setError(e instanceof Error ? e.message : "লোড হয়নি"));
    return () => {
      cancelled = true;
    };
  }, [user.id]);

  async function fillDeck() {
    setBusy(true);
    try {
      const r = await addToDeck(user.id, upTo);
      setQueue(r.due);
      setDeck(r.deck);
      setMemory(r.memory);
      refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "যোগ হয়নি");
    } finally {
      setBusy(false);
    }
  }

  async function loadMore() {
    setBusy(true);
    try {
      const r = await getReview(user.id);
      setQueue(r.due);
      setDeck(r.deck);
      setMemory(r.memory);
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড হয়নি");
    } finally {
      setBusy(false);
    }
  }

  async function answer(correct: boolean) {
    if (!queue?.length) return;
    const [card, ...rest] = queue;
    setBusy(true);
    try {
      // A word missed today comes back once more in this session (not saved twice).
      if (!card.again) {
        const r = await answerReview(user.id, card.en, correct);
        setSession((s) => ({
          right: s.right + (correct ? 1 : 0),
          wrong: s.wrong + (correct ? 0 : 1),
          xp: s.xp + r.xp,
        }));
        setLastNext(correct ? { en: card.en, days: r.days } : null);
      }
      setQueue(correct ? rest : [...rest, { ...card, again: true }]);
      setShown(false);
      if (rest.length === 0 && correct) refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "সেভ হয়নি");
    } finally {
      setBusy(false);
    }
  }

  if (error) return <p className="card text-bad">{error}</p>;
  if (!queue || !deck) return <div className="card h-64 animate-pulse" aria-busy="true" />;

  const deckSize = deck.boxes.reduce((a, b) => a + b, 0);
  const card = queue[0];
  const answered = session.right + session.wrong;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-4">
        {deckSize === 0 ? (
          <div className="card">
            <p className="text-lg font-semibold">আপনার রিভিশন তালিকা এখনো খালি</p>
            <p className="bn mt-1 text-muted">
              কোনো দিনের চেকলিস্টে টিক দিলে সেই দিনের শব্দ নিজে থেকেই এখানে আসবে। অথবা এখনই যোগ করুন:
            </p>
            <DeckFiller upTo={upTo} setUpTo={setUpTo} onFill={fillDeck} busy={busy} />
          </div>
        ) : card ? (
          <div className="card text-center">
            <div className="flex items-center justify-between text-sm text-muted">
              <span>বাকি {queue.length}টা</span>
              <span className="chip bg-paper">
                {card.again ? "আবার" : card.recall != null ? `মনে থাকার সম্ভাবনা ${bnNum(card.recall)}%` : BOX_LABELS[card.box]} ·{" "}
                {card.day ? `Day ${card.day}` : "চ্যাট থেকে"}
              </span>
            </div>
            <p className="mt-8 text-sm text-muted">ইংরেজিতে কী হবে?</p>
            <p className="bn mt-1 text-4xl font-bold">{card.bn}</p>
            {shown ? (
              <div className="animate-pop mt-6">
                <p className="text-4xl font-bold text-brand">{card.en}</p>
                <div className="mt-2 flex justify-center">
                  <SpeakButton text={card.en} />
                  <SpeakButton text={card.en} slow />
                </div>
                <p className="mt-4 text-sm text-muted">মনে মনে যা ভেবেছিলেন, তার সাথে মিলল?</p>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <button type="button" disabled={busy} onClick={() => void answer(false)} className="btn-bad py-3 text-lg">
                    ✗ পারিনি
                  </button>
                  <button type="button" disabled={busy} onClick={() => void answer(true)} className="btn-good py-3 text-lg">
                    ✓ পেরেছি
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setShown(true);
                  speak(card.en);
                }}
                className="btn-primary mt-8 w-full py-3 text-lg"
              >
                উত্তর দেখুন
              </button>
            )}
          </div>
        ) : (
          <div className="card text-center">
            <p className="text-5xl" aria-hidden>
              🎉
            </p>
            <h2 className="mt-2 text-2xl font-bold">
              {user.stats.wordsDue > 0 ? "এই দফা শেষ!" : "আজকের রিভিশন শেষ!"}
            </h2>
            {answered > 0 ? (
              <p className="mt-2 text-muted">
                {session.right}টা পেরেছেন, {session.wrong}টা কাল আবার আসবে · +{session.xp} XP
              </p>
            ) : (
              <p className="mt-2 text-muted">আজ কোনো শব্দ বাকি নেই। কাল আবার আসুন।</p>
            )}
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {user.stats.wordsDue > 0 ? (
                <button type="button" disabled={busy} onClick={() => void loadMore()} className="btn-primary">
                  আরও {user.stats.wordsDue}টা শব্দ বাকি — চালিয়ে যান
                </button>
              ) : null}
              <Link href="/practice?mode=sentence" className={user.stats.wordsDue > 0 ? "btn-ghost" : "btn-primary"}>
                বাক্য সাজাও খেলুন
              </Link>
              <Link href={`/day/${nextDayFor(user)}`} className="btn-ghost">
                Day {nextDayFor(user)}-এ যান
              </Link>
            </div>
          </div>
        )}

        {answered > 0 && card ? (
          <p className="text-center text-sm text-muted">
            এই বসায়: ✓ {session.right} · ✗ {session.wrong} · +{session.xp} XP
            {lastNext ? (
              <>
                <br />“{lastNext.en}” আবার আসবে {bnNum(lastNext.days)} দিন পরে
              </>
            ) : null}
          </p>
        ) : null}
      </div>

      <aside className="space-y-4">
        {memory && memory.words > 0 ? <MemoryCard memory={memory} /> : null}
        <div className="card">
          <h2 className="font-semibold">আপনার শব্দের বাক্স</h2>
          <p className="mt-1 text-sm text-muted">মোট {deckSize}টা শব্দ। ডানে যত যায়, তত পাকা।</p>
          <div className="mt-4 flex h-32 items-end gap-1.5">
            {deck.boxes.map((n, box) => {
              const max = Math.max(1, ...deck.boxes);
              return (
                <div key={box} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-xs font-semibold">{n}</span>
                  <div
                    className={`w-full rounded-t-md ${box === 6 ? "bg-good" : box === 0 ? "bg-line" : "bg-brand"}`}
                    style={{ height: `${Math.max(4, (n / max) * 88)}px`, opacity: box === 0 || box === 6 ? 1 : 0.4 + box * 0.12 }}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-1 flex gap-1.5">
            {BOX_LABELS.map((l) => (
              <span key={l} className="flex-1 text-center text-[10px] leading-tight text-muted">
                {l}
              </span>
            ))}
          </div>
        </div>

        {deck.upcoming.length > 0 ? (
          <div className="card">
            <h2 className="font-semibold">সামনের দিনগুলোতে</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {deck.upcoming.map((u) => (
                <li key={u.date} className="flex justify-between">
                  <span className="text-muted">
                    {new Date(`${u.date}T00:00:00`).toLocaleDateString("bn-BD", { weekday: "long", day: "numeric", month: "short" })}
                  </span>
                  <span className="font-semibold">{u.n}টা শব্দ</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {deckSize > 0 ? (
          <details className="card">
            <summary className="cursor-pointer font-semibold">আরও দিনের শব্দ যোগ করুন</summary>
            <DeckFiller upTo={upTo} setUpTo={setUpTo} onFill={fillDeck} busy={busy} />
          </details>
        ) : null}
      </aside>
    </div>
  );
}

function MemoryCard({ memory }: { memory: MemorySummary }) {
  const learned = memory.reviews >= 10;
  const pct = (n: number) => `${bnNum(Math.round(Math.abs(n - 1) * 100))}%`;
  return (
    <div className="card">
      <h2 className="font-semibold">🧠 আপনার শব্দের স্মৃতি</h2>
      <p className="mt-1 text-sm text-muted">একবার রিভিশন হওয়া {bnNum(memory.words)}টা শব্দ নিয়ে, ML মডেলের হিসাবে।</p>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-paper p-2">
          <dt className="text-xs text-muted">এখন মনে আছে</dt>
          <dd className="text-2xl font-bold text-brand">{bnNum(memory.recallNow ?? 0)}%</dd>
        </div>
        <div className="rounded-xl bg-paper p-2">
          <dt className="text-xs text-muted">রিভিশন না করলে ৭ দিন পরে</dt>
          <dd className="text-2xl font-bold">{bnNum(memory.recallInWeek ?? 0)}%</dd>
        </div>
        <div className="rounded-xl bg-paper p-2">
          <dt className="text-xs text-muted">ভোলার ঝুঁকিতে</dt>
          <dd className="text-2xl font-bold text-warn">{bnNum(memory.atRisk)}টা</dd>
        </div>
      </dl>
      <p className="bn mt-3 text-sm">
        {!learned
          ? `আরও ${bnNum(10 - memory.reviews)}টা রিভিশনের পর মডেল আপনার নিজের মনে রাখার ধরন শিখে নেবে।`
          : memory.factor >= 1.1
            ? `আপনি গড় শিক্ষার্থীর চেয়ে ${pct(memory.factor)} বেশি দিন শব্দ মনে রাখেন, তাই শব্দ একটু দেরিতে ফিরবে।`
            : memory.factor <= 0.9
              ? `আপনি গড়ের চেয়ে ${pct(memory.factor)} তাড়াতাড়ি ভোলেন, তাই শব্দ একটু ঘন ঘন ফিরবে। চিন্তা নেই, নিয়মিত রিভিশনে এটা বাড়ে।`
              : "আপনার মনে রাখার গতি গড় শিক্ষার্থীর মতোই।"}
      </p>
    </div>
  );
}

function DeckFiller({
  upTo,
  setUpTo,
  onFill,
  busy,
}: {
  upTo: number;
  setUpTo: (n: number) => void;
  onFill: () => void;
  busy: boolean;
}) {
  return (
    <div className="mt-3 flex flex-wrap items-end gap-3">
      <label className="block">
        <span className="text-sm text-muted">Day 1 থেকে</span>
        <select
          value={upTo}
          onChange={(e) => setUpTo(Number(e.target.value))}
          className="mt-1 block rounded-xl border border-line bg-white px-3 py-2"
        >
          {Array.from({ length: 45 }, (_, i) => i + 1).map((d) => (
            <option key={d} value={d}>
              Day {d} পর্যন্ত
            </option>
          ))}
        </select>
      </label>
      <button type="button" disabled={busy} onClick={onFill} className="btn-primary">
        শব্দ যোগ করুন
      </button>
    </div>
  );
}
