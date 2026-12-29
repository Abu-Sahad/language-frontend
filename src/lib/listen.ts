"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getRecognition, type Recognition } from "@/components/SpeechCheck";
import { logSpeechEvent, speechStatus, transcribeSpeech, type SpeechSrc } from "./api";

/** First and last moment the browser's recognizer heard words (ms). */
export type SpeechSpan = { first: number; last: number };
export const newSpan = (): SpeechSpan => ({ first: 0, last: 0 });
export function markSpan(s: SpeechSpan) {
  const t = performance.now();
  if (!s.first) s.first = t;
  s.last = t;
}
/**
 * Logs an answer the browser's recognizer heard, for the speaking report.
 * The first result comes a little after the first word, hence the extra time.
 */
export function logBrowserSpeech(userId: string | null | undefined, src: SpeechSrc, text: string, span: SpeechSpan | number) {
  if (!userId || !text.trim()) return;
  const seconds = typeof span === "number" ? span : span.first ? (span.last - span.first) / 1000 + 0.8 : 0;
  void logSpeechEvent({ userId, src, text: text.trim().slice(0, 600), seconds: Math.round(seconds * 100) / 100 }).catch(() => {});
}
import { useRecorder } from "./recorder";

// One "press the mic and speak" for every page. Uses the browser's speech
// recognition when there is one, and otherwise records the voice and lets
// the AI (Whisper) write it down: so the mic also works in Firefox, Safari
// on older phones and the Facebook / Messenger in-app browser. `preferAi`
// sends even Chrome's audio to Whisper, which hears a Bangladeshi accent
// more reliably.

const noop = () => () => {};

export function useListen({ userId, preferAi = false, src = "other" }: { userId?: string | null; preferAi?: boolean; src?: SpeechSrc }) {
  const hasBrowser = useSyncExternalStore(noop, () => getRecognition() !== null, () => false);
  const rec = useRecorder();
  const { start: record, stop: endRecording, cancel: dropRecording } = rec;
  const [whisper, setWhisper] = useState(false);
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<Recognition | null>(null);

  useEffect(() => {
    let alive = true;
    void speechStatus().then((s) => alive && setWhisper(s.whisper));
    return () => {
      alive = false;
      recRef.current?.stop();
    };
  }, []);

  const canAi = whisper && rec.supported && Boolean(userId);
  const mode: "ai" | "browser" | null = canAi && (preferAi || !hasBrowser) ? "ai" : hasBrowser ? "browser" : canAi ? "ai" : null;

  const start = useCallback(
    (opts: { lang?: "en" | "bn"; hint?: string; onText: (text: string) => void; onMiss?: () => void }) => {
      setError(null);
      if (mode === "ai" && userId) {
        void record({
          onDone: async (audio) => {
            if (!audio) {
              opts.onMiss?.();
              return setError("কিছু শোনা যায়নি। আবার চাপুন, একটু জোরে বলুন।");
            }
            setBusy(true);
            try {
              const t = await transcribeSpeech(userId, audio, { lang: opts.lang ?? "en", hint: opts.hint, src });
              if (t.text) opts.onText(t.text);
              else {
                opts.onMiss?.();
                setError("কিছু বোঝা গেল না। আবার বলুন।");
              }
            } catch (e) {
              opts.onMiss?.();
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          },
        });
        return;
      }
      const Ctor = getRecognition();
      if (!Ctor) return;
      recRef.current?.stop();
      const r = new Ctor();
      r.lang = opts.lang === "bn" ? "bn-BD" : "en-US";
      r.interimResults = false;
      r.maxAlternatives = 1;
      const startedAt = performance.now();
      r.onresult = (e) => {
        const text = e.results[0][0].transcript;
        // From pressing the mic to the result, less the usual delay before speaking.
        if (opts.lang !== "bn") logBrowserSpeech(userId, src, text, Math.max(0, (performance.now() - startedAt) / 1000 - 1));
        opts.onText(text);
      };
      r.onerror = (e) => {
        setListening(false);
        if (e.error === "not-allowed") setError("মাইক্রোফোনের অনুমতি দিন (ওপরে ঠিকানার পাশে মাইকের ছবিতে চাপ দিন)।");
        else if (e.error === "no-speech") setError("কিছু শোনা যায়নি। আবার চাপুন, একটু জোরে বলুন।");
      };
      r.onend = () => setListening(false);
      recRef.current = r;
      setListening(true);
      r.start();
    },
    [mode, userId, record, src]
  );

  const stop = useCallback(() => {
    if (mode === "ai") endRecording();
    else recRef.current?.stop();
  }, [mode, endRecording]);

  /** Stops listening and forgets what was said. */
  const cancel = useCallback(() => {
    dropRecording();
    const r = recRef.current;
    recRef.current = null;
    if (r) {
      r.onresult = null;
      r.stop();
    }
  }, [dropRecording]);

  return {
    /** "ai" (Whisper), "browser", or null when the mic cannot be used here. */
    mode,
    listening: listening || rec.state !== "idle",
    /** The AI is writing down what was said. */
    busy,
    level: rec.level,
    error: error ?? rec.error,
    start,
    stop,
    cancel,
  };
}
