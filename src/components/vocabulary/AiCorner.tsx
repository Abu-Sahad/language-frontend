"use client";

import { useEffect, useMemo, useState } from "react";
import { makeWordStory } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { celebrate } from "@/lib/celebrate";
import type { VocabWord, WordStory } from "@/lib/types";
import { PlayButton } from "../Controls";
import { Icon } from "../Icon";
import { Options } from "../Sheet";
import { SpeakButton, speakSequence, stopSpeaking } from "../SpeakButton";
import type { Vocab } from "./Vocabulary";
import { sayOf } from "./WordList";
import { SentenceCoach } from "./WordSheet";

const MAX = 8;

/** The AI with the learner's own words: a story written from them, and a coach for their sentences. */
export function AiCorner({ vocab, learnerId }: { vocab: Vocab; learnerId: string }) {
  // Weakest first: those gain the most from being met again in a story.
  const mine = useMemo(
    () =>
      Object.entries(vocab.shelf?.words ?? {})
        .filter(([, s]) => s[0] === "learning")
        .sort((a, b) => (a[1][1] ?? 50) - (b[1][1] ?? 50))
        .map(([en]) => vocab.byEn.get(en))
        .filter((w): w is VocabWord => !!w && !w.en.includes(" / "))
        .slice(0, 30),
    [vocab]
  );
  const [picked, setPicked] = useState<string[] | null>(null);
  const [story, setStory] = useState<WordStory | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turn, setTurn] = useState(0);
  const chosen = picked ?? mine.slice(0, 5).map((w) => w.en);

  if (!vocab.shelf) return <div className="h-64 animate-pulse rounded-2xl bg-paper" aria-busy="true" />;
  if (!vocab.shelf.ai) return <p>AI এখন বন্ধ আছে। একটু পরে আবার আসুন।</p>;
  if (mine.length < 3)
    return (
      <section>
        <h2 className="text-xl">আগে অন্তত তিনটা শব্দে “পড়েছি” দাগ দিন</h2>
        <p className="mt-1">তারপর AI আপনার নিজের শব্দ দিয়ে গল্প লিখে দেবে, আর আপনার বাক্য দেখে দেবে।</p>
      </section>
    );

  const toggle = (en: string) => setPicked(chosen.includes(en) ? chosen.filter((x) => x !== en) : chosen.length < MAX ? [...chosen, en] : chosen);

  async function write() {
    setBusy(true);
    setError(null);
    try {
      setStory(await makeWordStory(learnerId, chosen));
    } catch (e) {
      setError(e instanceof Error ? e.message : "গল্পটা লেখা যায়নি");
    } finally {
      setBusy(false);
    }
  }

  const word = mine[turn % mine.length];
  return (
    <div className="grid items-start gap-x-14 gap-y-12 lg:grid-cols-[1.5fr_1fr]">
      <section aria-labelledby="story-h">
        <h2 id="story-h" className="text-2xl">
          আপনার শব্দ দিয়ে গল্প
        </h2>
        <p className="mt-1">গল্পে দেখলে শব্দ বেশি দিন মনে থাকে। তিন থেকে {bn(MAX)}টা বাছুন। যেগুলো ভুলে যাচ্ছেন, সেগুলো আগে আছে।</p>
        <ul className="mt-4 flex flex-wrap gap-1.5">
          {mine.map((w) => {
            const on = chosen.includes(w.en);
            return (
              <li key={w.en}>
                <button type="button" aria-pressed={on} onClick={() => toggle(w.en)} className={`rounded-lg border-[1.5px] px-2.5 pb-0.5 font-bold transition-colors ${on ? "border-ink bg-flag" : "border-line bg-white hover:border-ink"}`}>
                  {w.en}
                </button>
              </li>
            );
          })}
        </ul>
        <button type="button" disabled={busy || chosen.length < 3} onClick={() => void write()} className="btn-primary mt-4">
          <Icon name="pencil" />
          {busy ? "গল্প লেখা হচ্ছে…" : story ? "নতুন গল্প লিখে দিন" : "গল্প লিখে দিন"}
        </button>
        {error ? (
          <p role="alert" className="mt-3 text-bad">
            {error}
          </p>
        ) : null}
        {busy ? (
          <div aria-hidden className="mt-6 space-y-3">
            {[90, 75, 85, 60].map((w) => (
              <div key={w} className="h-4 animate-pulse rounded-full bg-paper" style={{ width: `${w}%` }} />
            ))}
          </div>
        ) : story ? (
          <Story key={story.title + story.lines[0].en} story={story} vocab={vocab} />
        ) : null}
      </section>

      <section aria-labelledby="coach-h">
        <h2 id="coach-h" className="text-xl">
          নিজের বাক্যে বসান
        </h2>
        <p className="mt-1 mb-3">
          <b>{word.en}</b>: {word.bn}
        </p>
        <SentenceCoach key={word.en} en={word.en} />
        <button type="button" onClick={() => setTurn(turn + 1)} className="mt-3 font-bold text-brand hover:underline">
          অন্য শব্দ দিন
        </button>
      </section>
    </div>
  );
}

/** A sentence with the learner's words standing out; tapping one opens it. */
function Marked({ text, words, onOpen }: { text: string; words: VocabWord[]; onOpen: (w: VocabWord) => void }) {
  const stem = (en: string) => {
    const s = sayOf(en).toLowerCase();
    return s.length > 3 && /[ey]$/.test(s) ? s.slice(0, -1) : s;
  };
  if (!words.length) return text;
  const stems = [...words].sort((a, b) => b.en.length - a.en.length).map((w) => ({ w, s: stem(w.en) }));
  const re = new RegExp(`\\b((?:${stems.map(({ s }) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})[a-z]{0,4})\\b`, "gi");
  return text.split(re).map((part, i) => {
    const hit = i % 2 ? stems.find(({ s }) => part.toLowerCase().startsWith(s))?.w : null;
    return hit ? (
      <button key={i} type="button" onClick={() => onOpen(hit)} className="hl font-bold hover:underline">
        {part}
      </button>
    ) : (
      part
    );
  });
}

function Story({ story, vocab }: { story: WordStory; vocab: Vocab }) {
  const [playing, setPlaying] = useState<number | null>(null);
  const [open, setOpen] = useState<number[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const words = story.used.map((en) => vocab.byEn.get(en.toLowerCase())).filter((w): w is VocabWord => !!w);
  useEffect(() => stopSpeaking, []);

  function choose(q: number, a: number) {
    const all = { ...answers, [q]: a };
    setAnswers(all);
    if (Object.keys(all).length === story.questions.length && story.questions.every((x, i) => all[i] === x.answer)) celebrate({ pieces: 60 });
  }

  return (
    <article className="mt-8 border-t-[1.5px] border-line pt-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-2xl">{story.title}</h3>
        <PlayButton
          quiet
          playing={playing !== null}
          onClick={() => {
            if (playing !== null) {
              stopSpeaking();
              setPlaying(null);
            } else speakSequence(story.lines.map((l) => ({ text: l.en })), setPlaying, () => setPlaying(null));
          }}
        >
          পুরোটা শুনি
        </PlayButton>
      </div>
      <ol className="mt-3">
        {story.lines.map((l, i) => (
          <li key={i} className={`-mx-2 flex items-start gap-1 rounded-lg px-2 py-1.5 transition-colors ${playing === i ? "bg-soft" : ""}`}>
            <SpeakButton text={l.en} className="-ml-2" />
            <div className="min-w-0 flex-1 pt-0.5 text-lg">
              <Marked text={l.en} words={words} onOpen={vocab.open} />{" "}
              {open.includes(i) ? (
                <p className="animate-rise text-base text-muted">{l.bn}</p>
              ) : (
                <button type="button" onClick={() => setOpen([...open, i])} className="text-sm text-muted underline underline-offset-4 hover:text-ink">
                  বাংলা
                </button>
              )}
            </div>
          </li>
        ))}
      </ol>
      {story.missed.length ? <p className="mt-2 text-sm text-muted">গল্পে ঢোকেনি: {story.missed.join(", ")}</p> : null}
      {story.questions.length ? (
        <div className="mt-6 space-y-5">
          <h4 className="text-lg">গল্পটা বুঝেছেন?</h4>
          {story.questions.map((q, qi) => (
            <div key={qi}>
              <p className="font-bold">{q.q}</p>
              <Options options={q.options} right={q.answer} picked={answers[qi] ?? null} onPick={(a) => choose(qi, a)} />
            </div>
          ))}
        </div>
      ) : null}
      <p className="mt-5 text-sm text-muted">গল্পটা AI-এর লেখা, ভুল থাকতে পারে।</p>
    </article>
  );
}
