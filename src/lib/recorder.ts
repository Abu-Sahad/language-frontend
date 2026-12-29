"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

// Records the microphone for the AI (Whisper) to listen to. Works in every
// modern browser, including Firefox and phone in-app browsers that have no
// speech recognition. A small voice-activity detector stops the recording
// on its own after the learner stops talking, so it feels like the browser's
// recognizer: press once, speak, and it sends itself.

export type RecorderState = "idle" | "starting" | "recording";
export type RecordOptions = {
  /** Called with the audio, or with null when nothing was said. */
  onDone: (audio: Blob | null) => void;
  /** Silence after speech that ends the recording. */
  silenceMs?: number;
  /** Hard stop. */
  maxMs?: number;
  /** Give up when no speech starts in this time. */
  waitMs?: number;
};

const noop = () => () => {};
const MIME = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/webm", "audio/mp4", "audio/aac"];

export function canRecord() {
  return typeof window !== "undefined" && typeof MediaRecorder !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);
}

/** Bangla message for a getUserMedia / MediaRecorder failure. */
export function micProblem(e: unknown) {
  const name = (e as { name?: string })?.name;
  if (name === "NotAllowedError" || name === "SecurityError")
    return "মাইক্রোফোনের অনুমতি দিন (ওপরে ঠিকানার পাশের তালা বা মাইকের ছবিতে চাপ দিয়ে Allow করুন)।";
  if (name === "NotFoundError") return "কোনো মাইক্রোফোন পাওয়া যায়নি। হেডফোন/মাইক লাগিয়ে আবার চেষ্টা করুন।";
  if (name === "NotReadableError") return "মাইক অন্য কোনো অ্যাপ ব্যবহার করছে। সেটা বন্ধ করে আবার চেষ্টা করুন।";
  return "মাইক চালু করা গেল না। আবার চেষ্টা করুন।";
}

export function useRecorder() {
  const supported = useSyncExternalStore(noop, canRecord, () => false);
  const [state, setState] = useState<RecorderState>("idle");
  const [level, setLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const live = useRef<{
    stream: MediaStream;
    recorder: MediaRecorder;
    ctx: AudioContext;
    frame: number;
    timer: ReturnType<typeof setTimeout>;
    cancelled: boolean;
  } | null>(null);

  // Bumped by cancel(), so a recording still waiting for the mic gives up.
  const epoch = useRef(0);

  const release = useCallback(() => {
    const l = live.current;
    if (!l) return;
    live.current = null;
    cancelAnimationFrame(l.frame);
    clearTimeout(l.timer);
    l.stream.getTracks().forEach((t) => t.stop());
    void l.ctx.close().catch(() => {});
  }, []);

  /** Ends the recording and sends what was said. */
  const stop = useCallback(() => {
    const r = live.current?.recorder;
    if (r && r.state !== "inactive") r.stop();
  }, []);

  /** Ends the recording and throws it away; a new one can start at once. */
  const cancel = useCallback(() => {
    epoch.current++;
    const l = live.current;
    if (!l) {
      setState("idle");
      return;
    }
    l.cancelled = true;
    release();
    if (l.recorder.state !== "inactive") l.recorder.stop();
    setState("idle");
    setLevel(0);
  }, [release]);

  const start = useCallback(
    async ({ onDone, silenceMs = 1400, maxMs = 30_000, waitMs = 9_000 }: RecordOptions): Promise<boolean> => {
      if (live.current || !canRecord()) return false;
      setError(null);
      setState("starting");
      const mine = ++epoch.current;
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      } catch (e) {
        setError(micProblem(e));
        setState("idle");
        return false;
      }
      if (mine !== epoch.current || live.current) {
        stream.getTracks().forEach((t) => t.stop());
        return false;
      }
      const mimeType = MIME.find((m) => MediaRecorder.isTypeSupported?.(m));
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType, audioBitsPerSecond: 32_000 } : undefined);
      const chunks: Blob[] = [];
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const buf = new Float32Array(analyser.fftSize);

      const began = performance.now();
      let floor = 0.008; // background noise, learnt in the first moments
      let spoke = 0; // ms of speech heard so far
      let lastVoice = 0;
      let lastTick = began;
      let lastShown = 0;

      const tick = (now: number) => {
        const l = live.current;
        if (!l || l !== session) return;
        analyser.getFloatTimeDomainData(buf);
        let sum = 0;
        for (const v of buf) sum += v * v;
        const rms = Math.sqrt(sum / buf.length);
        const dt = now - lastTick;
        lastTick = now;
        if (now - began < 350) floor = Math.max(floor, rms * 0.9);
        else if (rms < floor * 1.5) floor = floor * 0.98 + rms * 0.02;
        const voice = rms > Math.max(0.015, floor * 2.6);
        if (voice) {
          spoke += dt;
          lastVoice = now;
        }
        if (now - lastShown > 70) {
          lastShown = now;
          setLevel(Math.min(1, rms * 9));
        }
        const elapsed = now - began;
        if (spoke > 250 && now - lastVoice > silenceMs) return stop();
        if (spoke < 250 && elapsed > waitMs) {
          l.cancelled = true;
          return stop();
        }
        l.frame = requestAnimationFrame(tick);
      };

      recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      recorder.onstop = () => {
        const cancelled = session.cancelled;
        if (live.current === session) {
          release();
          setState("idle");
          setLevel(0);
        }
        const type = (recorder.mimeType || mimeType || "audio/webm").split(";")[0];
        onDone(cancelled || spoke < 250 || !chunks.length ? null : new Blob(chunks, { type }));
      };

      const session = {
        stream,
        recorder,
        ctx,
        frame: requestAnimationFrame(tick),
        timer: setTimeout(stop, maxMs),
        cancelled: false,
      };
      live.current = session;
      recorder.start(250);
      setState("recording");
      return true;
    },
    [release, stop]
  );

  // Leaving the page mid-recording frees the microphone.
  useEffect(
    () => () => {
      const l = live.current;
      if (!l) return;
      l.cancelled = true;
      if (l.recorder.state !== "inactive") l.recorder.stop();
      release();
    },
    [release]
  );

  return { supported, state, level, error, setError, start, stop, cancel };
}
