"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLearner } from "@/components/LearnerProvider";
import { SpeakButton, speak } from "@/components/SpeakButton";
import { addToDeck, answerReview, getReview } from "@/lib/api";
import { bnNum } from "@/lib/bn";
import { blankOut } from "@/lib/judgeWord";
import { currentStep, sessionSteps } from "@/lib/session";
import type { DeckSummary, LevelStep, MemorySummary, ReviewWord, User } from "@/lib/types";
import { useLevels } from "@/lib/useLevels";
import { PageHeader } from "@/components/PageHeader";

const BOX_LABELS = ["নতুন", "ধাপ ১", "ধাপ ২", "ধাপ ৩", "ধাপ ৪", "ধাপ ৫", "আয়ত্তে"];
/** Lessons that bring words with them. */
const WITH_WORDS: LevelStep["kind"][] = ["words", "basics", "plan"];

export default function ReviewPage() {
  const { user, loading } = useLearner();

  return (
    <div className="space-y-6">
      <PageHeader
        path="/review"
        icon="🔁"
        title="আজকের রিভিশন"
        intro="যে শব্দগুলো ভোলার সময় হয়ে এসেছে, আজ শুধু সেগুলো। রোজ এটুকু করলেই শব্দ মনে থাকবে; যেটা পারবেন না, সেটা কাল আবার আসবে।"
      >
        <Link href="/daily-words" className="btn-ghost mt-4 text-sm">
          📚 নতুন শব্দ শিখুন: আজকের শব্দ →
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
  const [added, setAdded] = useState<string | null>(null);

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

  async function fillDeck(chapter: number) {
    setBusy(true);
    setAdded(null);
    try {
      const r = await addToDeck(user.id, chapter);
      setAdded(r.added ? `অধ্যায় ${bnNum(chapter)}-এর ${bnNum(r.added)}টা শব্দ যোগ হয়েছে।` : `অধ্যায় ${bnNum(chapter)}-এর সব শব্দ আগে থেকেই আপনার তালিকায় আছে।`);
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
  const blank = card?.example ? blankOut(card.example, card.en) : null;
  const answered = session.right + session.wrong;
  const next = currentStep(sessionSteps(user).filter((s) => s.id !== "review"));

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-4">
        {deckSize === 0 ? (
          <div className="card">
            <p className="text-lg font-semibold">আপনার রিভিশন তালিকা এখনো খালি</p>
            <p className="bn mt-1 text-muted">
              যে শব্দ শিখবেন (আজকের শব্দ, শব্দের প্যাক, পাঠ), সেগুলো নিজে থেকেই এখানে আসবে। আগে থেকে জানা অধ্যায়ের শব্দ ঝালাই করতে চাইলে এখনই যোগ করুন:
            </p>
            <DeckFiller here={user.path.chapter} onFill={fillDeck} busy={busy} note={added} />
          </div>
        ) : card ? (
          <div className="card text-center">
            <div className="flex items-center justify-between text-sm text-muted">
              <span>বাকি {bnNum(queue.length)}টা</span>
              <span className="chip bg-paper">
                {card.again ? "আবার" : card.recall != null ? `মনে থাকার সম্ভাবনা ${bnNum(card.recall)}%` : BOX_LABELS[card.box]} ·{" "}
                {card.day ? `পাঠ ${bnNum(card.day)}` : (card.from ?? "নিজের শব্দ")}
              </span>
            </div>
            <p className="mt-8 text-sm text-muted">ইংরেজিতে কী হবে?</p>
            <p className="bn mt-1 text-4xl font-bold">{card.bn}</p>
            {blank && !shown ? <p className="mt-3 text-ink/80">“{blank}”</p> : null}
            {shown ? (
              <div className="animate-pop mt-6">
                <p className="text-4xl font-bold text-brand">{card.en}</p>
                <div className="mt-2 flex justify-center">
                  <SpeakButton text={card.en} />
                  <SpeakButton text={card.en} slow />
                </div>
                {card.example ? (
                  <p className="mt-2 flex items-center justify-center gap-1 text-ink/80">
                    <span>“{card.example}”</span>
                    <SpeakButton text={card.example} />
                  </p>
                ) : null}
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
                {bnNum(session.right)}টা পেরেছেন, {bnNum(session.wrong)}টা কাল আবার আসবে · +{bnNum(session.xp)} XP
              </p>
            ) : (
              <p className="mt-2 text-muted">আজ কোনো শব্দ বাকি নেই। কাল আবার আসুন।</p>
            )}
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {user.stats.wordsDue > 0 ? (
                <button type="button" disabled={busy} onClick={() => void loadMore()} className="btn-primary">
                  আরও {bnNum(user.stats.wordsDue)}টা শব্দ বাকি — চালিয়ে যান
                </button>
              ) : null}
              {next ? (
                <Link href={next.href} className={user.stats.wordsDue > 0 ? "btn-ghost" : "btn-primary"}>
                  আজকের পরের কাজ: {next.icon} {next.title} →
                </Link>
              ) : null}
              <Link href="/practice/sentence" className={next || user.stats.wordsDue > 0 ? "btn-ghost" : "btn-primary"}>
                বাক্য সাজাও খেলুন
              </Link>
            </div>
          </div>
        )}

        {answered > 0 && card ? (
          <p className="text-center text-sm text-muted">
            এই বসায়: ✓ {bnNum(session.right)} · ✗ {bnNum(session.wrong)} · +{bnNum(session.xp)} XP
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
          <p className="mt-1 text-sm text-muted">মোট {bnNum(deckSize)}টা শব্দ। ডানে যত যায়, তত পাকা।</p>
          <div className="mt-4 flex h-32 items-end gap-1.5">
            {deck.boxes.map((n, box) => {
              const max = Math.max(1, ...deck.boxes);
              return (
                <div key={box} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-xs font-semibold">{bnNum(n)}</span>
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
                  <span className="font-semibold">{bnNum(u.n)}টা শব্দ</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {deckSize > 0 ? (
          <details className="card">
            <summary className="cursor-pointer font-semibold">অন্য অধ্যায়ের শব্দ যোগ করুন</summary>
            <DeckFiller here={user.path.chapter} onFill={fillDeck} busy={busy} note={added} />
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

function DeckFiller({ here, onFill, busy, note }: { here: number | null; onFill: (chapter: number) => void; busy: boolean; note: string | null }) {
  const levels = useLevels();
  const [picked, setPicked] = useState<number | null>(null);
  const chapters = levels?.flatMap((l) => l.chapters).filter((c) => c.steps.some((s) => WITH_WORDS.includes(s.kind))) ?? [];
  if (!chapters.length) return null;
  // The chapter just left behind, unless the learner picks another.
  const chosen = picked ?? (chapters.findLast((c) => c.n < (here ?? Infinity)) ?? chapters[0]).n;
  return (
    <>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <label className="block min-w-0">
          <span className="text-sm text-muted">কোন অধ্যায়ের শব্দ</span>
          <select value={chosen} onChange={(e) => setPicked(Number(e.target.value))} className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2">
            {chapters.map((c) => (
              <option key={c.n} value={c.n}>
                অধ্যায় {bnNum(c.n)}: {c.titleBn}
              </option>
            ))}
          </select>
        </label>
        <button type="button" disabled={busy} onClick={() => onFill(chosen)} className="btn-primary">
          শব্দ যোগ করুন
        </button>
      </div>
      {note ? (
        <p className="bn mt-2 text-sm font-semibold text-good" role="status">
          {note}
        </p>
      ) : null}
    </>
  );
}
