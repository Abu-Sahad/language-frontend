"use client";

import { useEffect, useMemo, useState } from "react";
import { makeWordStory } from "@/lib/api";
import { bnNum } from "@/lib/bn";
import { celebrate } from "@/lib/celebrate";
import type { VocabWord, WordStory } from "@/lib/types";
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

  if (!vocab.shelf) return <div className="card h-64 animate-pulse" aria-busy="true" />;
  if (!vocab.shelf.ai) return <p className="card text-muted">AI এখন বন্ধ আছে। একটু পরে আবার আসুন।</p>;
  if (mine.length < 3)
    return (
      <div className="card">
        <p className="text-lg font-semibold">আগে অন্তত ৩টা শব্দে “পড়েছি” দাগ দিন</p>
        <p className="bn mt-1 text-muted">তারপর AI আপনার নিজের শব্দ দিয়ে গল্প লিখে দেবে, আর আপনার বাক্য দেখে দেবে।</p>
      </div>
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

  const coachWord = mine[turn % mine.length];
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1.5fr_1fr]">
      <section className="card">
        <h2 className="text-xl font-bold">📖 আপনার শব্দ দিয়ে গল্প</h2>
        <p className="bn mt-1 text-muted">শব্দ গল্পে দেখলে বেশি দিন মনে থাকে। ৩ থেকে {bnNum(MAX)}টা বাছুন; যেগুলো ভোলার ঝুঁকিতে, সেগুলো আগে আছে।</p>
        <ul className="mt-4 flex max-h-44 flex-wrap gap-2 overflow-y-auto p-0.5">
          {mine.map((w) => {
            const on = chosen.includes(w.en);
            return (
              <li key={w.en}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(w.en)}
                  className={`rounded-xl border px-3 py-1.5 font-semibold transition active:scale-95 ${on ? "border-teal bg-teal text-white" : "border-line bg-white hover:border-teal"}`}
                >
                  {w.en}
                </button>
              </li>
            );
          })}
        </ul>
        <button type="button" disabled={busy || chosen.length < 3} onClick={() => void write()} className="btn-primary mt-4">
          ✨ {busy ? "গল্প লেখা হচ্ছে…" : story ? "নতুন গল্প লিখুন" : "গল্প লিখুন"}
        </button>
        {error ? (
          <p role="alert" className="mt-3 text-bad">
            {error}
          </p>
        ) : null}
        {busy ? (
          <div aria-hidden className="mt-5 space-y-3">
            {[90, 75, 85, 60].map((w) => (
              <div key={w} className="h-4 animate-pulse rounded-full bg-paper" style={{ width: `${w}%` }} />
            ))}
          </div>
        ) : story ? (
          <Story key={story.title + story.lines[0].en} story={story} vocab={vocab} />
        ) : null}
      </section>

      <section className="card">
        <h2 className="text-xl font-bold">🧑‍🏫 বাক্যের কোচ</h2>
        <p className="bn mt-1 mb-4 text-muted">
          <b className="text-ink">{coachWord.en}</b> = {coachWord.bn}
        </p>
        <SentenceCoach key={coachWord.en} en={coachWord.en} learnerId={learnerId} />
        <button type="button" onClick={() => setTurn(turn + 1)} className="mt-3 text-sm font-semibold text-brand hover:underline">
          অন্য শব্দ দিন →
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
      <button key={i} type="button" onClick={() => onOpen(hit)} className="rounded bg-teal-soft px-1 font-bold text-teal hover:underline">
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
    <article className="mt-6 border-t border-line pt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-2xl font-bold">{story.title}</h3>
        <button
          type="button"
          className="btn-ghost px-3 py-1.5 text-sm"
          onClick={() => {
            if (playing !== null) {
              stopSpeaking();
              setPlaying(null);
            } else speakSequence(story.lines.map((l) => ({ text: l.en })), setPlaying, () => setPlaying(null));
          }}
        >
          {playing !== null ? "⏹ থামান" : "▶ পুরোটা শুনুন"}
        </button>
      </div>
      <p className="mt-1 text-sm text-muted">না বুঝলে “বাংলা” চাপুন। রঙিন শব্দগুলো আপনার।</p>
      <ol className="mt-3 space-y-1">
        {story.lines.map((l, i) => (
          <li key={i} className={`animate-rise rounded-xl px-3 py-2 transition ${playing === i ? "bg-teal-soft" : ""}`} style={{ animationDelay: `${i * 90}ms` }}>
            <p className="text-lg leading-relaxed">
              <Marked text={l.en} words={words} onOpen={vocab.open} />
              <SpeakButton text={l.en} className="align-middle" />
              {open.includes(i) ? null : (
                <button type="button" onClick={() => setOpen([...open, i])} className="ml-1 text-xs text-muted underline">
                  বাংলা
                </button>
              )}
            </p>
            {open.includes(i) ? <p className="bn animate-rise text-muted">{l.bn}</p> : null}
          </li>
        ))}
      </ol>
      {story.missed.length ? <p className="mt-2 text-sm text-muted">গল্পে ঢোকেনি: {story.missed.join(", ")}</p> : null}

      {story.questions.length ? (
        <div className="mt-5 space-y-4">
          <h4 className="font-bold">বুঝেছেন তো?</h4>
          {story.questions.map((q, qi) => (
            <div key={qi}>
              <p className="font-medium">{q.q}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {q.options.map((o, oi) => {
                  const done = qi in answers;
                  const look = !done ? "border-line hover:border-teal" : oi === q.answer ? "border-good bg-good-soft animate-pop" : answers[qi] === oi ? "border-bad bg-bad-soft animate-shake" : "border-line opacity-50";
                  return (
                    <button key={o} type="button" disabled={done} onClick={() => choose(qi, oi)} className={`rounded-xl border-2 bg-white px-3 py-1.5 transition ${look}`}>
                      {o}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : null}
      <p className="mt-4 text-xs text-muted">গল্পটা AI-এর লেখা।</p>
    </article>
  );
}
