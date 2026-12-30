"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { answerListening } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { celebrate } from "@/lib/celebrate";
import type { ListeningItem, ListeningResult } from "@/lib/types";
import { Choices, Waves } from "../Controls";
import { Icon } from "../Icon";
import { useLearner } from "../LearnerProvider";
import { NextStepAfter } from "../NextStepAfter";
import { Verdict } from "../Sheet";
import { SpeakButton, speakSequence, stopSpeaking } from "../SpeakButton";
import { Section, Spread } from "./Shell";

const SPEEDS = [
  { id: 0.75, label: "ধীরে" },
  { id: 0.9, label: "মাঝারি" },
  { id: 1, label: "স্বাভাবিক" },
];

/** One piece: listen with the text hidden, answer, then see the answers and what was said. */
export function ListenLesson({ item }: { item: ListeningItem }) {
  const { user, refresh } = useLearner();
  const [rate, setRate] = useState(0.9);
  const [plays, setPlays] = useState(0);
  const [line, setLine] = useState<number | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>(() => item.questions.map(() => null));
  const [result, setResult] = useState<ListeningResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => stopSpeaking(), []);

  function play(from = 0) {
    setPlays((p) => p + 1);
    speakSequence(
      item.lines.slice(from).map((l) => ({ text: l.en, pitch: item.speakers[l.who]?.pitch ?? 1, rate })),
      (i) => setLine(from + i),
      () => setLine(null)
    );
  }
  function stop() {
    stopSpeaking();
    setLine(null);
  }

  async function submit() {
    if (!user || answers.some((a) => a == null)) return;
    setBusy(true);
    setError(null);
    stop();
    try {
      const r = await answerListening(user.id, item.id, answers as number[], Math.max(1, plays));
      setResult(r);
      if (r.right === item.questions.length) celebrate();
      if (r.xp) refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function again() {
    setResult(null);
    setAnswers(item.questions.map(() => null));
    setPlays(0);
  }

  const speaking = line === null ? null : item.lines[line];
  const ready = answers.every((a) => a != null);
  const names = Object.entries(item.speakers);

  return (
    <Spread
      left={
        <>
          <Section i={0} title="লেখা না দেখে শুনুন">
            <p>প্রথমবার শুধু মূল কথাটা ধরুন: কারা কথা বলছে, কী নিয়ে। দ্বিতীয়বার প্রশ্নগুলো মাথায় রেখে শুনুন। যা বলা হলো তার লেখা আর বাংলা উত্তর দেওয়ার পরে দেখাবে।</p>
            <div className="overflow-hidden rounded-xl border-[1.5px] border-edge bg-white">
              <div className="flex items-center gap-4 px-4 py-4 sm:px-5">
                <button
                  type="button"
                  onClick={() => (line === null ? play() : stop())}
                  aria-label={line === null ? "শুনুন" : "থামান"}
                  className="grid size-16 shrink-0 place-items-center rounded-full bg-ink text-white transition hover:bg-brand active:scale-95"
                >
                  <Icon name={line === null ? "play" : "stop"} className="size-8" />
                </button>
                <ul className="flex min-w-0 flex-1 flex-wrap gap-2" aria-live="polite">
                  {names.map(([who, s]) => {
                    const on = speaking?.who === who;
                    return (
                      <li key={who} className={`flex items-center gap-2 rounded-lg border-[1.5px] px-3 pt-0.5 pb-1 font-bold transition-colors ${on ? "border-ink bg-flag" : "border-line"}`}>
                        {s.name}
                        {on ? <Waves /> : null}
                      </li>
                    );
                  })}
                </ul>
              </div>
              {/* One mark for each line that is said. */}
              <div className="flex gap-[3px] px-4 sm:px-5" aria-hidden>
                {item.lines.map((_, i) => (
                  <span key={i} className={`h-1.5 min-w-0 flex-1 rounded-full transition-colors ${line !== null && i <= line ? "bg-ink" : "bg-line"}`} />
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-3 pb-3.5 sm:px-5">
                <Choices label="গতি" value={rate} options={SPEEDS} onChange={setRate} />
                <span className="text-sm text-muted">{plays ? `${bn(plays)} বার শুনেছেন` : "একবারও শোনেননি"}</span>
              </div>
            </div>
          </Section>
          {result ? (
            <Section i={1} title="যা বলা হয়েছিল">
              <button type="button" className="btn-ghost" onClick={() => (line === null ? play() : stop())}>
                <Icon name={line === null ? "play" : "stop"} />
                {line === null ? "লেখা দেখে শুনুন" : "থামান"}
              </button>
              <ol className="border-t-[1.5px] border-line">
                {item.lines.map((l, i) => (
                  <li key={i} className={`border-b-[1.5px] border-line py-2.5 transition-colors sm:grid sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:gap-3 ${line === i ? "bg-soft" : ""}`}>
                    <span className="text-sm font-bold text-deep sm:pt-0.5">{item.speakers[l.who]?.name ?? l.who}</span>
                    <span className="flex items-start gap-2">
                      <span className="min-w-0 flex-1">
                        <span className="block leading-snug font-bold">
                          <span className={line === i ? "hl hl-draw" : ""}>{l.en}</span>
                        </span>
                        <span className="block text-muted">{l.bn}</span>
                      </span>
                      <SpeakButton text={l.en} className="-mr-2" />
                    </span>
                  </li>
                ))}
              </ol>
            </Section>
          ) : null}
        </>
      }
      right={
        <section aria-label="প্রশ্ন">
          <h2 className="text-xl sm:text-2xl">কী বুঝলেন?</h2>
          {result ? (
            <div className="mt-3 animate-rise space-y-3 rounded-xl border-[1.5px] border-edge bg-white px-4 pt-3 pb-4">
              <p className="text-3xl font-bold">
                {bn(result.right)}/{bn(item.questions.length)} {result.xp ? <span className="flag align-middle">+{bn(result.xp)} XP</span> : null}
              </p>
              <p>
                শোনার লেভেল {result.before.level === result.after.level ? `এখন ${result.after.level}` : `${result.before.level} থেকে ${result.after.level}`}।{" "}
                {result.right === item.questions.length ? "সবটা বুঝেছেন।" : "এবার বাঁ দিকের লেখা দেখে আরেকবার শুনুন, কোথায় ফসকে গেছে ধরা পড়বে।"}
              </p>
              <div className="flex flex-wrap gap-2">
                <NextStepAfter kind="listening" slug={item.id} />
                <button type="button" className="btn-ghost" onClick={again}>
                  <Icon name="repeat" />
                  আবার
                </button>
              </div>
            </div>
          ) : null}
          <ol className="mt-4 space-y-6">
            {item.questions.map((q, qi) => {
              const r = result?.results[qi];
              return (
                <li key={qi}>
                  <fieldset>
                    <legend className="font-bold">
                      {bn(qi + 1)}. {q.q}
                    </legend>
                    <div className="mt-2 grid gap-1.5">
                      {q.options.map((o, oi) => {
                        const picked = answers[qi] === oi;
                        const look = r
                          ? oi === r.answer
                            ? "border-good bg-good text-white"
                            : picked
                              ? "border-bad bg-white text-bad line-through decoration-2"
                              : "border-line bg-white/60 text-muted"
                          : picked
                            ? "border-ink bg-ink text-white"
                            : "border-edge bg-white hover:bg-flag";
                        return (
                          <button
                            key={oi}
                            type="button"
                            disabled={!!result || busy}
                            onClick={() => setAnswers((a) => a.map((v, i) => (i === qi ? oi : v)))}
                            aria-pressed={picked}
                            className={`rounded-xl border-[1.5px] px-4 pt-1.5 pb-2 text-left leading-snug font-bold transition-colors disabled:cursor-default ${look}`}
                          >
                            {o}
                          </button>
                        );
                      })}
                    </div>
                    {r ? (
                      <div className="mt-2">
                        <Verdict ok={r.correct} />
                        <p className="mt-1">{r.whyBn}</p>
                      </div>
                    ) : null}
                  </fieldset>
                </li>
              );
            })}
          </ol>
          {!result ? (
            <div className="mt-6">
              {user ? (
                <button type="button" className="btn-primary" disabled={!ready || busy} onClick={() => void submit()}>
                  {busy ? "দেখছি…" : "মিলিয়ে দেখুন"}
                </button>
              ) : (
                <p>
                  উত্তর মিলিয়ে দেখতে{" "}
                  <Link href="/#start" className="link">
                    নাম দিয়ে শুরু করুন
                  </Link>
                  , পাসওয়ার্ড লাগে না।
                </p>
              )}
            </div>
          ) : null}
          {error ? <p className="mt-2 text-sm text-bad">{error}</p> : null}
        </section>
      }
    />
  );
}
