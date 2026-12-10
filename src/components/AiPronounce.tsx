"use client";

import { useEffect, useRef, useState } from "react";
import { assessSpeech, logPractice, speechStatus, type SpeechAssessment, type WordMark } from "@/lib/api";
import { useRecorder } from "@/lib/recorder";
import { useLearner } from "./LearnerProvider";
import { speak } from "./SpeakButton";

// "🎯 AI pronunciation check": the learner reads a sentence aloud, Whisper
// listens, and the page shows a score for each skill, which words came
// through, where the long pauses were, and Bangla tips for the hard sounds.

const bn = (n: number) => n.toLocaleString("bn-BD");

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

const WORD_STYLE: Record<WordMark["status"], string> = {
  ok: "bg-good-soft text-good",
  close: "bg-warn-soft text-warn",
  missed: "bg-bad-soft text-bad",
  skipped: "bg-paper text-muted line-through decoration-2",
};
const WORD_HELP: Record<WordMark["status"], string> = {
  ok: "ঠিক শোনা গেছে",
  close: "কাছাকাছি শোনা গেছে",
  missed: "অন্য শব্দ শোনা গেছে",
  skipped: "শোনা যায়নি",
};
const VERDICT: Record<SpeechAssessment["verdict"], { text: string; tone: string }> = {
  great: { text: "চমৎকার! একদম পরিষ্কার শোনা গেছে।", tone: "text-good" },
  good: { text: "ভালো হয়েছে। রঙিন শব্দগুলো আরেকবার ঠিক করে নিন।", tone: "text-brand" },
  retry: { text: "আরেকবার চেষ্টা করুন: আগে শুনুন, তারপর ধীরে ধীরে পুরোটা বলুন।", tone: "text-warn" },
  silent: { text: "কিছু শোনা যায়নি। মাইকের কাছে মুখ এনে একটু জোরে বলুন।", tone: "text-bad" },
};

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
  const tone = value >= 85 ? "bg-good" : value >= 65 ? "bg-brand" : "bg-warn";
  return (
    <div title={hint}>
      <div className="flex justify-between text-xs">
        <span className="font-medium">{label}</span>
        <span className="text-muted">{bn(value)}</span>
      </div>
      <div className="mt-1 h-2 rounded-full bg-line">
        <div className={`h-2 rounded-full ${tone}`} style={{ width: `${Math.max(3, value)}%` }} />
      </div>
    </div>
  );
}

export function AssessmentView({ a, audioUrl }: { a: SpeechAssessment; audioUrl?: string | null }) {
  const v = VERDICT[a.verdict];
  return (
    <div className="animate-rise space-y-3">
      <div className="flex items-center gap-4">
        <div
          className="grid h-20 w-20 shrink-0 place-items-center rounded-full"
          // Theme colours (good / brand / warn / line); the theme is inline, so no CSS variables.
          style={{ background: `conic-gradient(${a.scores.overall >= 85 ? "#17804a" : a.scores.overall >= 65 ? "#2456d6" : "#b26a00"} ${a.scores.overall * 3.6}deg, #e3e7ee 0deg)` }}
          role="img"
          aria-label={`মোট স্কোর ${a.scores.overall}`}
        >
          <span className="grid h-16 w-16 place-items-center rounded-full bg-white text-2xl font-black">{bn(a.scores.overall)}</span>
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <p className={`bn font-semibold ${v.tone}`}>{v.text}</p>
          {a.heard ? <p className="text-sm text-muted">AI যা শুনেছে: “{a.heard}”</p> : null}
        </div>
      </div>

      {a.heard ? (
        <>
          <p className="flex flex-wrap gap-1.5 text-lg" aria-label="প্রতিটা শব্দ">
            {a.words.map((w, i) => (
              <button
                key={`${w.word}-${i}`}
                type="button"
                onClick={() => speak(w.word, 0.7)}
                title={`${WORD_HELP[w.status]}${w.heard && w.status !== "ok" ? `: “${w.heard}”` : ""} · শুনতে চাপুন`}
                className={`rounded px-1.5 font-medium ${WORD_STYLE[w.status]}`}
              >
                {w.word}
              </button>
            ))}
          </p>
          <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
            <span>
              <span className="mr-1 inline-block h-2 w-2 rounded-full bg-good" />
              ঠিক
            </span>
            <span>
              <span className="mr-1 inline-block h-2 w-2 rounded-full bg-warn" />
              কাছাকাছি
            </span>
            <span>
              <span className="mr-1 inline-block h-2 w-2 rounded-full bg-bad" />
              অন্য শব্দ শোনা গেছে
            </span>
            <span>
              <span className="mr-1 inline-block h-2 w-2 rounded-full bg-muted" />
              বাদ পড়েছে
            </span>
            <span>· শব্দে চাপ দিলে শুনবেন</span>
          </p>

          <div className="grid gap-3 sm:grid-cols-3">
            <Bar label="🎯 শব্দ ঠিক" value={a.scores.accuracy} hint="কতগুলো শব্দ ঠিকঠাক শোনা গেছে" />
            <Bar label="🌊 সাবলীলতা" value={a.scores.fluency} hint="গতি আর লম্বা থামা" />
            <Bar label="🔊 স্পষ্টতা" value={a.scores.clarity} hint="AI কতটা নিশ্চিত হয়ে শুনতে পেরেছে" />
          </div>

          <p className="text-xs text-muted">
            গতি: {bn(a.wpm)} শব্দ/মিনিট {a.wpm ? (a.wpm < 80 ? "(একটু ধীর)" : a.wpm > 180 ? "(একটু দ্রুত)" : "(ভালো)") : ""} · সময়: {bn(a.seconds)} সেকেন্ড
            {a.pauses.length ? ` · লম্বা থামা: ${a.pauses.map((p) => `“${p.after}”-এর পর ${bn(p.seconds)}s`).join(", ")}` : ""}
          </p>

          {a.tips.length ? (
            <ul className="space-y-1.5">
              {a.tips.map((t) => (
                <li key={t.sound + t.tip} className="bn rounded-xl bg-violet-soft px-3 py-2 text-sm">
                  💡 {t.tip}
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : null}

      {audioUrl ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">নিজের গলা শুনুন:</span>
          <audio src={audioUrl} controls className="h-8 max-w-full" />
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
  label = "🎯 AI দিয়ে উচ্চারণ যাচাই",
  intro = true,
}: {
  target: string;
  onResult?: (a: SpeechAssessment) => void;
  label?: string;
  intro?: boolean;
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
      {intro && !shown && !recording && !busy ? (
        <p className="bn text-sm text-muted">AI আপনার গলা শুনে প্রতিটা শব্দ, গতি আর স্পষ্টতার স্কোর দেবে, সাথে বাংলায় টিপস।</p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        {recording ? (
          <button type="button" onClick={rec.stop} className="btn-primary bg-bad hover:bg-bad">
            <MicLevel level={rec.level} />
            {rec.state === "starting" ? "মাইক চালু হচ্ছে…" : "শুনছি… বলা শেষ হলে চাপুন"}
          </button>
        ) : (
          <button type="button" onClick={begin} disabled={busy} className={shown ? "btn-ghost" : "btn-primary"}>
            {busy ? "AI শুনে দেখছে…" : shown ? "🔁 আবার বলুন" : label}
          </button>
        )}
        {recording ? (
          <button type="button" onClick={rec.cancel} className="btn-ghost">
            বাতিল
          </button>
        ) : null}
      </div>
      {rec.error || problem ? <p className="bn text-sm text-bad">{rec.error ?? problem}</p> : null}
      {shown ? <AssessmentView a={shown} audioUrl={audioUrl} /> : null}
    </div>
  );
}
