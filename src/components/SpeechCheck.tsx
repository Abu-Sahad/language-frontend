"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { bnNum } from "@/lib/bn";
import { logPractice } from "@/lib/api";
import { compareWords } from "@/lib/compare";
import type { Example } from "@/lib/types";
import { AiPronounce, useWhisper } from "./AiPronounce";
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
          ? "মাইক্রোফোনের অনুমতি দিন (browser-এর address bar-এ মাইক আইকনে চাপ দিন)।"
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
    <div className="card">
      <h3 className="text-lg font-semibold">বলে দেখুন (Speaking check)</h3>
      <p className="mt-1 text-sm text-muted">
        একটা বাক্য বেছে নিন, আগে শুনুন, তারপর মাইকে চাপ দিয়ে জোরে বলুন।
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {sentences.map((s, i) => (
          <button
            key={s.en}
            type="button"
            onClick={() => choose(i)}
            className={`rounded-lg border px-3 py-1 text-sm ${
              i === index ? "border-brand bg-brand-soft text-brand" : "border-line text-muted hover:bg-paper"
            }`}
          >
            বাক্য {bnNum(i + 1)}
          </button>
        ))}
      </div>

      <div className="mt-4 rounded-xl bg-paper p-4">
        <div className="flex items-start justify-between gap-2">
          <p className="text-xl font-semibold">{target.en}</p>
          <div className="flex">
            <SpeakButton text={target.en} />
            <SpeakButton text={target.en} slow />
          </div>
        </div>
        <p className="bn mt-1 text-muted">{target.bn}</p>
      </div>

      {supported ? (
        <div className="mt-4">
          <button type="button" onClick={listen} disabled={listening} className="btn-primary">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
            </svg>
            {listening ? "শুনছি… বলুন" : "মাইকে বলুন"}
          </button>

          {problem ? <p className="mt-3 text-bad">{problem}</p> : null}

          {result ? (
            <div className="mt-4">
              <p className="text-sm text-muted">যা শোনা গেল: “{heard}”</p>
              <p className="mt-2 flex flex-wrap gap-1.5 text-lg">
                {result.marks.map((m, i) => (
                  <span
                    key={`${m.word}-${i}`}
                    className={`rounded px-1.5 ${m.ok ? "bg-good-soft text-good" : "bg-bad-soft text-bad"}`}
                  >
                    {m.word}
                  </span>
                ))}
              </p>
              <p className={`mt-2 font-semibold ${result.score >= 80 ? "text-good" : "text-warn"}`}>
                {bnNum(result.score)}% মিলেছে —{" "}
                {result.score >= 80
                  ? "চমৎকার!"
                  : "লাল শব্দগুলো আবার শুনে, ধীরে ধীরে বলুন।"}
              </p>
            </div>
          ) : null}
        </div>
      ) : null}

      {whisper && user ? (
        <div className="mt-5 border-t border-line pt-4">
          {supported ? <p className="mb-2 text-sm font-semibold">আরও খুঁটিয়ে: AI দিয়ে উচ্চারণের স্কোর</p> : null}
          <AiPronounce key={target.en} target={target.en} label={supported ? "🎯 AI দিয়ে উচ্চারণ যাচাই" : "🎤 মাইকে বলুন (AI শুনবে)"} />
        </div>
      ) : !supported ? (
        <p className="mt-4 rounded-xl bg-warn-soft p-3 text-warn">
          এই browser মাইকে শোনা সাপোর্ট করে না (Chrome বা Edge-এ কাজ করে)। তবুও বাক্যটা শুনে জোরে ৩ বার বলুন।
        </p>
      ) : null}
    </div>
  );
}
