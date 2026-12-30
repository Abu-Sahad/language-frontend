"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { logPractice } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { compareWords } from "@/lib/compare";
import type { Example } from "@/lib/types";
import { AiPronounce, useWhisper } from "./AiPronounce";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";
import { SpeakButton } from "./SpeakButton";

// Minimal typing for the Web Speech API (Chrome / Edge ship it prefixed).
type RecognitionResultEvent = { results: ArrayLike<ArrayLike<{ transcript: string }>> };
export type Recognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: RecognitionResultEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type RecognitionCtor = new () => Recognition;

export function getRecognition(): RecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const noop = () => () => {};

/** Pick a sentence, say it into the mic, and see which words came through. */
export function SpeechCheck({ sentences }: { sentences: Example[] }) {
  const supported = useSyncExternalStore(noop, () => getRecognition() !== null, () => true);
  const [index, setIndex] = useState(0);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const recRef = useRef<Recognition | null>(null);
  const { user, refresh } = useLearner();
  const whisper = useWhisper();

  if (sentences.length === 0) return null;
  const target = sentences[index];
  const result = heard !== null ? compareWords(target.en, heard) : null;

  function listen() {
    const Ctor = getRecognition();
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      const text = e.results[0][0].transcript;
      setHeard(text);
      // A good attempt earns practice XP.
      if (user && compareWords(target.en, text).score >= 80) {
        void logPractice(user.id, "speech").then(refresh, () => {});
      }
    };
    rec.onerror = (e) =>
      setProblem(
        e.error === "not-allowed"
          ? "মাইক্রোফোনের অনুমতি দিন (ওপরে ঠিকানার পাশে মাইকের ছবিতে চাপ দিন)।"
          : e.error === "no-speech"
            ? "কিছু শোনা যায়নি। আবার চেষ্টা করুন, একটু জোরে বলুন।"
            : "শোনা গেল না। আবার চেষ্টা করুন।"
      );
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setHeard(null);
    setProblem(null);
    setListening(true);
    rec.start();
  }

  function choose(i: number) {
    recRef.current?.stop();
    setIndex(i);
    setHeard(null);
    setProblem(null);
  }

  return (
    <div className="overflow-hidden rounded-xl border-[1.5px] border-edge bg-white">
      {sentences.length > 1 ? (
        <div className="flex border-b-[1.5px] border-line" role="tablist" aria-label="বাক্য">
          {sentences.map((s, i) => (
            <button
              key={s.en}
              type="button"
              role="tab"
              aria-selected={i === index}
              onClick={() => choose(i)}
              className={`min-w-10 flex-1 border-line pt-1 pb-1.5 text-sm font-bold transition-colors not-first:border-l-[1.5px] sm:flex-none sm:px-4 ${i === index ? "bg-ink text-white" : "hover:bg-soft"}`}
            >
              {bn(i + 1)}
            </button>
          ))}
        </div>
      ) : null}
      <div className="px-4 pt-3 pb-4">
        <div className="flex items-start gap-2">
          <p className="min-w-0 flex-1 text-xl leading-snug font-bold">
            {result
              ? result.marks.map((m, i) => (
                  <span key={i} className={m.ok ? "text-good" : "text-bad underline decoration-wavy decoration-[1.5px] underline-offset-4"}>
                    {target.en.split(/\s+/)[i] ?? m.word}{" "}
                  </span>
                ))
              : target.en}
          </p>
          <SpeakButton text={target.en} />
          <SpeakButton text={target.en} slow className="-ml-2" />
        </div>
        <p className="mt-0.5 text-muted">{target.bn}</p>

        {supported ? (
          <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2">
            <button type="button" onClick={listen} disabled={listening} className={listening ? "btn-bad" : "btn-primary"}>
              <Icon name="mic" />
              {listening ? "শুনছি… বলুন" : heard !== null ? "আবার বলুন" : "মাইকে বলুন"}
            </button>
            {result ? (
              <p className={`font-bold ${result.score >= 80 ? "text-good" : "text-bad"}`} aria-live="polite">
                {bn(result.score)}% মিলেছে। <span className="font-normal text-ink">{result.score >= 80 ? "পরিষ্কার শোনা গেছে।" : "লাল শব্দগুলো শুনে ধীরে আবার বলুন।"}</span>
              </p>
            ) : null}
          </div>
        ) : null}
        {problem ? <p className="mt-2 text-sm text-bad">{problem}</p> : null}
        {result && result.score < 100 ? <p className="mt-2 text-sm text-muted">শোনা গেছে: {heard}</p> : null}

        {whisper && user ? (
          <div className="mt-4 border-t-[1.5px] border-line pt-3.5">
            <AiPronounce key={target.en} target={target.en} label={supported ? "AI দিয়ে উচ্চারণ মাপুন" : "মাইকে বলুন"} quiet={supported} />
          </div>
        ) : !supported ? (
          <p className="mt-3 text-muted">এই ব্রাউজারে মাইকে শোনা যায় না (Chrome বা Edge-এ যায়)। তবু বাক্যটা শুনে তিনবার জোরে বলুন।</p>
        ) : null}
      </div>
    </div>
  );
}
