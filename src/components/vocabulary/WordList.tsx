"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { bnNum as bn } from "@/lib/bn";
import type { VocabWord } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { Choices, Switch } from "../Controls";
import { Icon } from "../Icon";
import { SpeakButton } from "../SpeakButton";
import { CardDeck } from "./CardDeck";
import { FLAG, type Vocab } from "./Vocabulary";

const PAGE = 60;

type Filter = "all" | "new" | "learning" | "strong" | "known";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "সব" },
  { id: "new", label: "নতুন" },
  { id: "learning", label: "পড়ছি" },
  { id: "strong", label: "পাকা" },
  { id: "known", label: "জানি" },
];

/** What the voice reads. */
export const sayOf = (en: string) => en.split(" / ")[0].replace(/\s*\(.*\)/, "");

/** Every word by level and topic: read, listen, mark. */
export function WordList({ vocab, initialQuery, onCheck }: { vocab: Vocab; initialQuery: string; onCheck: () => void }) {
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

  if (cards) return <CardDeck words={cards} vocab={vocab} onClose={() => setCards(null)} />;

  const nextWords = shelf?.next.map((n) => vocab.byEn.get(n.en.toLowerCase())).filter((w): w is VocabWord => !!w && !stateOf(w.en)) ?? [];
  const fresh = shown.filter((w) => !stateOf(w.en));
  const topics = list.topics.filter((t) => t.level === level);
  const change = (f: () => void) => {
    f();
    setLimit(PAGE);
  };

  return (
    <div data-l={FLAG[level]}>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6" aria-label="লেভেল">
        {list.levels.map((l, i) => {
          const words = list.words.filter((w) => w.level === i);
          const by = (s: string) => words.filter((w) => stateOf(w.en)?.[0] === s).length;
          const sure = (by("strong") + by("known")) / l.count;
          const on = !q && level === i;
          return (
            <li key={l.code} data-l={FLAG[i]}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() =>
                  change(() => {
                    setPicked(i);
                    setTopic("");
                    setQuery("");
                  })
                }
                className={`w-full rounded-xl border-[1.5px] px-3 pt-2 pb-3 text-left transition-colors ${on ? "border-ink bg-flag" : "border-transparent bg-soft hover:border-ink"}`}
              >
                <b className="block text-xl leading-tight">{l.code}</b>
                <span className="text-sm">{bn(l.count)} শব্দ</span>
                {/* Full: strong or known. Pale: being learnt. */}
                <span className="mt-1.5 flex h-2 overflow-hidden rounded-full border-[1.5px] border-edge bg-white" title={`${bn(Math.round(sure * 100))}% আয়ত্তে`}>
                  <span className="bg-ink" style={{ width: `${sure * 100}%` }} />
                  <span className="bg-ink/30" style={{ width: `${(by("learning") / l.count) * 100}%` }} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {shelf ? <Summary vocab={vocab} onCheck={onCheck} /> : null}

      {nextWords.length >= 4 && !q ? (
        <section className="mt-8 rounded-2xl bg-soft p-5" aria-labelledby="next-words">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="next-words" className="text-xl">
                এখন যেগুলো শেখা উচিত
              </h2>
              <p>আপনার উত্তর দেখে বাছা: খুব সহজও না, নাগালের বাইরেও না।</p>
            </div>
            <button type="button" className="btn-primary" onClick={() => setCards(nextWords)}>
              <Icon name="cards" />
              কার্ডে পড়ি
            </button>
          </div>
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {nextWords.slice(0, 10).map((w) => (
              <li key={w.en}>
                <button type="button" onClick={() => vocab.open(w)} className="rounded-lg border-[1.5px] border-edge bg-white px-3 pb-0.5 text-lg font-bold hover:bg-flag">
                  {w.en}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="mt-9 grid gap-3 lg:grid-cols-[1.3fr_1fr]">
        <label className="relative block">
          <span className="sr-only">শব্দ খুঁজুন</span>
          <Icon name="search" className="absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted" />
          <input type="search" value={query} onChange={(e) => change(() => setQuery(e.target.value))} placeholder="ইংরেজি বা বাংলায় খুঁজুন" className="field pl-11 text-lg" />
        </label>
        {!q ? (
          <select aria-label="বিষয়" value={topic} onChange={(e) => change(() => setTopic(e.target.value))} className="field">
            <option value="">{list.levels[level].code}: সব বিষয়</option>
            {topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.titleBn} ({bn(t.count)})
              </option>
            ))}
          </select>
        ) : null}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Choices label="কোন শব্দ" value={filter} options={FILTERS} onChange={(f) => change(() => setFilter(f))} />
        <Switch on={hide} onChange={setHide}>
          মানে ঢেকে পড়ি
        </Switch>
        {fresh.length ? (
          <button type="button" className="ml-auto font-bold text-brand hover:underline" onClick={() => setCards(fresh.slice(0, 10))}>
            নতুন {bn(Math.min(10, fresh.length))}টা কার্ডে পড়ি
          </button>
        ) : null}
      </div>

      <p className="mt-6 text-sm text-muted" aria-live="polite">
        {q ? "সব লেভেল মিলিয়ে " : ""}
        {bn(shown.length)}টা শব্দ
      </p>
      {shown.length ? (
        <ul className="mt-1.5 grid gap-x-10 border-t-[1.5px] border-line lg:grid-cols-2">
          {shown.slice(0, limit).map((w) => (
            <WordRow key={w.en} word={w} vocab={vocab} hide={hide} code={q ? list.levels[w.level].code : null} />
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-lg">{q ? `“${query.trim()}” পাওয়া যায়নি। বানানটা দেখে আবার লিখুন।` : "এই তালিকায় এখন কোনো শব্দ নেই।"}</p>
      )}
      {shown.length > limit ? (
        <button type="button" className="btn-ghost mt-5" onClick={() => setLimit(limit + PAGE)}>
          আরও দেখি, {bn(shown.length - limit)}টা বাকি
        </button>
      ) : null}
    </div>
  );
}

/** How far along: words marked, and the model's estimate of how many they know in all. */
function Summary({ vocab, onCheck }: { vocab: Vocab; onCheck: () => void }) {
  const { list, shelf } = vocab;
  const count = (s: string) => list.words.filter((w) => vocab.stateOf(w.en)?.[0] === s).length;
  const size = shelf?.size;
  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
      <p>
        পড়ছেন <b>{bn(count("learning"))}</b>, পাকা <b>{bn(count("strong"))}</b>, আগে থেকেই জানেন <b>{bn(count("known"))}</b>
        <span className="block">
          {size ? (
            <>
              হিসাবে {bn(list.words.length)}টার মধ্যে জানেন প্রায় <b>{bn(size.words)}টা</b> <span className="text-muted">({bn(size.from)} থেকে {bn(size.to)}-এর মধ্যে)</span>
            </>
          ) : (
            "কতগুলো জানেন, দুই মিনিটে মেপে নিতে পারেন। জানা শব্দে নিজে থেকেই দাগ পড়বে।"
          )}
        </span>
      </p>
      <button type="button" onClick={onCheck} className="btn-ghost">
        {size ? "আবার মাপি" : "মেপে দেখি"}
      </button>
    </div>
  );
}

function WordRow({ word: w, vocab, hide, code }: { word: VocabWord; vocab: Vocab; hide: boolean; code: string | null }) {
  const [peek, setPeek] = useState(false);
  const covered = hide && !peek;
  return (
    <li className="flex items-start gap-1 border-b-[1.5px] border-line py-3">
      <SpeakButton text={sayOf(w.en)} className="-ml-2" />
      <div className="min-w-0 flex-1">
        <p className="leading-snug">
          <button type="button" onClick={() => vocab.open(w)} className="text-left text-xl font-bold hover:underline" title="আরও জানুন">
            {w.en}
          </button>
          {w.past ? <span className="ml-1.5 text-muted">{w.past}</span> : null}
          {code ? (
            <span className="flag ml-2 align-middle" data-l={FLAG[w.level]}>
              {code}
            </span>
          ) : null}
        </p>
        {covered ? (
          <button type="button" onClick={() => setPeek(true)} className="rounded bg-paper px-2 text-sm font-bold text-muted hover:bg-flag hover:text-ink">
            মানে মনে করুন, তারপর চাপুন
          </button>
        ) : (
          <p>{w.bn}</p>
        )}
        {w.example && !covered ? <p className="text-sm text-muted">{w.example}</p> : null}
      </div>
      <MarkButtons word={w} vocab={vocab} />
    </li>
  );
}

/** "Read" and "know it" for a new word; its state and a way back for a marked one. */
export function MarkButtons({ word, vocab }: { word: VocabWord; vocab: Vocab }) {
  const state = vocab.stateOf(word.en);
  const cls = "rounded-lg border-[1.5px] px-2.5 pt-0.5 pb-1 text-sm leading-snug font-bold transition active:translate-y-px";
  if (!state)
    return (
      <span className="flex shrink-0 flex-col items-stretch gap-1.5">
        <button type="button" onClick={() => vocab.mark([word.en], "read")} className={`${cls} border-edge bg-white hover:bg-flag`}>
          পড়েছি
        </button>
        <button type="button" onClick={() => vocab.mark([word.en], "known")} className={`${cls} border-line text-muted hover:border-ink hover:text-ink`}>
          জানি
        </button>
      </span>
    );
  const [status, recall, due, right, wrong] = state;
  const seen = right + wrong > 0;
  return (
    <span className="flex shrink-0 animate-pop flex-col items-end text-sm">
      <span className="flag gap-1">
        <Icon name={due ? "repeat" : "check"} className="size-4" />
        {status === "known" ? "জানা" : status === "strong" ? "পাকা" : due ? "আজ রিভিশন" : "পড়ছি"}
      </span>
      {seen && recall !== null ? (
        <span className="text-muted" title="এখন মনে থাকার সম্ভাবনা">
          মনে আছে {bn(recall)}%
        </span>
      ) : !seen ? (
        <button type="button" onClick={() => vocab.mark([word.en], null)} className="text-muted hover:text-ink hover:underline">
          দাগ তুলি
        </button>
      ) : null}
    </span>
  );
}
