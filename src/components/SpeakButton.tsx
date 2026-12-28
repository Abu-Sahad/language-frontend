"use client";

import { useSyncExternalStore } from "react";

function pickVoice() {
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang === "en-US" && /Google|Natural|Microsoft/i.test(v.name)) ??
    voices.find((v) => v.lang.startsWith("en-")) ??
    null
  );
}

/** "Hello / Hi" is read as two words, not "Hello slash Hi". */
const sayable = (text: string) => text.replaceAll(" / ", ", ");

/** Speaks English text; `onEnd` runs when it finishes (or at once if speech is unavailable). */
export function speak(text: string, rate = 0.85, onEnd?: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(sayable(text));
  u.lang = "en-US";
  u.rate = rate;
  const voice = pickVoice();
  if (voice) u.voice = voice;
  if (onEnd) {
    u.onend = onEnd;
    u.onerror = onEnd;
  }
  window.speechSynthesis.speak(u);
}

export function stopSpeaking() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}

export type SpokenLine = { text: string; pitch?: number; rate?: number };

/**
 * Speaks lines one after another (a dialogue or a story). `onLine` reports
 * which line is playing; `onEnd` fires after the last one, not on cancel.
 */
export function speakSequence(lines: SpokenLine[], onLine?: (i: number) => void, onEnd?: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const voice = pickVoice();
  lines.forEach((line, i) => {
    const u = new SpeechSynthesisUtterance(sayable(line.text));
    u.lang = "en-US";
    u.rate = line.rate ?? 0.85;
    u.pitch = line.pitch ?? 1;
    if (voice) u.voice = voice;
    u.onstart = () => onLine?.(i);
    if (i === lines.length - 1) u.onend = () => onEnd?.();
    window.speechSynthesis.speak(u);
  });
}

const noop = () => () => {};

/** Plays the English text aloud with the browser's built-in voice. */
export function SpeakButton({
  text,
  slow = false,
  label,
  className = "",
}: {
  text: string;
  slow?: boolean;
  label?: string;
  className?: string;
}) {
  const supported = useSyncExternalStore(
    noop,
    () => "speechSynthesis" in window,
    () => true
  );
  if (!supported) return null;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        speak(text, slow ? 0.6 : 0.85);
      }}
      title={slow ? "ধীরে শুনুন" : "উচ্চারণ শুনুন"}
      aria-label={`${slow ? "Slowly play" : "Play"}: ${text}`}
      className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-brand hover:bg-brand-soft ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M11 5 6 9H3v6h3l5 4V5z" />
        {slow ? null : <path d="M15.5 8.5a5 5 0 0 1 0 7" />}
        <path d="M18.5 5.5a9 9 0 0 1 0 13" opacity={slow ? 0.35 : 1} />
      </svg>
      {label ? <span className="text-sm font-medium">{label}</span> : null}
    </button>
  );
}
