"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getShelf, getVocabulary, markVocab } from "@/lib/api";
import { bnNum } from "@/lib/bn";
import type { VocabShelf, VocabularyList, VocabWord, WordState } from "@/lib/types";
import { useLearner } from "../LearnerProvider";
import { Review } from "../Review";
import { Ring } from "../Ring";
import { AiCorner } from "./AiCorner";
import { Practice } from "./Practice";
import { WordList } from "./WordList";
import { WordSheet } from "./WordSheet";

// The vocabulary page: every word from zero to C1, with four parts: all words
// (read and mark), practice, revision and the AI corner. The learner's marks
// live here, so a mark made in one part shows in the others at once.

export type VocabTab = "words" | "practice" | "review" | "ai";
export type Mark = "read" | "known" | null;

/** What the parts share. */
export type Vocab = {
  list: VocabularyList;
  shelf: VocabShelf | null;
  /** The profile's id, or null for a visitor: they can read, not mark. */
  learnerId: string | null;
  stateOf: (en: string) => WordState | undefined;
  mark: (words: string[], mark: Mark) => void;
  reload: () => void;
  open: (word: VocabWord) => void;
  byEn: Map<string, VocabWord>;
};

const TABS: { id: VocabTab; icon: string; label: string }[] = [
  { id: "words", icon: "📒", label: "সব শব্দ" },
  { id: "practice", icon: "🎯", label: "অনুশীলন" },
  { id: "review", icon: "🔁", label: "রিভিশন" },
  { id: "ai", icon: "✨", label: "AI" },
];

export function Vocabulary({ initialQuery, initialTab }: { initialQuery: string; initialTab: VocabTab }) {
  const { user, learnerId, refresh } = useLearner();
  const [tab, setTab] = useState<VocabTab>(initialTab);
  const [list, setList] = useState<VocabularyList | null>(null);
  const [shelf, setShelf] = useState<VocabShelf | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [opened, setOpened] = useState<VocabWord | null>(null);

  useEffect(() => {
    let off = false;
    getVocabulary()
      .then((v) => !off && setList(v))
      .catch((e: unknown) => !off && setError(e instanceof Error ? e.message : "শব্দ লোড হয়নি"));
    return () => {
      off = true;
    };
  }, []);

  useEffect(() => {
    if (!learnerId) return;
    let off = false;
    getShelf(learnerId)
      .then((s) => !off && setShelf(s))
      .catch((e: unknown) => !off && setNotice(e instanceof Error ? e.message : "আপনার দাগগুলো লোড হয়নি"));
    return () => {
      off = true;
    };
  }, [learnerId, version]);

  const reload = useCallback(() => {
    setVersion((v) => v + 1);
    refresh();
  }, [refresh]);

  const byEn = useMemo(() => new Map(list?.words.map((w) => [w.en.toLowerCase(), w])), [list]);

  /** Shown at once, saved behind; a failed save puts the marks back and says so. */
  const mark = useCallback(
    (words: string[], to: Mark) => {
      if (!learnerId) {
        setNotice("দাগ সেভ রাখতে আগে হোম পাতায় নাম দিয়ে প্রোফাইল খুলুন।");
        return;
      }
      const keys = words.map((w) => w.toLowerCase());
      const before: Record<string, WordState | undefined> = {};
      setNotice(null);
      const put = (next: (key: string, was: WordState | undefined) => WordState | undefined) =>
        setShelf((s) => {
          if (!s) return s;
          const all = { ...s.words };
          for (const k of keys) {
            const now = next(k, all[k]);
            if (now) all[k] = now;
            else delete all[k];
          }
          return { ...s, words: all };
        });
      put((k, was) => {
        before[k] = was;
        // A word with a revision history keeps it.
        if (was && was[3] + was[4] > 0) return was;
        return to === "read" ? ["learning", null, false, 0, 0] : to === "known" ? ["known", null, false, 0, 0] : undefined;
      });
      markVocab(learnerId, words, to).catch(() => {
        put((k) => before[k]);
        setNotice("দাগটা সেভ হয়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।");
      });
    },
    [learnerId]
  );

  function go(next: VocabTab) {
    setTab(next);
    const url = new URL(window.location.href);
    if (next === "words") url.searchParams.delete("tab");
    else url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url);
    if (next !== "words") reload();
  }

  if (error)
    return (
      <div className="card">
        <p className="text-bad">{error}</p>
        <button type="button" className="btn-ghost mt-3" onClick={() => window.location.reload()}>
          আবার চেষ্টা করুন
        </button>
      </div>
    );
  if (!list) return <div className="card h-96 animate-pulse" aria-busy="true" />;

  const vocab: Vocab = { list, shelf: learnerId ? shelf : null, learnerId, stateOf: (en) => (learnerId ? shelf?.words[en.toLowerCase()] : undefined), mark, reload, open: setOpened, byEn };
  const due = learnerId ? (user?.stats.wordsDue ?? shelf?.due ?? 0) : 0;

  return (
    <div className="space-y-6">
      {tab === "words" ? <Summary vocab={vocab} onCheck={() => go("practice")} /> : null}

      <div className="sticky top-14 z-10 -mx-4 border-b border-line bg-paper/95 px-4 py-2 backdrop-blur sm:mx-0 sm:rounded-xl sm:border sm:px-2">
        <div role="tablist" aria-label="শব্দভান্ডারের অংশ" className="grid grid-cols-4 gap-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls="vocab-panel"
              onClick={() => go(t.id)}
              className={`relative flex flex-col items-center gap-0.5 rounded-lg px-1 py-1.5 text-sm font-semibold transition sm:flex-row sm:justify-center sm:gap-2 sm:py-2.5 sm:text-base ${
                tab === t.id ? "bg-white text-teal shadow-sm ring-1 ring-line" : "text-muted hover:text-ink"
              }`}
            >
              <span aria-hidden>{t.icon}</span>
              {t.label}
              {t.id === "review" && due > 0 ? <span className="absolute top-0.5 right-1 rounded-md bg-accent px-1.5 text-[11px] font-bold text-white sm:static">{bnNum(due)}</span> : null}
            </button>
          ))}
        </div>
      </div>

      {notice ? (
        <p role="alert" className="animate-rise flex flex-wrap items-center gap-3 rounded-xl border border-warn/30 bg-warn-soft px-4 py-3 text-warn">
          {notice}
          {learnerId ? null : (
            <Link href="/" className="font-semibold underline">
              প্রোফাইল খুলুন
            </Link>
          )}
        </p>
      ) : null}

      <div key={tab} id="vocab-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="animate-fade">
        {tab === "words" ? (
          <WordList vocab={vocab} initialQuery={initialQuery} />
        ) : !learnerId ? (
          <NeedProfile />
        ) : tab === "practice" ? (
          <Practice vocab={vocab} learnerId={learnerId} onRevise={() => go("review")} />
        ) : tab === "review" ? (
          user ? (
            <Review key={user.id} user={user} />
          ) : (
            <div className="card h-64 animate-pulse" aria-busy="true" />
          )
        ) : (
          <AiCorner vocab={vocab} learnerId={learnerId} />
        )}
      </div>

      {opened ? <WordSheet key={opened.en} word={opened} vocab={vocab} onClose={() => setOpened(null)} /> : null}
    </div>
  );
}

function NeedProfile() {
  return (
    <div className="card">
      <p className="text-lg font-semibold">এই অংশের জন্য আগে প্রোফাইল খুলুন</p>
      <p className="mt-1 text-muted">শুধু নাম দিলেই হবে। কোন শব্দ পড়েছেন আর কোনটা ভুলছেন, প্রোফাইলেই সেভ থাকে।</p>
      <Link href="/" className="btn-primary mt-4">
        নাম দিয়ে শুরু করুন
      </Link>
    </div>
  );
}

/** How far along: words marked, and the model's estimate of how many they know in all. */
function Summary({ vocab, onCheck }: { vocab: Vocab; onCheck: () => void }) {
  const { shelf, list } = vocab;
  if (!shelf) return null;
  const states = list.words.map((w) => vocab.stateOf(w.en)?.[0]);
  const count = (s: string) => states.filter((x) => x === s).length;
  const [learning, strong, known] = [count("learning"), count("strong"), count("known")];
  const total = list.words.length;
  const size = shelf.size;
  return (
    <section aria-label="আপনার শব্দের হিসাব" className="grid gap-4 md:grid-cols-2">
      <div className="card flex items-center gap-5">
        <Ring value={(strong + known) / total} extra={learning / total} size={92} stroke={9} className="text-teal">
          <b className="block text-xl text-ink">{bnNum(learning + strong + known)}</b>
          <span className="text-[11px] text-muted">/ {bnNum(total)}</span>
        </Ring>
        <dl className="grid flex-1 gap-1 text-sm">
          {(
            [
              ["পড়ছি, রিভিশনে আছে", learning, "bg-teal/40"],
              ["পাকা হয়ে গেছে", strong, "bg-teal"],
              ["আগে থেকেই জানি", known, "bg-brand"],
            ] as const
          ).map(([label, n, dot]) => (
            <div key={label} className="flex items-center gap-2">
              <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${dot}`} />
              <dt className="flex-1 text-muted">{label}</dt>
              <dd className="font-bold">{bnNum(n)}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="card flex flex-col justify-center">
        {size ? (
          <>
            <p className="text-sm text-muted">ML মডেলের আন্দাজ: এখানকার {bnNum(total)}টা শব্দের মধ্যে আপনি জানেন প্রায়</p>
            <p className="mt-1 text-3xl font-bold text-teal">{bnNum(size.words)}টা</p>
            <p className="bn text-sm text-muted">
              ({bnNum(size.from)} থেকে {bnNum(size.to)}-এর মধ্যে; {bnNum(size.answers)}টা উত্তর আর দাগ দেখে)
            </p>
          </>
        ) : (
          <>
            <p className="font-semibold">আপনি এখন কতগুলো শব্দ জানেন?</p>
            <p className="bn mt-1 text-sm text-muted">২ মিনিটের যাচাই দিন। জানা শব্দে নিজে থেকেই দাগ পড়বে, আর আপনার জন্য ঠিক পরের শব্দগুলো বাছা হবে।</p>
          </>
        )}
        <button type="button" onClick={onCheck} className="btn-ghost mt-3 self-start text-sm">
          ⚡ {size ? "আরও যাচাই করে হিসাব পাকা করুন" : "শব্দ যাচাই শুরু করুন"}
        </button>
      </div>
    </section>
  );
}
