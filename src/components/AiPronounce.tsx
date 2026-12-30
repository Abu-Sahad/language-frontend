"use client";

import { useEffect, useRef, useState } from "react";
import { assessSpeech, logPractice, speechStatus, type SpeechAssessment, type WordMark } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { useRecorder } from "@/lib/recorder";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";
import { speak } from "./SpeakButton";

// The AI pronunciation check: the learner reads a sentence aloud, Whisper
// listens, and the page shows a score for each skill, which words came
// through, where the long pauses were, and Bangla tips for the hard sounds.

/** true / false once the server has answered whether AI listening is on. */
export function useWhisper() {
  const [on, setOn] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    void speechStatus().then((s) => alive && setOn(s.whisper));
    return () => {
      alive = false;
    };
  }, []);
  return on;
}

/** Each word as it was heard: right, near, another word, or not said. */
export const WORD_STYLE: Record<WordMark["status"], string> = {
  ok: "text-good",
  close: "text-warn underline decoration-dotted decoration-2 underline-offset-4",
  missed: "text-bad underline decoration-wavy decoration-[1.5px] underline-offset-4",
  skipped: "text-muted line-through decoration-2",
};
const WORD_HELP: Record<WordMark["status"], string> = {
  ok: "ঠিক",
  close: "কাছাকাছি",
  missed: "অন্য শব্দ শোনা গেছে",
  skipped: "শোনা যায়নি",
};
const VERDICT: Record<SpeechAssessment["verdict"], { text: string; tone: string }> = {
  great: { text: "একদম পরিষ্কার শোনা গেছে।", tone: "text-good" },
  good: { text: "ভালো হয়েছে। দাগ দেওয়া শব্দগুলো আরেকবার ঠিক করে নিন।", tone: "text-ink" },
  retry: { text: "আরেকবার: আগে শুনুন, তারপর ধীরে পুরোটা বলুন।", tone: "text-warn" },
  silent: { text: "কিছু শোনা যায়নি। মাইকের কাছে এসে একটু জোরে বলুন।", tone: "text-bad" },
};
const toneOf = (score: number) => (score >= 85 ? "good" : score >= 65 ? "ink" : "warn");
const FILL = { good: "bg-good", ink: "bg-ink", warn: "bg-flag" };
const STROKE = { good: "stroke-good", ink: "stroke-ink", warn: "stroke-flag" };

export function MicLevel({ level }: { level: number }) {
  return (
    <span className="flex h-5 items-end gap-0.5" aria-hidden>
      {[0.25, 0.55, 0.85, 0.55, 0.25].map((k, i) => (
        <span key={i} className="w-1 rounded-full bg-current transition-[height] duration-75" style={{ height: `${Math.max(15, Math.min(100, level * k * 160))}%` }} />
      ))}
    </span>
  );
}

function Bar({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <div title={hint}>
      <div className="flex justify-between text-sm">
        <span className="font-bold">{label}</span>
        <span>{bn(value)}</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full border-[1.5px] border-edge bg-white">
        <div className={`grow-x h-full ${FILL[toneOf(value)]}`} style={{ width: `${Math.max(3, value)}%` }} />
      </div>
    </div>
  );
}

export function AssessmentView({ a, audioUrl }: { a: SpeechAssessment; audioUrl?: string | null }) {
  const v = VERDICT[a.verdict];
  const score = a.scores.overall;
  return (
    <div className="animate-rise space-y-3.5">
      <div className="flex items-center gap-4">
        <svg viewBox="0 0 80 80" className="size-20 shrink-0" role="img" aria-label={`মোট স্কোর ${bn(score)}`}>
          <circle cx="40" cy="40" r="34" fill="none" strokeWidth="7" className="stroke-line" />
          <circle cx="40" cy="40" r="34" fill="none" strokeWidth="7" strokeLinecap="round" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - score} className={`draw ${STROKE[toneOf(score)]}`} transform="rotate(-90 40 40)" />
          <text x="40" y="42" textAnchor="middle" dominantBaseline="central" fontSize="24" fontWeight="700" fill="currentColor">
            {bn(score)}
          </text>
        </svg>
        <div className="min-w-0 flex-1">
          <p className={`font-bold ${v.tone}`}>{v.text}</p>
          {a.heard ? <p className="text-sm text-muted">শোনা গেছে: {a.heard}</p> : null}
        </div>
      </div>

      {a.heard ? (
        <>
          <p className="flex flex-wrap gap-x-2 gap-y-1 text-lg" aria-label="প্রতিটা শব্দ">
            {a.words.map((w, i) => (
              <button
                key={`${w.word}-${i}`}
                type="button"
                onClick={() => speak(w.word, 0.7)}
                title={`${WORD_HELP[w.status]}${w.heard && w.status !== "ok" ? `: ${w.heard}` : ""} · শুনতে চাপুন`}
                className={`font-bold ${WORD_STYLE[w.status]}`}
              >
                {w.word}
              </button>
            ))}
          </p>
          <p className="text-sm text-muted">
            <span className={WORD_STYLE.close}>কাছাকাছি</span>, <span className={WORD_STYLE.missed}>অন্য শব্দ</span>, <span className={WORD_STYLE.skipped}>বাদ পড়েছে</span>। শব্দে চাপ দিলে
            শুনবেন।
          </p>

          <div className="grid gap-3 sm:grid-cols-3">
            <Bar label="শব্দ ঠিক" value={a.scores.accuracy} hint="কতগুলো শব্দ ঠিকঠাক শোনা গেছে" />
            <Bar label="সাবলীলতা" value={a.scores.fluency} hint="গতি আর লম্বা থামা" />
            <Bar label="স্পষ্টতা" value={a.scores.clarity} hint="AI কতটা নিশ্চিত হয়ে শুনতে পেরেছে" />
          </div>

          <p className="text-sm text-muted">
            মিনিটে {bn(a.wpm)}টা শব্দ{a.wpm ? (a.wpm < 80 ? ", একটু ধীর" : a.wpm > 180 ? ", একটু দ্রুত" : ", ভালো গতি") : ""}।
            {a.pauses.length ? ` লম্বা থামা: ${a.pauses.map((p) => `“${p.after}”-এর পরে ${bn(p.seconds)} সেকেন্ড`).join(", ")}।` : ""}
          </p>

          {a.tips.length ? (
            <ul className="space-y-1.5">
              {a.tips.map((t) => (
                <li key={t.sound + t.tip} className="flex gap-2">
                  <Icon name="bulb" className="mt-1 size-5" />
                  {t.tip}
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : null}

      {audioUrl ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-bold">নিজের গলা শুনুন</span>
          <audio src={audioUrl} controls className="h-9 max-w-full" />
        </div>
      ) : null}
    </div>
  );
}

/**
 * Record-and-score for one sentence. Renders nothing when AI listening is off
 * or there is no profile (scores need a learner for the rate limit).
 */
export function AiPronounce({
  target,
  onResult,
  label = "AI দিয়ে উচ্চারণ মাপুন",
  intro = true,
  quiet = false,
}: {
  target: string;
  onResult?: (a: SpeechAssessment) => void;
  label?: string;
  intro?: boolean;
  /** Second to another button on the page. */
  quiet?: boolean;
}) {
  const whisper = useWhisper();
  const { user, refresh } = useLearner();
  const rec = useRecorder();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ target: string; a: SpeechAssessment } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const urlRef = useRef<string | null>(null);

  useEffect(() => () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
  }, []);

  if (!whisper || !user || !rec.supported) return null;
  const shown = result?.target === target ? result.a : null;

  function begin() {
    setProblem(null);
    setResult(null);
    void rec.start({
      silenceMs: 1600,
      maxMs: 20_000,
      onDone: async (audio) => {
        if (!audio) return setProblem("কিছু শোনা যায়নি। মাইকে চাপ দিয়ে বাক্যটা জোরে বলুন।");
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        urlRef.current = URL.createObjectURL(audio);
        setAudioUrl(urlRef.current);
        setBusy(true);
        try {
          const a = await assessSpeech(user!.id, audio, target);
          setResult({ target, a });
          onResult?.(a);
          if (a.scores.overall >= 80) void logPractice(user!.id, "speech").then(refresh, () => {});
        } catch (e) {
          setProblem((e as Error).message);
        } finally {
          setBusy(false);
        }
      },
    });
  }

  const recording = rec.state !== "idle";
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {recording ? (
          <button type="button" onClick={rec.stop} className="btn-bad">
            <MicLevel level={rec.level} />
            {rec.state === "starting" ? "মাইক চালু হচ্ছে…" : "শুনছি… বলা শেষ?"}
          </button>
        ) : (
          <button type="button" onClick={begin} disabled={busy} className={shown || quiet ? "btn-ghost" : "btn-primary"}>
            <Icon name={shown ? "repeat" : "mic"} />
            {busy ? "শুনে দেখছে…" : shown ? "আবার বলুন" : label}
          </button>
        )}
        {recording ? (
          <button type="button" onClick={rec.cancel} className="btn-ghost">
            বাতিল
          </button>
        ) : null}
      </div>
      {intro && !shown && !recording && !busy ? <p className="text-sm text-muted">প্রতিটা শব্দ, গতি আর স্পষ্টতার আলাদা স্কোর, সাথে কীভাবে ঠিক করবেন।</p> : null}
      {rec.error || problem ? <p className="text-sm text-bad">{rec.error ?? problem}</p> : null}
      {shown ? <AssessmentView a={shown} audioUrl={audioUrl} /> : null}
    </div>
  );
}
