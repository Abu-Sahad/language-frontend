"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { addToDeck, answerReview, getReview } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { blankOut } from "@/lib/judgeWord";
import { currentStep, sessionSteps } from "@/lib/session";
import type { DeckSummary, LevelStep, MemorySummary, ReviewWord, User } from "@/lib/types";
import { useLevels } from "./CourseProvider";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";
import { Sheet, Verdict } from "./Sheet";
import { SpeakButton, speak } from "./SpeakButton";

/** The deck's boxes: how long a word stays away before it is asked again. */
const BOX = ["নতুন", "১ দিন", "২ দিন", "৪ দিন", "৭ দিন", "১৫ দিন", "পাকা"];
/** Lessons that bring words with them. */
const WITH_WORDS: LevelStep["kind"][] = ["words", "basics", "plan"];

type Card = ReviewWord & { again?: boolean };
type Loaded = { due: Card[]; deck: DeckSummary; memory: MemorySummary };

/** The words due today, one by one, with the state of the learner's memory beside them. */
export function Review({ user }: { user: User }) {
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

  function put(r: Loaded) {
    setQueue(r.due);
    setDeck(r.deck);
    setMemory(r.memory);
  }

  useEffect(() => {
    let alive = true;
    getReview(user.id)
      .then((r) => alive && put(r))
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : "লোড হয়নি"));
    return () => {
      alive = false;
    };
  }, [user.id]);

  /** Runs one request with the buttons off; what went wrong is shown. */
  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (e) {
      setError(e instanceof Error ? e.message : "হয়নি, আবার চেষ্টা করুন");
    } finally {
      setBusy(false);
    }
  }

  const fillDeck = (chapter: number) =>
    run(async () => {
      const r = await addToDeck(user.id, chapter);
      setAdded(r.added ? `Chapter ${chapter}-এর ${bn(r.added)}টা শব্দ যোগ হয়েছে।` : `Chapter ${chapter}-এর সব শব্দ আগে থেকেই আছে।`);
      put(r);
      refresh();
    });

  const answer = (correct: boolean) =>
    run(async () => {
      if (!queue?.length) return;
      const [card, ...rest] = queue;
      // A word missed today comes back once more in this session (not saved twice).
      if (!card.again) {
        const r = await answerReview(user.id, card.en, correct);
        setSession((s) => ({ right: s.right + (correct ? 1 : 0), wrong: s.wrong + (correct ? 0 : 1), xp: s.xp + r.xp }));
        setLastNext(correct ? { en: card.en, days: r.days } : null);
      }
      setQueue(correct ? rest : [...rest, { ...card, again: true }]);
      setShown(false);
      if (rest.length === 0 && correct) refresh();
    });

  // 1 and 2 answer, once the word is shown.
  useEffect(() => {
    if (!shown || busy) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.key === "1") void answer(false);
      if (e.key === "2") void answer(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!queue || !deck) return error ? <p className="text-bad">{error}</p> : <div className="h-64 animate-pulse rounded-2xl bg-paper" aria-busy="true" />;

  const deckSize = deck.boxes.reduce((a, b) => a + b, 0);
  const card = queue[0];
  const blank = card?.example ? blankOut(card.example, card.en) : null;
  const answered = session.right + session.wrong;
  const left = user.stats.wordsDue;
  const next = currentStep(sessionSteps(user).filter((s) => s.id !== "review"));

  return (
    <div className="grid gap-x-14 gap-y-12 lg:grid-cols-[1.4fr_1fr]">
      <div className="min-w-0">
        {deckSize === 0 ? (
          <section>
            <h2 className="text-xl">এখনো কোনো শব্দ জমেনি</h2>
            <p className="mt-1">যে শব্দ শিখবেন, নিজে থেকেই এখানে আসবে। আগে থেকে জানা কোনো অধ্যায়ের শব্দ ঝালাই করতে চাইলে এখনই আনুন।</p>
            <DeckFiller here={user.path.chapter} onFill={(n) => void fillDeck(n)} busy={busy} note={added} />
          </section>
        ) : card ? (
          <section aria-label="রিভিশনের শব্দ">
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-bold">ইংরেজিতে কী?</p>
              <span className="text-sm font-bold text-muted">বাকি {bn(queue.length)}টা</span>
            </div>
            <Sheet key={card.en + queue.length} className="min-h-52">
              <p className="animate-slide pt-1 text-3xl font-bold">{card.bn}</p>
              <p className="mt-0.5 text-muted">{blank && !shown ? blank : "\u00a0"}</p>
              {shown ? (
                <div className="animate-rise">
                  <p className="ruled -mx-4 mt-2 flex! items-center gap-1 px-4 text-[1.75rem] font-bold">
                    {card.en}
                    <SpeakButton text={card.en} />
                    <SpeakButton text={card.en} slow />
                  </p>
                  {card.example ? (
                    <p className="mt-2 flex items-center gap-1">
                      {card.example}
                      <SpeakButton text={card.example} />
                    </p>
                  ) : null}
                </div>
              ) : (
                <button
                  type="button"
                  className="btn-primary mt-4 px-7 text-lg"
                   
                  autoFocus
                  onClick={() => {
                    setShown(true);
                    speak(card.en);
                  }}
                >
                  মনে মনে বলেছি, দেখান
                </button>
              )}
            </Sheet>
            {shown ? (
              <div className="mt-3 grid animate-rise grid-cols-2 gap-2.5">
                <button type="button" disabled={busy} onClick={() => void answer(false)} className="btn-ghost py-3 text-lg">
                  <Icon name="close" className="text-bad" />
                  পারিনি
                </button>
                <button type="button" disabled={busy} onClick={() => void answer(true)} className="btn-good py-3 text-lg">
                  <Icon name="check" />
                  পেরেছি
                </button>
              </div>
            ) : null}
            <p className="mt-4 text-sm text-muted">
              {card.again ? "এই শব্দটা একটু আগে পারেননি।" : card.recall != null ? `মডেলের হিসাবে মনে থাকার সম্ভাবনা ${bn(card.recall)}%।` : "প্রথম রিভিশন।"}
              {answered ? ` এ পর্যন্ত ${bn(session.right)}টা পেরেছেন, ${bn(session.wrong)}টা পারেননি।` : ""}
              {lastNext ? ` “${lastNext.en}” ফিরবে ${bn(lastNext.days)} দিন পরে।` : ""}
            </p>
          </section>
        ) : (
          <section className="animate-rise space-y-4">
            <Verdict ok>{left > 0 ? "এই দফা শেষ" : "আজকের রিভিশন শেষ"}</Verdict>
            <p>
              {answered
                ? `${bn(session.right)}টা পেরেছেন। ${session.wrong ? `${bn(session.wrong)}টা কাল আবার আসবে। ` : ""}পেলেন ${bn(session.xp)} XP।`
                : "আজ আর কোনো শব্দ বাকি নেই। কাল আবার আসুন।"}
            </p>
            <div className="flex flex-wrap gap-2">
              {left > 0 ? (
                <button type="button" disabled={busy} onClick={() => void run(async () => put(await getReview(user.id)))} className="btn-primary">
                  আরও {bn(left)}টা বাকি, চালিয়ে যাই
                </button>
              ) : null}
              {next ? (
                <Link href={next.href} className={left > 0 ? "btn-ghost" : "btn-primary"}>
                  এরপর: {next.title}
                  <Icon name="arrow-right" />
                </Link>
              ) : null}
            </div>
          </section>
        )}
        {error ? <p className="mt-3 text-bad">{error}</p> : null}
      </div>

      <aside className="space-y-9">
        {memory && memory.words > 0 ? <Memory memory={memory} /> : null}
        {deckSize > 0 ? (
          <section aria-labelledby="boxes">
            <h2 id="boxes" className="text-lg">
              {bn(deckSize)}টা শব্দ কতটা পাকা
            </h2>
            <p className="text-sm text-muted">প্রতিবার পারলে শব্দটা আরও দেরিতে ফেরে।</p>
            <ol className="mt-3 flex items-end gap-1.5">
              {deck.boxes.map((n, i) => (
                <li key={i} className="flex flex-1 flex-col items-center text-xs">
                  <b>{bn(n)}</b>
                  <span className={`w-full rounded-t ${i === 6 ? "bg-good" : i ? "bg-flag" : "bg-muted/35"}`} style={{ height: `${Math.max(3, (n / Math.max(1, ...deck.boxes)) * 84)}px` }} aria-hidden />
                  <span className="w-full border-t-[1.5px] border-line pt-1 text-center whitespace-nowrap">{BOX[i]}</span>
                </li>
              ))}
            </ol>
          </section>
        ) : null}
        {deck.upcoming.length ? (
          <section aria-labelledby="coming">
            <h2 id="coming" className="text-lg">
              সামনের দিনগুলোতে
            </h2>
            <ul className="mt-2 border-t-[1.5px] border-line">
              {deck.upcoming.map((u) => (
                <li key={u.date} className="flex justify-between border-b-[1.5px] border-line py-1.5">
                  {new Date(`${u.date}T00:00:00`).toLocaleDateString("bn-BD", { weekday: "long", day: "numeric", month: "short" })}
                  <b>{bn(u.n)}টা</b>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {deckSize > 0 ? (
          <details className="group">
            <summary className="flex w-fit list-none items-center gap-2 font-bold">
              অন্য অধ্যায়ের শব্দ আনুন
              <Icon name="down" className="transition group-open:rotate-180" />
            </summary>
            <DeckFiller here={user.path.chapter} onFill={(n) => void fillDeck(n)} busy={busy} note={added} />
          </details>
        ) : null}
      </aside>
    </div>
  );
}

function Memory({ memory }: { memory: MemorySummary }) {
  const pct = (n: number) => `${bn(Math.round(Math.abs(n - 1) * 100))}%`;
  const rows = [
    ["এখন মনে আছে", `${bn(memory.recallNow ?? 0)}%`],
    ["রিভিশন না করলে ৭ দিন পরে", `${bn(memory.recallInWeek ?? 0)}%`],
    ["ভোলার ঝুঁকিতে", `${bn(memory.atRisk)}টা`],
  ];
  return (
    <section aria-labelledby="memory">
      <h2 id="memory" className="text-lg">
        আপনার শব্দের স্মৃতি
      </h2>
      <dl className="mt-2 border-t-[1.5px] border-line">
        {rows.map(([t, d]) => (
          <div key={t} className="flex items-baseline justify-between gap-3 border-b-[1.5px] border-line py-1.5">
            <dt>{t}</dt>
            <dd className="text-xl font-bold">{d}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-sm">
        {memory.reviews < 10
          ? `আর ${bn(10 - memory.reviews)}টা রিভিশনের পরে মডেল আপনার মনে রাখার ধরন শিখে নেবে।`
          : memory.factor >= 1.1
            ? `আপনি গড়ের চেয়ে ${pct(memory.factor)} বেশি দিন শব্দ মনে রাখেন, তাই একটু দেরিতে ফিরবে।`
            : memory.factor <= 0.9
              ? `আপনি গড়ের চেয়ে ${pct(memory.factor)} তাড়াতাড়ি ভোলেন, তাই একটু ঘন ঘন ফিরবে। নিয়মিত করলে এটা বাড়ে।`
              : "আপনার মনে রাখার গতি গড় শিক্ষার্থীর মতোই।"}
      </p>
    </section>
  );
}

function DeckFiller({ here, onFill, busy, note }: { here: number | null; onFill: (chapter: number) => void; busy: boolean; note: string | null }) {
  const levels = useLevels();
  const [picked, setPicked] = useState<number | null>(null);
  const chapters = levels.flatMap((l) => l.chapters).filter((c) => c.steps.some((s) => WITH_WORDS.includes(s.kind)));
  if (!chapters.length) return null;
  // The chapter just left behind, unless the learner picks another.
  const chosen = picked ?? (chapters.findLast((c) => c.n < (here ?? Infinity)) ?? chapters[0]).n;
  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-2">
        <select aria-label="কোন অধ্যায়ের শব্দ" value={chosen} onChange={(e) => setPicked(Number(e.target.value))} className="field min-w-0 flex-1 basis-56">
          {chapters.map((c) => (
            <option key={c.n} value={c.n}>
              Chapter {c.n}: {c.titleBn}
            </option>
          ))}
        </select>
        <button type="button" disabled={busy} onClick={() => onFill(chosen)} className="btn-primary">
          শব্দ আনুন
        </button>
      </div>
      {note ? (
        <p className="mt-2 font-bold text-good" role="status">
          {note}
        </p>
      ) : null}
    </div>
  );
}
