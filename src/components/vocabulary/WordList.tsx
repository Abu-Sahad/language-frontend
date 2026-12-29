"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { bnNum } from "@/lib/bn";
import type { VocabWord } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { SpeakButton } from "../SpeakButton";
import { Ring } from "../Ring";
import { CardDeck } from "./CardDeck";
import type { Vocab } from "./Vocabulary";

const PAGE = 48;
/** A colour per level, light to deep, used for the rings and the small level tag. */
export const LEVEL_TONE = ["text-good", "text-teal", "text-brand", "text-violet", "text-pink", "text-accent"];
const LEVEL_BN = ["একদম শুরু", "সহজ", "প্রাথমিক", "মাঝারি", "উঁচু", "অগ্রসর"];

type Filter = "all" | "new" | "learning" | "strong" | "known";
const FILTERS: [Filter, string][] = [
  ["all", "সব"],
  ["new", "নতুন"],
  ["learning", "পড়ছি"],
  ["strong", "পাকা"],
  ["known", "জানি"],
];

export const sayOf = (en: string) => en.split(" / ")[0].replace(/\s*\(.*\)/, "");

/** Every word by level and topic: read, listen, mark. */
export function WordList({ vocab, initialQuery }: { vocab: Vocab; initialQuery: string }) {
  const { list, shelf, stateOf } = vocab;
  const [query, setQuery] = useState(initialQuery);
  /** null: the learner's own level. */
  const [picked, setPicked] = useState<number | null>(null);
  const [topic, setTopic] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [hide, setHide] = useStoredState("vocabHide", false, (v): v is boolean => typeof v === "boolean");
  const [limit, setLimit] = useState(PAGE);
  const [cards, setCards] = useState<VocabWord[] | null>(null);
  const q = useDeferredValue(query.trim().toLowerCase());
  const level = picked ?? shelf?.level ?? 0;

  const shown = useMemo(() => {
    const fits = (w: VocabWord) => {
      if (q) return w.en.toLowerCase().includes(q) || w.bn.includes(q) || !!w.past?.toLowerCase().includes(q);
      return w.level === level && (!topic || w.topic === topic);
    };
    const out = list.words.filter((w) => {
      if (!fits(w)) return false;
      if (filter === "all") return true;
      const s = stateOf(w.en)?.[0];
      return filter === "new" ? !s : s === filter;
    });
    if (!q) return out;
    const rank = (w: VocabWord) => (w.en.toLowerCase() === q ? 0 : w.en.toLowerCase().startsWith(q) ? 1 : 2);
    return out.sort((a, b) => rank(a) - rank(b));
    // stateOf changes with the marks; a word just marked leaves a filtered list at once, as asked.
  }, [list, q, level, topic, filter, stateOf]);

  const nextWords = shelf?.next.map((n) => vocab.byEn.get(n.en.toLowerCase())).filter((w): w is VocabWord => !!w && !stateOf(w.en)) ?? [];
  const fresh = shown.filter((w) => !stateOf(w.en));
  const topics = list.topics.filter((t) => t.level === level);

  if (cards) return <CardDeck words={cards} vocab={vocab} onClose={() => setCards(null)} />;

  return (
    <div className="space-y-5">
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-3" aria-label="লেভেল">
        {list.levels.map((l, i) => {
          const words = list.words.filter((w) => w.level === i);
          const by = (s: string) => words.filter((w) => stateOf(w.en)?.[0] === s).length;
          const done = by("strong") + by("known");
          const on = !q && level === i;
          return (
            <li key={l.code}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setPicked(i);
                  setTopic("");
                  setQuery("");
                  setLimit(PAGE);
                }}
                className={`flex w-full flex-col items-center gap-1 rounded-2xl border bg-white px-2 py-3 transition hover:-translate-y-0.5 hover:shadow-md ${on ? "border-teal shadow-md ring-2 ring-teal/20" : "border-line"}`}
              >
                <Ring value={done / l.count} extra={by("learning") / l.count} size={54} stroke={6} className={LEVEL_TONE[i]}>
                  <b className="text-sm text-ink">{l.code === "Starter" ? "০" : l.code}</b>
                </Ring>
                <span className="text-xs font-semibold">{LEVEL_BN[i]}</span>
                <span className="text-xs text-muted">{bnNum(l.count)} শব্দ</span>
              </button>
            </li>
          );
        })}
      </ul>

      {nextWords.length >= 4 && !q ? (
        <section className="overflow-hidden rounded-2xl border border-teal/25 bg-gradient-to-br from-teal-soft to-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">🧭 আপনার ঠিক পরের শব্দ</h2>
              <p className="bn text-sm text-muted">আপনার উত্তর আর দাগ দেখে মডেল বেছেছে: খুব সহজও না, নাগালের বাইরেও না।</p>
            </div>
            <button type="button" className="btn-primary" onClick={() => setCards(nextWords)}>
              কার্ডে পড়ুন
            </button>
          </div>
          <ul className="mt-3 flex flex-wrap gap-2">
            {nextWords.slice(0, 8).map((w, i) => (
              <li key={w.en} className="animate-rise" style={{ animationDelay: `${i * 40}ms` }}>
                <button type="button" onClick={() => vocab.open(w)} className="rounded-xl border border-line bg-white px-3 py-1.5 font-semibold transition hover:border-teal hover:text-teal">
                  {w.en}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="card space-y-4">
        <label className="block">
          <span className="sr-only">শব্দ খুঁজুন</span>
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(PAGE);
            }}
            placeholder="সব লেভেলে খুঁজুন: water বা পানি…"
            className="w-full rounded-xl border border-line px-4 py-3 text-lg"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map(([f, label]) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => {
                setFilter(f);
                setLimit(PAGE);
              }}
              className={`chip border py-1 transition ${filter === f ? "border-teal bg-teal text-white" : "border-line bg-white text-ink hover:border-teal"}`}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={hide}
            onClick={() => setHide(!hide)}
            className={`chip border py-1 transition ${hide ? "border-teal bg-teal-soft text-teal" : "border-line bg-white text-ink hover:border-teal"}`}
          >
            🙈 মানে ঢেকে পড়ি
          </button>
        </div>
        {!q ? (
          <label className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted">বিষয়</span>
            <select
              value={topic}
              onChange={(e) => {
                setTopic(e.target.value);
                setLimit(PAGE);
              }}
              className="min-w-0 flex-1 rounded-xl border border-line bg-white px-3 py-2 sm:max-w-sm"
            >
              <option value="">সব বিষয়</option>
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.icon} {t.titleBn} ({bnNum(t.count)})
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted" aria-live="polite">
          {q ? "সব লেভেল মিলিয়ে " : ""}
          {bnNum(shown.length)}টা শব্দ{shown.length && filter === "all" ? `, নতুন ${bnNum(fresh.length)}টা` : ""}
        </p>
        {fresh.length ? (
          <button type="button" className="btn-ghost text-sm" onClick={() => setCards(fresh.slice(0, 10))}>
            🃏 নতুন {bnNum(Math.min(10, fresh.length))}টা কার্ডে পড়ুন
          </button>
        ) : null}
      </div>

      {shown.length ? (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.slice(0, limit).map((w) => (
            <WordCard key={w.en} word={w} vocab={vocab} hide={hide} />
          ))}
        </ul>
      ) : (
        <p className="card text-center text-muted">{q ? `“${query.trim()}” পাওয়া যায়নি। বানান দেখে আবার লিখুন।` : "এই তালিকায় এখন কোনো শব্দ নেই।"}</p>
      )}
      {shown.length > limit ? (
        <div className="text-center">
          <button type="button" className="btn-ghost" onClick={() => setLimit(limit + PAGE)}>
            আরও দেখুন ({bnNum(shown.length - limit)}টা বাকি)
          </button>
        </div>
      ) : null}
    </div>
  );
}

function WordCard({ word: w, vocab, hide }: { word: VocabWord; vocab: Vocab; hide: boolean }) {
  const [peek, setPeek] = useState(false);
  const state = vocab.stateOf(w.en);
  const covered = hide && !peek;
  return (
    <li className={`reveal flex flex-col rounded-2xl border bg-white p-4 transition hover:shadow-md ${state ? "border-teal/35" : "border-line"}`}>
      <div className="flex items-start justify-between gap-2">
        <button type="button" onClick={() => vocab.open(w)} className="group min-w-0 text-left" title="বিস্তারিত দেখুন">
          <span className="text-lg font-bold group-hover:text-teal group-hover:underline">{w.en}</span>
          {w.past ? <span className="ml-1.5 text-sm text-brand">→ {w.past}</span> : null}
          <span className={`ml-2 align-middle text-[11px] font-bold ${LEVEL_TONE[w.level]}`}>{vocab.list.levels[w.level].code}</span>
        </button>
        <SpeakButton text={sayOf(w.en)} />
      </div>
      {covered ? (
        <button type="button" onClick={() => setPeek(true)} className="mt-1 self-start rounded-lg bg-paper px-3 py-1 text-sm text-muted hover:bg-teal-soft hover:text-teal">
          মানে মনে করুন, তারপর চাপুন
        </button>
      ) : (
        <p className={`bn text-ink/85 ${peek ? "animate-pop" : ""}`}>{w.bn}</p>
      )}
      {w.example && !covered ? <p className="mt-1 text-sm text-muted">{w.example}</p> : null}
      <div className="mt-auto pt-3">
        <MarkButtons word={w} vocab={vocab} />
      </div>
    </li>
  );
}

/** "Read" and "know it" for a new word; its state and a way back for a marked one. */
export function MarkButtons({ word, vocab }: { word: VocabWord; vocab: Vocab }) {
  const state = vocab.stateOf(word.en);
  if (!state)
    return (
      <div className="flex gap-2">
        <button type="button" onClick={() => vocab.mark([word.en], "read")} className="flex-1 rounded-xl bg-teal px-3 py-2 text-sm font-semibold text-white transition hover:brightness-110 active:scale-95">
          ✓ পড়েছি
        </button>
        <button
          type="button"
          onClick={() => vocab.mark([word.en], "known")}
          className="flex-1 rounded-xl border border-line px-3 py-2 text-sm font-semibold transition hover:border-brand hover:text-brand active:scale-95"
        >
          আগেই জানি
        </button>
      </div>
    );
  const [status, recall, due, right, wrong] = state;
  const label = status === "known" ? "✓ জানা শব্দ" : status === "strong" ? "💪 পাকা" : due ? "🔁 আজ রিভিশন" : right + wrong === 0 ? "✓ পড়েছেন, কাল ফিরবে" : "✓ রিভিশনে আছে";
  return (
    <div className="animate-pop flex items-center justify-between gap-2">
      <span className={`chip ${status === "known" ? "bg-brand-soft text-brand" : due ? "bg-accent-soft text-accent" : "bg-teal-soft text-teal"}`}>{label}</span>
      {right + wrong > 0 && recall !== null ? (
        <span className="text-xs text-muted" title="এখন মনে থাকার সম্ভাবনা">
          🧠 {bnNum(recall)}%
        </span>
      ) : right + wrong === 0 ? (
        <button type="button" onClick={() => vocab.mark([word.en], null)} className="px-1 text-xs text-muted underline hover:text-ink">
          দাগ তুলুন
        </button>
      ) : null}
    </div>
  );
}
