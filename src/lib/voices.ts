"use client";

import { useSyncExternalStore } from "react";

// The browser's English voices, picked by gender for the speaking partners.
// Edge's "Online (Natural)" voices and Chrome's Google voices sound the most human.

let cached: SpeechSynthesisVoice[] = [];

function load() {
  const all = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en"));
  if (all.length !== cached.length || all.some((v, i) => v.voiceURI !== cached[i]?.voiceURI)) cached = all;
  return cached;
}

function subscribe(cb: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return () => {};
  const on = () => {
    load();
    cb();
  };
  window.speechSynthesis.addEventListener("voiceschanged", on);
  return () => window.speechSynthesis.removeEventListener("voiceschanged", on);
}

const none: SpeechSynthesisVoice[] = [];

/** English voices this browser offers (empty on the server and until they load). */
export function useVoices() {
  return useSyncExternalStore(
    subscribe,
    () => ("speechSynthesis" in window ? load() : none),
    () => none
  );
}

const FEMALE =
  /female|woman|aria|jenny|ava|emma|michelle|sonia|libby|natasha|clara|neerja|samantha|victoria|karen|moira|tessa|fiona|zira|susan|hazel|heera|serena|allison|joanna|salli|kimberly|ivy|kendra|ana\b|google us english/i;
const MALE = /\bmale|guy|andrew|brian|christopher|eric|roger|steffan|ryan|thomas|william|prabhat|david|mark|george|daniel|alex|fred|james|ravi/i;

export function voiceGender(v: SpeechSynthesisVoice): "female" | "male" | null {
  if (FEMALE.test(v.name)) return "female";
  if (MALE.test(v.name)) return "male";
  return null;
}

/** Natural-sounding voices first, then common accents. */
function score(v: SpeechSynthesisVoice) {
  let s = 0;
  if (/natural|online|neural/i.test(v.name)) s += 4;
  if (/google/i.test(v.name)) s += 2;
  if (/en[-_](US|GB)/i.test(v.lang)) s += 1;
  return s;
}

/** The chosen voice if it still exists, else the best one of the partner's gender. */
export function pickVoice(voices: SpeechSynthesisVoice[], gender: "female" | "male", chosen?: string) {
  const exact = chosen && voices.find((v) => v.voiceURI === chosen);
  if (exact) return exact;
  const sorted = [...voices].sort((a, b) => score(b) - score(a));
  return sorted.find((v) => voiceGender(v) === gender) ?? sorted.find((v) => voiceGender(v) === null) ?? sorted[0] ?? null;
}

/**
 * Speaks one line and calls `onEnd` once when it is over. Some browsers drop
 * the end event, so a timer based on the length of the text is a safety net.
 */
export function speakLine(text: string, voice: SpeechSynthesisVoice | null, rate: number, onEnd: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onEnd();
    return () => {};
  }
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    clearTimeout(safety);
    onEnd();
  };
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = voice?.lang ?? "en-US";
  if (voice) u.voice = voice;
  u.rate = rate;
  u.onend = finish;
  u.onerror = finish;
  const words = text.split(/\s+/).length;
  const safety = setTimeout(finish, ((words / (2.6 * rate)) + 4) * 1000);
  synth.speak(u);
  return () => {
    finished = true;
    clearTimeout(safety);
    synth.cancel();
  };
}

// ---------- Bangla voices (for the AI teacher's explanations) ----------

let cachedBn: SpeechSynthesisVoice[] = [];

function loadBn() {
  const all = window.speechSynthesis.getVoices().filter((v) => /^bn/i.test(v.lang));
  if (all.length !== cachedBn.length || all.some((v, i) => v.voiceURI !== cachedBn[i]?.voiceURI)) cachedBn = all;
  return cachedBn;
}

/** Bangla voices this browser offers, best first (Edge's "Natural" ones are online and sound human). */
export function useBanglaVoices() {
  return useSyncExternalStore(
    subscribe,
    () => ("speechSynthesis" in window ? loadBn() : none),
    () => none
  );
}

export function pickBanglaVoice(voices: SpeechSynthesisVoice[], gender: "female" | "male", chosen?: string) {
  const exact = chosen && voices.find((v) => v.voiceURI === chosen);
  if (exact) return exact;
  const female = /nabanita|tanishaa|female|woman/i;
  const sorted = [...voices].sort((a, b) => score(b) - score(a) + (/bd/i.test(b.lang) ? 0.5 : 0) - (/bd/i.test(a.lang) ? 0.5 : 0));
  return sorted.find((v) => (gender === "female") === female.test(v.name)) ?? sorted[0] ?? null;
}

export type SpeechPart = { lang: "bn" | "en"; text: string };

/**
 * Speaks a mix of Bangla and English parts in order, each with its own voice.
 * Without a Bangla voice the Bangla parts are skipped (they stay on screen).
 * `onPart` tells which part is being said; returns a function that stops it all.
 */
export function speakParts(
  parts: SpeechPart[],
  voices: { en: SpeechSynthesisVoice | null; bn: SpeechSynthesisVoice | null },
  rate: number,
  onEnd: () => void,
  onPart?: (index: number) => void
) {
  let stopped = false;
  let stopCurrent: (() => void) | null = null;
  const next = (i: number) => {
    if (stopped) return;
    if (i >= parts.length) {
      onPart?.(-1);
      onEnd();
      return;
    }
    const p = parts[i];
    if (p.lang === "bn" && !voices.bn) return next(i + 1);
    onPart?.(i);
    stopCurrent = speakLine(p.text, p.lang === "bn" ? voices.bn : voices.en, p.lang === "bn" ? Math.min(1.1, rate + 0.1) : rate, () => next(i + 1));
  };
  next(0);
  return () => {
    stopped = true;
    stopCurrent?.();
  };
}
