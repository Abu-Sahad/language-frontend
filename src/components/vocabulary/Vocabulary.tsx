"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getShelf, getVocabulary, markVocab } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import type { VocabShelf, VocabularyList, VocabWord, WordState } from "@/lib/types";
import { useLearner } from "../LearnerProvider";
import { NeedProfile } from "../NeedProfile";
import { Review } from "../Review";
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

/** The flag colour (data-l) of each level of the list: it has no B1−. */
export const FLAG = [0, 1, 2, 4, 5, 6];

const TABS: { id: VocabTab; label: string }[] = [
  { id: "words", label: "সব শব্দ" },
  { id: "practice", label: "অনুশীলন" },
  { id: "review", label: "রিভিশন" },
  { id: "ai", label: "গল্প" },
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
        setNotice("দাগ সেভ রাখতে আগে নাম দিন।");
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
      <div>
        <p className="text-bad">{error}</p>
        <button type="button" className="btn-ghost mt-3" onClick={() => window.location.reload()}>
          আবার চেষ্টা করুন
        </button>
      </div>
    );
  if (!list) return <div className="h-96 animate-pulse rounded-2xl bg-paper" aria-busy="true" />;

  const vocab: Vocab = { list, shelf: learnerId ? shelf : null, learnerId, stateOf: (en) => (learnerId ? shelf?.words[en.toLowerCase()] : undefined), mark, reload, open: setOpened, byEn };
  const due = learnerId ? (user?.stats.wordsDue ?? shelf?.due ?? 0) : 0;

  return (
    <div>
      <div role="tablist" aria-label="শব্দভান্ডারের অংশ" className="mb-8 flex gap-1 overflow-x-auto rounded-2xl bg-paper p-1.5 no-scrollbar">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls="vocab-panel"
            onClick={() => go(t.id)}
            className={`shrink-0 rounded-xl px-2.5 pt-1.5 pb-2 font-bold sm:flex-1 whitespace-nowrap transition-colors max-sm:flex-1 sm:px-5 sm:text-lg ${tab === t.id ? "bg-flag" : "text-muted hover:bg-white hover:text-ink"}`}
          >
            {t.label}
            {t.id === "review" && due > 0 ? <span className="ml-1.5 rounded bg-ink px-1.5 text-sm text-white">{bn(due)}</span> : null}
          </button>
        ))}
      </div>

      {notice ? (
        <p role="alert" className="mb-6 animate-rise font-bold text-bad">
          {notice}{" "}
          {learnerId ? null : (
            <Link href="/#start" className="link">
              নাম দিই
            </Link>
          )}
        </p>
      ) : null}

      <div key={tab} id="vocab-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="animate-fade">
        {tab === "words" ? (
          <WordList vocab={vocab} initialQuery={initialQuery} onCheck={() => go("practice")} />
        ) : !learnerId ? (
          <NeedProfile why="কোন শব্দ পড়েছেন আর কোনটা ভুলছেন, আপনার নামেই জমা থাকে।" />
        ) : tab === "practice" ? (
          <Practice vocab={vocab} learnerId={learnerId} onRevise={() => go("review")} />
        ) : tab === "review" ? (
          user ? (
            <Review key={user.id} user={user} />
          ) : (
            <div className="h-64 animate-pulse rounded-2xl bg-paper" aria-busy="true" />
          )
        ) : (
          <AiCorner vocab={vocab} learnerId={learnerId} />
        )}
      </div>

      {opened ? <WordSheet key={opened.en} word={opened} vocab={vocab} onClose={() => setOpened(null)} /> : null}
    </div>
  );
}
