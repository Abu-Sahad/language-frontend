"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { clearPartnerMemory, forgetPartnerFact, getPartners, partnerEnd, partnerTalk, saveWords, scenarioReport, transcribeSpeech, type TalkAbout } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { talkLevel } from "@/lib/levelProgress";
import type { Partner, PartnerFact, PartnerInfo, PartnerLine, PartnerTheme, Scenario, ScenarioReport, User } from "@/lib/types";
import { useRecorder } from "@/lib/recorder";
import { useStoredState } from "@/lib/useStoredState";
import { pickVoice, speakLine, useVoices, voiceGender } from "@/lib/voices";
import { useLearner } from "./LearnerProvider";
import { MicLevel, useWhisper } from "./AiPronounce";
import { getRecognition, type Recognition } from "./SpeechCheck";
import { logBrowserSpeech, markSpan, newSpan } from "@/lib/listen";
import { HarvestCard } from "./HarvestCard";
import { SpeakButton } from "./SpeakButton";

// A voice call with an AI friend. The partner speaks, then the mic opens by
// itself; when the learner stops talking for a moment their words are sent,
// and the partner answers. Corrections are shown quietly on screen, never
// spoken, so the talk keeps flowing like a real call.

type Phase = "idle" | "connecting" | "speaking" | "listening" | "thinking" | "ended";

type Call = {
  partner: string;
  /** What it is about: a full lesson or a chapter (missing in calls saved by older versions). */
  day: number | null;
  chapter?: number | null;
  startedAt: number;
  endedAt: number | null;
  lines: PartnerLine[];
  remembered: string[];
  xp: number;
  done: boolean;
  /** A real-life role-play (job interview, meeting…) instead of a chat. */
  scenario?: string | null;
  report?: ScenarioReport | null;
};

type Settings = {
  partner: string;
  rate: number;
  level: number; // -1 = from the level roadmap
  accent: string;
  pause: number; // ms of silence that ends the learner's turn
  captions: boolean;
  handsFree: boolean;
  voices: Record<string, string>;
  /** "day": what the learner is studying today. */
  topic: "day" | "free" | "scenario";
  scenario?: string;
  /** Who listens: the browser recognizer, the AI (Whisper), or AI only where the browser cannot. */
  ear?: "auto" | "ai" | "browser";
};

const DEFAULTS: Settings = {
  partner: "maya",
  rate: 0.9,
  level: -1,
  accent: "en-IN",
  pause: 1800,
  captions: true,
  handsFree: true,
  voices: {},
  topic: "day",
};
const isSettings = (v: unknown): v is Settings =>
  typeof v === "object" && v !== null && typeof (v as Settings).partner === "string" && typeof (v as Settings).rate === "number" &&
  typeof (v as Settings).voices === "object";
const isCall = (v: unknown): v is Call | null =>
  v === null || (typeof v === "object" && Array.isArray((v as Call).lines) && typeof (v as Call).partner === "string");
const isFacts = (v: unknown): v is PartnerFact[] => Array.isArray(v) && v.every((f) => typeof f?.fact === "string");
const NO_FACTS: PartnerFact[] = [];

const LEVEL_NAMES = ["Starter (একদম শুরু)", "A1", "A2", "B1−", "B1", "B2", "C1"];
const PAUSES = [
  [1300, "দ্রুত"],
  [1800, "স্বাভাবিক"],
  [2800, "ধীরে (ভেবে ভেবে বলি)"],
] as const;
const countWords = (s: string) => (s.match(/[A-Za-z']+/g) ?? []).length;
const noop = () => () => {};

/** Whole-word (plus -s/-ed/-ing) match of a lesson word in what the learner said. */
function usedWord(word: string, said: string) {
  const w = word.toLowerCase().replace(/[^a-z' ]/g, "").trim();
  if (!w) return false;
  return new RegExp(`\\b${w.replace(/\s+/g, "\\s+")}(s|es|ed|d|ing)?\\b`, "i").test(said);
}

const FREE: TalkAbout = { day: null, chapter: null };
/** Today's topic: today's full lesson, else the learner's chapter; a visitor starts with Lesson 1. */
function todaysTopic(user: User | null): TalkAbout {
  if (!user) return { day: 1, chapter: null };
  const { today, chapter } = user.path;
  const day = today.find((u) => u.lesson)?.lesson ?? null;
  return { day, chapter: day ? null : (chapter ?? today[0]?.chapter ?? null) };
}
const topicName = (t: Pick<PartnerTheme, "day" | "chapter">) => (t.day ? `পাঠ ${bn(t.day)}` : t.chapter ? `অধ্যায় ${bn(t.chapter)}` : null);

function formatTime(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function SpeakingPartner() {
  const { user, refresh } = useLearner();
  const params = useSearchParams();
  const askedDay = Number(params.get("day")) || null;
  const askedChapter = Number(params.get("chapter")) || null;
  // ?scenario=interview opens that role-play, until another topic is picked.
  const [ignoreUrl, setIgnoreUrl] = useState(false);
  const urlScenario = ignoreUrl ? null : params.get("scenario");

  const [settings, setSettings] = useStoredState<Settings>("partner.settings", DEFAULTS, isSettings);
  const [call, setCall, clearCall] = useStoredState<Call | null>("partner.call", null, isCall);
  const [guestFacts, setGuestFacts] = useStoredState<PartnerFact[]>("partner.memory", NO_FACTS, isFacts);
  const [info, setInfo] = useState<PartnerInfo | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [phase, setPhaseState] = useState<Phase>("idle");
  const [heard, setHeard] = useState("");
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showHints, setShowHints] = useState(false);
  const [typed, setTyped] = useState("");
  const [micBlocked, setMicBlocked] = useState(false);
  const [now, setNow] = useState(0);
  const [infoVersion, setInfoVersion] = useState(0);

  const voices = useVoices();
  const hasRecognition = useSyncExternalStore(noop, () => getRecognition() !== null, () => true);
  const whisper = useWhisper();
  const recorder = useRecorder();
  const [transcribing, setTranscribing] = useState(false);
  const aiTurn = useRef(0);
  const canAiEar = !!whisper && recorder.supported && !!user;
  const aiEar = canAiEar && (settings.ear === "ai" || (settings.ear !== "browser" && !hasRecognition));

  // Live values for the speech callbacks (they outlive a render).
  const phaseRef = useRef<Phase>("idle");
  const callRef = useRef<Call | null>(null);
  const recRef = useRef<Recognition | null>(null);
  const spanRef = useRef(newSpan());
  const heardRef = useRef("");
  const silenceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopVoiceRef = useRef<(() => void) | null>(null);
  const mutedRef = useRef(false);
  const [muted, setMuted] = useState(false);

  const topic = urlScenario ? "scenario" : settings.topic;
  const { day, chapter } = topic !== "day" ? FREE : askedDay ? { day: askedDay, chapter: null } : askedChapter ? { day: null, chapter: askedChapter } : todaysTopic(user);
  const scenario: Scenario | null =
    topic === "scenario" && info ? (info.scenarios.find((x) => x.id === (urlScenario ?? settings.scenario)) ?? info.scenarios[0] ?? null) : null;
  const callScenario = call?.scenario ? (info?.scenarios.find((x) => x.id === call.scenario) ?? null) : null;
  const pickTopic = (t: Settings["topic"], id?: string) => {
    setIgnoreUrl(true);
    setSettings((x) => ({ ...x, topic: t, ...(id ? { scenario: id } : {}) }));
  };
  const partner: Partner | null = info?.partners.find((p) => p.id === (call && phase !== "idle" ? call.partner : settings.partner)) ?? info?.partners[0] ?? null;
  const autoLevel = talkLevel(user);
  const level = settings.level >= 0 ? settings.level : autoLevel;
  const memory = info?.memory ?? guestFacts;
  const partnerVoice = partner ? pickVoice(voices, partner.voice, settings.voices[partner.id]) : null;

  useEffect(() => {
    let alive = true;
    getPartners(user?.id, { day, chapter })
      .then((r) => {
        if (!alive) return;
        setInfo(r);
        setLoadError(null);
      })
      .catch((e: Error) => {
        if (alive) setLoadError(e.message);
      });
    return () => {
      alive = false;
    };
  }, [user?.id, day, chapter, infoVersion]);

  // Call timer.
  const live = phase !== "idle" && phase !== "ended";
  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [live]);

  // Hang up cleanly when leaving the page.
  useEffect(
    () => () => {
      recRef.current?.stop();
      stopVoiceRef.current?.();
      if (silenceRef.current) clearTimeout(silenceRef.current);
    },
    []
  );

  const updateCall = useCallback(
    (fn: (c: Call) => Call) => {
      setCall((prev) => {
        const base = prev ?? callRef.current;
        if (!base) return prev;
        const next = fn(base);
        callRef.current = next;
        return next;
      });
    },
    [setCall]
  );

  /** The phase right now (it can change while a request is out). */
  const phaseNow = () => phaseRef.current;

  function setPhase(p: Phase) {
    phaseRef.current = p;
    setPhaseState(p);
  }

  // ---------- Listening ----------

  function stopListening() {
    aiTurn.current++;
    recorder.cancel();
    if (silenceRef.current) clearTimeout(silenceRef.current);
    silenceRef.current = null;
    const rec = recRef.current;
    recRef.current = null;
    if (rec) {
      rec.onend = null;
      rec.onresult = null;
      rec.onerror = null;
      rec.stop();
    }
  }

  /** Sends what the browser heard, and logs it for the speaking report. */
  function sendHeard() {
    logBrowserSpeech(user?.id, "partner", heardRef.current, spanRef.current);
    void send(heardRef.current);
  }

  function listen() {
    stopListening();
    heardRef.current = "";
    setHeard("");
    setInterim("");
    setPhase("listening");
    if (mutedRef.current) return;
    if (aiEar) return void listenWithAi();
    const Ctor = getRecognition();
    if (!Ctor) return; // typing only
    const rec = new Ctor() as Recognition & { continuous: boolean };
    spanRef.current = newSpan();
    rec.lang = settings.accent;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    let finalText = "";
    rec.onresult = (e) => {
      markSpan(spanRef.current);
      let live = "";
      finalText = "";
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i] as ArrayLike<{ transcript: string }> & { isFinal?: boolean };
        if (r.isFinal) finalText += r[0].transcript + " ";
        else live += r[0].transcript;
      }
      heardRef.current = (finalText + live).replace(/\s+/g, " ").trim();
      setHeard(finalText.trim());
      setInterim(live);
      // Wait for a pause after the last word before sending.
      if (silenceRef.current) clearTimeout(silenceRef.current);
      if (heardRef.current) {
        silenceRef.current = setTimeout(() => {
          if (phaseRef.current === "listening" && heardRef.current) sendHeard();
        }, settings.pause);
      }
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        setMicBlocked(true);
        setError("মাইক্রোফোন ব্যবহারের অনুমতি নেই। ব্রাউজারের ঠিকানা-বারের 🔒 থেকে Microphone চালু করুন, অথবা নিচে লিখে কথা বলুন।");
        recRef.current = null;
      }
    };
    rec.onend = () => {
      // Silence or a network blip closed the mic: keep the line open while it's our turn.
      if (recRef.current !== rec) return;
      recRef.current = null;
      if (phaseRef.current === "listening" && !mutedRef.current) {
        if (heardRef.current) sendHeard();
        else setTimeout(() => phaseRef.current === "listening" && !recRef.current && listen(), 250);
      }
    };
    recRef.current = rec;
    try {
      rec.start();
    } catch {
      recRef.current = null;
    }
  }

  /** Records one turn and lets Whisper write it down, then sends it. */
  async function listenWithAi() {
    const turn = ++aiTurn.current;
    const lastBot = [...(callRef.current?.lines ?? [])].reverse().find((l) => l.role === "bot");
    const started = await recorder.start({
      silenceMs: Math.max(1100, settings.pause - 700),
      waitMs: 25_000,
      maxMs: 60_000,
      onDone: async (audio) => {
        if (turn !== aiTurn.current || phaseRef.current !== "listening") return;
        // Nothing said for a while: keep the line open, like the browser does.
        if (!audio) return void (mutedRef.current || listen());
        setTranscribing(true);
        try {
          const t = await transcribeSpeech(user!.id, audio, { src: "partner", hint: lastBot ? `Replying to: ${lastBot.text.slice(0, 150)}` : "" });
          if (turn !== aiTurn.current || phaseRef.current !== "listening") return;
          if (t.text) void send(t.text);
          else {
            setError("কিছু বোঝা গেল না। আরেকবার একটু জোরে বলুন।");
            listen();
          }
        } catch (e) {
          if (turn === aiTurn.current) setError(`${(e as Error).message} (নিচে লিখেও বলতে পারেন)`);
        } finally {
          setTranscribing(false);
        }
      },
    });
    if (!started && turn === aiTurn.current) setMicBlocked(true);
  }

  function toggleMute() {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    if (next) stopListening();
    else if (phaseRef.current === "listening") listen();
  }

  // ---------- Partner speaking ----------

  function say(line: PartnerLine, after?: () => void) {
    setPhase("speaking");
    stopVoiceRef.current?.();
    stopVoiceRef.current = speakLine(line.text, partnerVoice, settings.rate, () => {
      stopVoiceRef.current = null;
      if (phaseRef.current !== "speaking") return;
      if (after) after();
      else if (settings.handsFree) listen();
      else setPhase("listening");
    });
  }

  /** Cut the partner off and talk (like starting to speak on a real call). */
  function interrupt() {
    stopVoiceRef.current?.();
    stopVoiceRef.current = null;
    listen();
  }

  function replayLast() {
    const last = [...(callRef.current?.lines ?? [])].reverse().find((l) => l.role === "bot");
    if (!last) return;
    stopListening();
    say(last);
  }

  // ---------- Talking to the server ----------

  const history = (c: Call) => c.lines.slice(-14).map((l) => ({ role: l.role, text: l.text }));

  async function ask(c: Call, text: string | null) {
    const turn = c.lines.filter((l) => l.role === "user").length;
    const res = await partnerTalk({
      partner: c.partner,
      day: c.day,
      chapter: c.chapter ?? null,
      level,
      turn,
      history: history(c),
      ...(c.scenario ? { scenario: c.scenario } : {}),
      ...(text ? { text } : { start: true }),
      ...(user ? { userId: user.id } : { name: "", memory: guestFacts.map((f) => f.fact) }),
    });
    return res;
  }

  async function send(raw: string) {
    const text = raw.replace(/\s+/g, " ").trim();
    const c = callRef.current;
    if (!text || !c || phaseRef.current === "thinking") return;
    stopListening();
    stopVoiceRef.current?.();
    setHeard("");
    setInterim("");
    setTyped("");
    setShowHints(false);
    setError(null);
    setPhase("thinking");
    updateCall((x) => ({ ...x, lines: [...x.lines, { role: "user", text }] }));
    try {
      const res = await ask(c, text);
      if (phaseNow() !== "thinking") return; // hung up meanwhile
      updateCall((x) => {
        const lines = [...x.lines];
        const mine = lines.length - 1;
        if (lines[mine]?.role === "user") lines[mine] = { ...lines[mine], corrected: res.bot.corrected, feedback: res.bot.feedback };
        return { ...x, lines: [...lines, { ...res.bot, role: "bot" }], remembered: [...x.remembered, ...res.remembered], xp: x.xp + res.xp };
      });
      if (!user && res.remembered.length) {
        setGuestFacts((prev) => {
          const known = new Set(prev.map((f) => f.fact.toLowerCase()));
          const fresh = res.remembered.filter((fact) => !known.has(fact.toLowerCase()));
          return [...prev, ...fresh.map((fact) => ({ partner: c.partner, fact }))].slice(-40);
        });
      }
      if (res.xp) refresh();
      say({ ...res.bot, role: "bot" }, res.bot.wrapUp ? () => void hangUp() : undefined);
    } catch (e) {
      setError((e as Error).message);
      // Let them say it again.
      updateCall((x) => ({ ...x, lines: x.lines.slice(0, -1) }));
      if (phaseNow() === "thinking") setPhase("listening");
      heardRef.current = text;
      setHeard(text);
    }
  }

  async function startCall() {
    if (!partner) return;
    setError(null);
    const c: Call = { partner: partner.id, day, chapter, startedAt: Date.now(), endedAt: null, lines: [], remembered: [], xp: 0, done: false, scenario: scenario?.id ?? null };
    callRef.current = c;
    setCall(c);
    setNow(Date.now());
    setPhase("connecting");
    // Unlocks speech in browsers that need a click before talking.
    window.speechSynthesis?.cancel();
    try {
      const res = await ask(c, null);
      if (phaseRef.current !== "connecting") return;
      updateCall((x) => ({ ...x, lines: [{ ...res.bot, role: "bot" }] }));
      say({ ...res.bot, role: "bot" });
    } catch (e) {
      setError((e as Error).message);
      setPhase("idle");
      callRef.current = null;
      clearCall();
    }
  }

  /** Carry on a call that a page reload interrupted. */
  function resumeCall() {
    if (!call) return;
    callRef.current = call;
    setNow(Date.now());
    if (settings.partner !== call.partner) setSettings((s) => ({ ...s, partner: call.partner }));
    const last = call.lines.at(-1);
    if (last?.role === "bot") say(last);
    else listen();
  }

  async function hangUp() {
    stopListening();
    stopVoiceRef.current?.();
    stopVoiceRef.current = null;
    const c = callRef.current ?? call;
    setPhase("ended");
    setInfoVersion((v) => v + 1); // memory may have grown
    if (!c) return;
    const turns = c.lines.filter((l) => l.role === "user").length;
    updateCall((x) => ({ ...x, endedAt: Date.now() }));
    if (c.scenario) return; // the role-play report gives its own XP
    try {
      const r = await partnerEnd({ userId: user?.id, day: c.day, chapter: c.chapter ?? null, turns });
      updateCall((x) => ({ ...x, done: r.done, xp: x.xp + r.xp }));
      if (r.xp) refresh();
    } catch {
      // The summary still works offline.
    }
  }

  function newCall() {
    callRef.current = null;
    clearCall();
    setPhase("idle");
    setError(null);
  }

  async function forget(f: PartnerFact) {
    if (user && f.id != null) {
      await forgetPartnerFact(user.id, f.id).catch(() => {});
      setInfo((i) => (i ? { ...i, memory: i.memory?.filter((m) => m.id !== f.id) ?? null } : i));
    } else {
      setGuestFacts((prev) => prev.filter((m) => m.fact !== f.fact));
    }
  }

  async function forgetAll() {
    if (!confirm("পার্টনাররা আপনার সম্পর্কে যা মনে রেখেছে, সব মুছে ফেলবেন?")) return;
    if (user) {
      await clearPartnerMemory(user.id).catch(() => {});
      setInfo((i) => (i ? { ...i, memory: [] } : i));
    } else setGuestFacts([]);
  }

  // ---------- Screens ----------

  if (loadError && !info) {
    return (
      <div className="card p-6">
        <p className="text-rose-700">{loadError}</p>
      </div>
    );
  }
  if (!info || !partner) return <div className="card h-64 animate-pulse" />;

  if (phase === "ended" && call) {
    return <Summary call={call} info={info} partner={partner} scenario={callScenario} onAgain={newCall} onReport={(r) => updateCall((x) => ({ ...x, report: r.report, xp: x.xp + r.xp }))} />;
  }

  if (phase !== "idle" && call) {
    return (
      <InCall
        call={call}
        partner={partner}
        info={info}
        scenario={callScenario}
        phase={phase}
        elapsed={now - call.startedAt}
        heard={heard}
        interim={interim}
        error={error ?? recorder.error}
        captions={settings.captions}
        showHints={showHints}
        muted={muted}
        micBlocked={micBlocked || (!hasRecognition && !aiEar)}
        aiEar={aiEar}
        micLevel={recorder.level}
        transcribing={transcribing}
        onDoneSpeaking={recorder.stop}
        typed={typed}
        onTyped={setTyped}
        onSend={(t) => void send(t)}
        onSendHeard={() => sendHeard()}
        onHints={() => setShowHints((v) => !v)}
        onCaptions={() => setSettings((s) => ({ ...s, captions: !s.captions }))}
        onMute={toggleMute}
        onInterrupt={interrupt}
        onReplay={replayLast}
        onListen={listen}
        onHangUp={() => void hangUp()}
      />
    );
  }

  const unfinished = call && !call.endedAt && call.lines.length > 1;
  const femaleOrMale = voices.filter((v) => voiceGender(v) === partner.voice || voiceGender(v) === null);

  return (
    <div className="space-y-6">
      <header className="hero">
        <p className="eyebrow">📞 AI স্পিকিং পার্টনার</p>
        <h1 className="page-title mt-2">রোজ একজন বন্ধুর সাথে ইংরেজিতে কথা বলুন</h1>
        <p className="mt-2 max-w-2xl text-white/90">
          পার্টনার খুঁজতে হবে না। ফোনে কথা বলার মতো — আপনি বলবেন, সে শুনে উত্তর দেবে, নিজের গল্প বলবে, আপনাকেও প্রশ্ন করবে।
          আপনার কথা মনে রাখবে, তাই কাল আবার কল দিলে আগের কথা ধরেই গল্প চলবে।
        </p>
        <Link href="/teacher" className="mt-3 inline-block rounded-lg bg-white/15 px-3 py-1.5 text-sm font-semibold hover:bg-white/25">
          👩‍🏫 নিয়ম আগে শিখে নিতে চান? শিক্ষকের ক্লাস →
        </Link>
      </header>

      {!info.ai && (
        <div className="card border-amber-300 bg-amber-50 p-5 text-amber-900">
          স্পিকিং পার্টনারের জন্য AI চালু থাকা লাগবে। backend/.env-এ GROQ_API_KEY দিয়ে সার্ভার আবার চালু করুন। ততক্ষণ{" "}
          <Link href="/chat" className="font-semibold underline">গাইডেড চ্যাটবট</Link> ব্যবহার করুন।
        </div>
      )}

      {unfinished && (
        <div className="card flex flex-wrap items-center justify-between gap-3 border-emerald-300 bg-emerald-50 p-4">
          <p className="text-emerald-900">
            {info.partners.find((p) => p.id === call.partner)?.name}-এর সাথে কল মাঝপথে থেমে গিয়েছিল ({bn(call.lines.filter((l) => l.role === "user").length)}টা উত্তর দিয়েছিলেন)।
          </p>
          <div className="flex gap-2">
            <button className="btn-primary" onClick={resumeCall} disabled={!info.ai}>▶ কল চালিয়ে যান</button>
            <button className="btn-ghost" onClick={newCall}>নতুন কল</button>
          </div>
        </div>
      )}

      <section>
        <h2 className="mb-3 text-lg font-bold text-ink">১. কার সাথে কথা বলবেন?</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {info.partners.map((p) => {
            const on = p.id === partner.id;
            return (
              <button
                key={p.id}
                onClick={() => setSettings((s) => ({ ...s, partner: p.id }))}
                aria-pressed={on}
                className={`card p-4 text-left transition ${on ? "border-emerald-500 ring-2 ring-emerald-400" : "hover:border-emerald-300"}`}
              >
                <div className="flex items-center gap-3">
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-3xl">{p.icon}</span>
                  <div>
                    <p className="text-lg font-bold text-ink">{p.name} <span className="text-sm font-normal text-muted">· {bn(p.age)}</span></p>
                    <p className="text-sm text-muted">{p.titleBn.split("·")[1]?.trim()}</p>
                  </div>
                </div>
                <p className="mt-3 text-sm text-muted">{p.bioBn}</p>
              </button>
            );
          })}
        </div>
      </section>

      <section className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ink">২. আজ কী নিয়ে কথা হবে?</h2>
          <div className="flex rounded-lg border border-line p-1 text-sm">
            <button
              className={`rounded-md px-3 py-1 ${topic === "day" ? "bg-emerald-600 text-white" : "text-muted"}`}
              onClick={() => pickTopic("day")}
            >
              আজকের বিষয়
            </button>
            <button
              className={`rounded-md px-3 py-1 ${topic === "free" ? "bg-emerald-600 text-white" : "text-muted"}`}
              onClick={() => pickTopic("free")}
            >
              যেকোনো বিষয়ে আড্ডা
            </button>
            {info.scenarios.length ? (
              <button
                className={`rounded-md px-3 py-1 ${topic === "scenario" ? "bg-emerald-600 text-white" : "text-muted"}`}
                onClick={() => pickTopic("scenario")}
              >
                🎭 বাস্তব পরিস্থিতি
              </button>
            ) : null}
          </div>
        </div>
        {topic === "scenario" ? (
          <div className="mt-3 space-y-3">
            <p className="text-sm text-muted">
              ইন্টারভিউ, অফিস মিটিং, দোকান, ডাক্তার… পার্টনার ওই চরিত্রে অভিনয় করবে। শেষে কাজটা কতটা পারলেন, তার নম্বর আর পরামর্শ পাবেন।
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {info.scenarios.map((x) => {
                const on = x.id === scenario?.id;
                return (
                  <button
                    key={x.id}
                    aria-pressed={on}
                    onClick={() => pickTopic("scenario", x.id)}
                    className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${on ? "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-400" : "border-line hover:border-emerald-300"}`}
                  >
                    <span className="text-3xl">{x.icon}</span>
                    <span>
                      <span className="block font-semibold text-ink">{x.titleBn}</span>
                      <span className="block text-sm text-muted">{x.goalBn}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            {scenario && scenario.starters.length ? (
              <div className="rounded-xl bg-amber-50 p-3 text-sm">
                <p className="font-semibold text-ink">কাজে লাগবে এমন বাক্য:</p>
                <ul className="mt-1 space-y-0.5 text-ink">
                  {scenario.starters.map((t) => (
                    <li key={t}>• {t}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : topicName(info.theme) ? (
          <div className="mt-3 space-y-2">
            <p className="text-ink">
              <span className="font-semibold">{topicName(info.theme)}:</span> {info.theme.title} — {info.theme.titleBn}
            </p>
            {info.theme.focus && <p className="text-sm text-muted">গ্রামার: <code className="rounded bg-paper px-1">{info.theme.focus}</code></p>}
            {info.theme.words.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                <span className="text-sm text-muted">এই শব্দগুলো কথায় ব্যবহার করার চেষ্টা করুন:</span>
                {info.theme.words.map((w) => (
                  <span key={w} className="rounded-full bg-emerald-50 px-2 py-0.5 text-sm text-emerald-800">{w}</span>
                ))}
              </div>
            )}
            {info.theme.questions.length > 0 && (
              <div className="rounded-xl bg-paper p-3 text-sm">
                <p className="text-muted">পার্টনার এসব জিজ্ঞেস করতে পারে, উত্তর ভেবে রাখুন:</p>
                <ul className="mt-1 space-y-1">
                  {info.theme.questions.map((q) => (
                    <li key={q.en}>
                      <span className="font-medium text-ink">{q.en}</span> <span className="bn text-muted">{q.bn}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <p className="mt-3 text-muted">কোনো নির্দিষ্ট বিষয় নেই — দিন কেমন গেল, কাজ, পরিবার, খাবার, শখ… যা মন চায়।</p>
        )}
      </section>

      <section className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-ink">🧠 পার্টনাররা আপনার সম্পর্কে যা মনে রেখেছে</h2>
          {memory.length > 0 && (
            <button className="text-sm text-rose-600 hover:underline" onClick={() => void forgetAll()}>সব মুছুন</button>
          )}
        </div>
        {memory.length ? (
          <ul className="mt-3 flex flex-wrap gap-2">
            {memory.map((f, i) => (
              <li key={f.id ?? i} className="flex items-center gap-1 rounded-full bg-paper py-1 pl-3 pr-1 text-sm text-ink">
                {f.fact}
                <button aria-label={`ভুলে যাও: ${f.fact}`} className="grid h-6 w-6 place-items-center rounded-full text-muted hover:bg-line hover:text-rose-600" onClick={() => void forget(f)}>
                  ×
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted">এখনো কিছু না। কথা বলতে বলতে আপনার নাম, কাজ, পরিবার, শখ — এসব মনে রাখবে, আর পরের কলে সেগুলো নিয়েই জিজ্ঞেস করবে।</p>
        )}
        {!user && <p className="mt-2 text-xs text-muted">প্রোফাইল ছাড়া এগুলো শুধু এই ব্রাউজারে থাকে।</p>}
      </section>

      <details className="card p-5">
        <summary className="cursor-pointer font-semibold text-ink">⚙️ সেটিংস (গতি, লেভেল, কণ্ঠ)</summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="font-medium text-ink">পার্টনার কত দ্রুত বলবে</span>
            <select className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2" value={settings.rate} onChange={(e) => setSettings((s) => ({ ...s, rate: Number(e.target.value) }))}>
              <option value={0.75}>ধীরে</option>
              <option value={0.9}>একটু ধীরে</option>
              <option value={1}>স্বাভাবিক</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="font-medium text-ink">কথার লেভেল</span>
            <select className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2" value={settings.level} onChange={(e) => setSettings((s) => ({ ...s, level: Number(e.target.value) }))}>
              <option value={-1}>নিজে থেকে ({LEVEL_NAMES[autoLevel]})</option>
              {LEVEL_NAMES.map((n, i) => (
                <option key={n} value={i}>{n}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="font-medium text-ink">চুপ করার কতক্ষণ পর পাঠাবে</span>
            <select className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2" value={settings.pause} onChange={(e) => setSettings((s) => ({ ...s, pause: Number(e.target.value) }))}>
              {PAUSES.map(([ms, label]) => (
                <option key={ms} value={ms}>{label}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="font-medium text-ink">আপনার উচ্চারণ বোঝার ধরন</span>
            <select className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2" value={settings.accent} onChange={(e) => setSettings((s) => ({ ...s, accent: e.target.value }))}>
              <option value="en-IN">দক্ষিণ এশীয় ইংরেজি (সুপারিশকৃত)</option>
              <option value="en-US">আমেরিকান</option>
              <option value="en-GB">ব্রিটিশ</option>
            </select>
          </label>
          <label className="block text-sm sm:col-span-2">
            <span className="font-medium text-ink">{partner.name}-এর কণ্ঠ</span>
            <div className="mt-1 flex gap-2">
              <select
                className="block w-full rounded-xl border border-line bg-white px-3 py-2"
                value={partnerVoice?.voiceURI ?? ""}
                onChange={(e) => setSettings((s) => ({ ...s, voices: { ...s.voices, [partner.id]: e.target.value } }))}
              >
                {(femaleOrMale.length ? femaleOrMale : voices).map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>
                ))}
              </select>
              <button
                type="button"
                className="btn-ghost shrink-0"
                onClick={() => speakLine(`Hi, I'm ${partner.name}. Nice to talk to you!`, partnerVoice, settings.rate, () => {})}
              >
                🔊 শুনুন
              </button>
            </div>
            <span className="mt-1 block text-xs text-muted">Edge ব্রাউজারের &quot;Natural&quot; কণ্ঠগুলো সবচেয়ে মানুষের মতো শোনায়।</span>
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={settings.handsFree} onChange={(e) => setSettings((s) => ({ ...s, handsFree: e.target.checked }))} />
            হ্যান্ডস-ফ্রি: পার্টনার থামলেই মাইক নিজে চালু হবে
          </label>
          {canAiEar ? (
            <label className="block text-sm">
              কে শুনবে আপনার কথা?
              <select
                className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2"
                value={settings.ear ?? "auto"}
                onChange={(e) => setSettings((s) => ({ ...s, ear: e.target.value as Settings["ear"] }))}
              >
                <option value="auto">স্বয়ংক্রিয় (ব্রাউজার; না পারলে AI)</option>
                <option value="ai">🤖 AI (Whisper): বাংলাদেশি উচ্চারণ ভালো বোঝে</option>
                <option value="browser">ব্রাউজারের নিজের শোনা (দ্রুত, লাইভ লেখা দেখায়)</option>
              </select>
            </label>
          ) : null}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={settings.captions} onChange={(e) => setSettings((s) => ({ ...s, captions: e.target.checked }))} />
            কলের সময় লেখা (ক্যাপশন) দেখাও
          </label>
        </div>
      </details>

      {error && <p className="rounded-lg bg-rose-50 p-3 text-rose-700">{error}</p>}

      <div className="card flex flex-col items-center gap-3 p-6 text-center">
        <span className="text-6xl">{partner.icon}</span>
        <button className="btn-primary px-8 py-3 text-lg" onClick={() => void startCall()} disabled={!info.ai}>
          {scenario ? `🎭 শুরু করুন: ${scenario.titleBn}` : `📞 ${partner.name}-কে কল করুন`}
        </button>
        {scenario ? <p className="text-sm text-muted">{partner.name} চরিত্রে থাকবে। ৬–৮টা উত্তরে কাজটা শেষ করার চেষ্টা করুন।</p> : null}
        <ul className="max-w-xl space-y-1 text-sm text-muted">
          <li>🎧 হেডফোন বা ইয়ারফোন দিলে সবচেয়ে ভালো কাজ করে।</li>
          <li>🗣️ পার্টনার থামলে আপনি বলুন; একটু চুপ করলে আপনার কথা নিজে থেকেই চলে যাবে।</li>
          <li>✏️ ভুল হলে পার্টনার থামাবে না — সঠিক রূপটা নিচে লেখায় দেখাবে।</li>
          <li>⏱️ ৮–১০টা উত্তর দিলেই একটা পুরো কল; রোজ একটা কল দিন।</li>
          {!hasRecognition && aiEar && <li>এই ব্রাউজারে আপনার কথা AI (Whisper) শুনবে: বলা শেষে একটু থামলেই চলে যাবে।</li>}
          {!hasRecognition && !aiEar && <li className="font-semibold text-amber-700">এই ব্রাউজারে কথা শোনার সুবিধা নেই — Chrome বা Edge ব্যবহার করুন। এখানে লিখে কথা বলা যাবে।</li>}
        </ul>
      </div>
    </div>
  );
}

// ---------- During the call ----------

function InCall(props: {
  call: Call;
  partner: Partner;
  info: PartnerInfo;
  scenario: Scenario | null;
  phase: Phase;
  elapsed: number;
  heard: string;
  interim: string;
  error: string | null;
  captions: boolean;
  showHints: boolean;
  muted: boolean;
  micBlocked: boolean;
  aiEar: boolean;
  micLevel: number;
  transcribing: boolean;
  onDoneSpeaking: () => void;
  typed: string;
  onTyped: (s: string) => void;
  onSend: (s: string) => void;
  onSendHeard: () => void;
  onHints: () => void;
  onCaptions: () => void;
  onMute: () => void;
  onInterrupt: () => void;
  onReplay: () => void;
  onListen: () => void;
  onHangUp: () => void;
}) {
  const { call, partner, info, phase, captions } = props;
  const turns = call.lines.filter((l) => l.role === "user").length;
  const lastBot = [...call.lines].reverse().find((l) => l.role === "bot");
  const [openBn, setOpenBn] = useState<number | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const count = call.lines.length;
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [count]);

  const status: Record<Phase, string> = {
    idle: "",
    ended: "",
    connecting: `${partner.name}-কে কল করা হচ্ছে…`,
    speaking: `${partner.name} কথা বলছে…`,
    thinking: `${partner.name} শুনছে, ভাবছে…`,
    listening: props.muted ? "মাইক বন্ধ" : props.micBlocked ? "নিচে লিখে উত্তর দিন" : props.transcribing ? "AI লিখে নিচ্ছে…" : "আপনার পালা — ইংরেজিতে বলুন 🎙️",
  };
  const ring =
    phase === "speaking" ? "ring-emerald-400 animate-pulse" : phase === "listening" && !props.muted ? "ring-sky-400" : "ring-line";

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between bg-night px-4 py-2 text-sm text-white/80">
          <span>{props.scenario ? `🎭 ${props.scenario.titleBn}` : `📞 ${partner.name} · ${topicName(info.theme) ?? "আড্ডা"}`}</span>
          <span className="tabular-nums">{formatTime(props.elapsed)}</span>
          <span>{bn(turns)}/{bn(info.turns)} উত্তর</span>
        </div>
        <div className="flex flex-col items-center gap-3 bg-gradient-to-b from-brand-dark to-night px-4 py-8 text-white">
          <div className="relative">
            {phase === "listening" && !props.muted && !props.micBlocked && (
              <span className="absolute inset-0 animate-ping rounded-full bg-sky-400/30" />
            )}
            <span className={`relative grid h-28 w-28 place-items-center rounded-full bg-white/10 text-6xl ring-4 ${ring}`}>{partner.icon}</span>
          </div>
          <p className="flex items-center gap-2 text-lg font-semibold" aria-live="polite">
            {phase === "listening" && props.aiEar && !props.muted && !props.micBlocked && !props.transcribing && (
              <span className="text-sky-300">
                <MicLevel level={props.micLevel} />
              </span>
            )}
            {status[phase]}
          </p>
          {phase === "listening" && props.aiEar && !props.muted && !props.micBlocked && (
            <p className="text-xs text-white/70">🤖 AI (Whisper) শুনছে · বলা শেষে একটু থামলে নিজেই পাঠাবে</p>
          )}
          {phase === "thinking" && <p className="text-2xl tracking-widest">• • •</p>}
          {phase === "listening" && (props.heard || props.interim) && (
            <p className="max-w-xl rounded-xl bg-white/10 px-4 py-2 text-center text-lg">
              {props.heard} <span className="text-white/70">{props.interim}</span>
            </p>
          )}
          <div className="h-1.5 w-48 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${Math.min(100, (turns / info.turns) * 100)}%` }} />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 border-t border-line p-3">
          {phase === "speaking" && (
            <button className="btn-ghost" onClick={props.onInterrupt}>✋ থামিয়ে আমি বলি</button>
          )}
          {phase === "listening" && props.heard && (
            <button className="btn-primary" onClick={props.onSendHeard}>➤ এখনই পাঠাও</button>
          )}
          {phase === "listening" && props.aiEar && !props.muted && !props.micBlocked && !props.transcribing && (
            <button className="btn-primary" onClick={props.onDoneSpeaking}>➤ বলা শেষ</button>
          )}
          {phase === "listening" && !props.micBlocked && (
            <button className="btn-ghost" onClick={props.onMute}>{props.muted ? "🎙️ মাইক চালু" : "🔇 মাইক বন্ধ"}</button>
          )}
          {phase === "listening" && !props.muted && !props.micBlocked && !props.heard && !props.aiEar && (
            <button className="btn-ghost" onClick={props.onListen} title="মাইক কাজ না করলে">🔄 আবার শুনুন</button>
          )}
          {(phase === "listening" || phase === "speaking") && lastBot && (
            <button className="btn-ghost" onClick={props.onReplay}>🔁 আবার বলো</button>
          )}
          <button className="btn-ghost" onClick={props.onHints}>💡 কী বলব?</button>
          <button className="btn-ghost" onClick={props.onCaptions}>{captions ? "🙈 লেখা লুকাও" : "📝 লেখা দেখাও"}</button>
          <button className="rounded-full bg-rose-600 px-5 py-2 font-semibold text-white hover:bg-rose-700" onClick={props.onHangUp}>
            📴 কল শেষ
          </button>
        </div>
      </div>

      {props.scenario && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900">🎯 {props.scenario.goalBn}</p>}

      {props.error && <p className="rounded-lg bg-rose-50 p-3 text-rose-700">{props.error}</p>}

      {props.showHints && lastBot && (
        <div className="card p-4">
          <p className="text-sm font-semibold text-ink">এভাবে বলতে পারেন (জোরে পড়ুন):</p>
          <ul className="mt-2 space-y-1">
            {(lastBot.suggestions ?? []).map((s) => (
              <li key={s} className="flex items-center justify-between gap-2 rounded-lg bg-amber-50 px-3 py-2 text-ink">
                <span>{s}</span>
                {props.micBlocked && (
                  <button className="text-sm text-emerald-700 hover:underline" onClick={() => props.onSend(s)}>পাঠাও</button>
                )}
              </li>
            ))}
          </ul>
          {props.scenario ? (
            <p className="mt-2 text-sm text-muted">কাজে লাগবে: {props.scenario.starters.join(" · ")}</p>
          ) : info.theme.words.length > 0 ? (
            <p className="mt-2 text-sm text-muted">আজকের শব্দ: {info.theme.words.join(", ")}</p>
          ) : null}
        </div>
      )}

      {captions && (
        <div className="card max-h-[45vh] space-y-3 overflow-y-auto p-4">
          {call.lines.map((l, i) =>
            l.role === "bot" ? (
              <div key={i} className="max-w-[85%]">
                <div className="rounded-2xl rounded-tl-sm bg-paper px-4 py-2 text-ink">{l.text}</div>
                {l.bn && (
                  <button className="mt-0.5 text-xs text-muted hover:underline" onClick={() => setOpenBn(openBn === i ? null : i)}>
                    {openBn === i ? l.bn : "বাংলা অর্থ"}
                  </button>
                )}
              </div>
            ) : (
              <div key={i} className="ml-auto max-w-[85%] text-right">
                <div className="inline-block rounded-2xl rounded-tr-sm bg-emerald-600 px-4 py-2 text-left text-white">{l.text}</div>
                {l.corrected || l.feedback?.length ? (
                  <div className="mt-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-left text-sm">
                    {l.corrected && <p className="text-amber-900">✏️ <span className="font-medium">{l.corrected}</span></p>}
                    {l.feedback?.map((f) => (
                      <p key={f.excerpt} className="mt-0.5 text-muted">
                        <span className="line-through decoration-rose-400">{f.excerpt}</span> — {f.tip}
                      </p>
                    ))}
                  </div>
                ) : null}
              </div>
            )
          )}
          <div ref={endRef} />
        </div>
      )}

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (props.typed.trim()) props.onSend(props.typed);
        }}
      >
        <input
          className="flex-1 rounded-xl border border-line bg-white px-3 py-2"
          aria-label="লিখে বলুন"
          placeholder={props.micBlocked ? "ইংরেজিতে লিখুন…" : "মাইক ঠিকমতো না ধরলে এখানে লিখুন…"}
          value={props.typed}
          maxLength={500}
          onChange={(e) => props.onTyped(e.target.value)}
          disabled={phase === "thinking" || phase === "connecting"}
        />
        <button className="btn-primary" disabled={!props.typed.trim() || phase === "thinking" || phase === "connecting"}>পাঠাও</button>
      </form>
    </div>
  );
}

// ---------- After the call ----------

function Summary({
  call,
  info,
  partner,
  scenario,
  onAgain,
  onReport,
}: {
  call: Call;
  info: PartnerInfo;
  partner: Partner;
  scenario: Scenario | null;
  onAgain: () => void;
  onReport: (r: { report: ScenarioReport; xp: number }) => void;
}) {
  const mine = call.lines.filter((l) => l.role === "user");
  const said = mine.map((l) => l.text).join(" ");
  const words = countWords(said);
  // The page may have moved on to another topic since the call began.
  const theme = info.theme.day === call.day && info.theme.chapter === (call.chapter ?? null) ? info.theme : null;
  const used = theme?.words.filter((w) => usedWord(w, said)) ?? [];
  const fixes = mine.filter((l) => l.corrected || l.feedback?.length);
  const minutes = Math.max(1, Math.round(((call.endedAt ?? call.startedAt) - call.startedAt) / 60000));
  const need = Math.max(0, info.doneTurns - mine.length);
  const learner = useLearner().user;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="card p-6 text-center">
        <p className="text-5xl">{partner.icon}</p>
        <h1 className="mt-2 text-2xl font-bold text-ink">{scenario ? `🎭 ${scenario.titleBn}: শেষ` : `${partner.name}-এর সাথে কল শেষ`}</h1>
        <p className="mt-1 text-muted">
          {scenario ? "নিচে দেখুন কাজটা কেমন হলো।" : call.done ? "দারুণ! আজকের কথা বলার অনুশীলন হয়ে গেছে। 🎉" : need > 0 ? `পুরো কল হিসেবে গণ্য হতে আরও ${bn(need)}টা উত্তর লাগত। আবার চেষ্টা করুন!` : "ভালো হয়েছে!"}
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="মিনিট" value={bn(minutes)} />
          <Stat label="আপনার উত্তর" value={bn(mine.length)} />
          <Stat label="ইংরেজি শব্দ বলেছেন" value={bn(words)} />
          <Stat label="XP" value={`+${bn(call.xp)}`} />
        </div>
      </div>

      {scenario ? <ScenarioResult call={call} scenario={scenario} onReport={onReport} /> : null}

      {theme && theme.words.length > 0 && (
        <div className="card p-5">
          <h2 className="font-bold text-ink">আজকের শব্দ ব্যবহার: {bn(used.length)}/{bn(theme.words.length)}</h2>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {theme.words.map((w) => (
              <span key={w} className={`rounded-full px-2 py-0.5 text-sm ${used.includes(w) ? "bg-emerald-100 text-emerald-800" : "bg-paper text-muted"}`}>
                {used.includes(w) ? "✓ " : ""}{w}
              </span>
            ))}
          </div>
          {used.length < theme.words.length && <p className="mt-2 text-sm text-muted">পরের কলে ধূসর শব্দগুলো ব্যবহার করার চেষ্টা করুন।</p>}
        </div>
      )}

      <div className="card p-5">
        <h2 className="font-bold text-ink">✏️ যেগুলো ঠিক করে বলা যায় ({bn(fixes.length)})</h2>
        {fixes.length ? (
          <ul className="mt-3 space-y-3">
            {fixes.map((l, i) => (
              <li key={i} className="rounded-lg bg-paper p-3">
                <p className="text-muted line-through decoration-rose-300">{l.text}</p>
                {l.corrected && <p className="font-medium text-emerald-800">{l.corrected}</p>}
                {l.feedback?.map((f) => <p key={f.excerpt} className="text-sm text-muted">• {f.tip}</p>)}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-muted">কোনো বড় ভুল পাওয়া যায়নি। চমৎকার! 👏</p>
        )}
        {fixes.length && learner ? (
          <Link href="/mistakes" className="btn-ghost mt-3">
            📕 ভুলের খাতায় জমা হয়েছে — ঠিক করে বলার অনুশীলন করুন
          </Link>
        ) : null}
      </div>

      <HarvestCard
        cacheKey={`call-${call.startedAt}`}
        lines={call.lines.map((l) => ({ role: l.role, text: l.text, corrected: l.corrected ?? null }))}
      />

      {call.remembered.length > 0 && (
        <div className="card p-5">
          <h2 className="font-bold text-ink">🧠 {partner.name} নতুন যা মনে রাখল</h2>
          <ul className="mt-2 list-inside list-disc text-ink">
            {call.remembered.map((f) => <li key={f}>{f}</li>)}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap justify-center gap-3">
        <button className="btn-primary" onClick={onAgain}>📞 আবার কল / অন্য পার্টনার</button>
        {call.day ? (
          <Link className="btn-ghost" href={`/lesson/${call.day}`}>পাঠ {bn(call.day)}-এ ফিরুন</Link>
        ) : call.chapter ? (
          <Link className="btn-ghost" href={`/chapter/${call.chapter}`}>অধ্যায় {bn(call.chapter)}-এ ফিরুন</Link>
        ) : null}
        <Link className="btn-ghost" href="/dashboard">ড্যাশবোর্ড</Link>
      </div>
    </div>
  );
}

const SCORE_NAMES: [keyof ScenarioReport["scores"], string][] = [
  ["task", "কাজটা সারা"],
  ["grammar", "ব্যাকরণ"],
  ["vocabulary", "শব্দভান্ডার"],
  ["fluency", "সাবলীলতা"],
  ["manners", "ভদ্রতা ও ভঙ্গি"],
];
const scoreColor = (n: number) => (n >= 80 ? "#16a34a" : n >= 60 ? "#d97706" : "#dc2626");
/** Sub-scores are 1–5. */
const color5 = (n: number) => scoreColor(n * 20);

/** The examiner-style report for a role-play: asked once, then kept with the call. */
function ScenarioResult({ call, scenario, onReport }: { call: Call; scenario: Scenario; onReport: (r: { report: ScenarioReport; xp: number }) => void }) {
  const { user, refresh } = useLearner();
  const [error, setError] = useState<string | null>(null);
  const [kept, setKept] = useState<"idle" | "busy" | "done">("idle");
  const answers = call.lines.filter((l) => l.role === "user").length;
  const r = call.report ?? null;

  useEffect(() => {
    if (r || answers < 3) return;
    let alive = true;
    scenarioReport({ scenario: scenario.id, history: call.lines.map((l) => ({ role: l.role, text: l.text })), userId: user?.id }).then(
      (res) => {
        if (!alive) return;
        onReport(res);
        if (res.xp) refresh();
      },
      (e: Error) => alive && setError(e.message)
    );
    return () => {
      alive = false;
    };
    // One report per finished call.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [call.startedAt, !!r]);

  if (answers < 3) {
    return <p className="card p-5 text-muted">নম্বর পেতে অন্তত ৩টা উত্তর দিতে হয়। আবার চেষ্টা করুন — এবার পুরো পরিস্থিতিটা শেষ করুন!</p>;
  }
  if (!r) {
    return error ? (
      <p className="card p-5 text-rose-700">রিপোর্ট বানানো গেল না: {error}</p>
    ) : (
      <div className="card flex items-center gap-3 p-5" aria-busy="true">
        <span className="animate-pulse text-2xl">📝</span>
        <p className="text-muted">পরীক্ষক আপনার কথা দেখে নম্বর দিচ্ছে…</p>
      </div>
    );
  }

  async function keepPhrases() {
    if (!user || !r) return;
    setKept("busy");
    try {
      await saveWords(user.id, r.phrases);
      setKept("done");
    } catch {
      setKept("idle");
    }
  }

  return (
    <div className="card animate-rise space-y-5 p-5">
      <div className="flex flex-wrap items-center gap-5">
        <div
          className="grid h-24 w-24 shrink-0 place-items-center rounded-full text-3xl font-bold"
          style={{ border: `6px solid ${scoreColor(r.overall)}`, color: scoreColor(r.overall) }}
          role="img"
          aria-label={`মোট ${r.overall}/100`}
        >
          {bn(r.overall)}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-bold text-ink">
            {scenario.icon} {scenario.titleBn}: {r.overall >= 80 ? "দারুণ পেরেছেন!" : r.overall >= 60 ? "ভালো, আরেকটু ঘষামাজা লাগবে" : "আবার অনুশীলন করুন"}
          </h2>
          {r.summary ? <p className="mt-1 text-ink">{r.summary}</p> : null}
        </div>
      </div>

      <ul className="space-y-2">
        {SCORE_NAMES.map(([k, label]) => (
          <li key={k} className="grid grid-cols-[8rem_1fr_2.5rem] items-center gap-2 text-sm">
            <span className="text-muted">{label}</span>
            <span className="h-2.5 rounded-full bg-paper" role="img" aria-label={`${label}: ${r.scores[k]}/5`}>
              <span className="block h-2.5 rounded-full" style={{ width: `${(r.scores[k] / 5) * 100}%`, background: color5(r.scores[k]) }} />
            </span>
            <span className="text-right font-semibold tabular-nums">{bn(r.scores[k])}/৫</span>
          </li>
        ))}
      </ul>

      <div className="grid gap-3 sm:grid-cols-2">
        {r.strengths.length ? (
          <div className="rounded-xl bg-emerald-50 p-3">
            <h3 className="font-semibold text-emerald-800">👍 ভালো হয়েছে</h3>
            <ul className="mt-1 list-inside list-disc text-sm text-ink">
              {r.strengths.map((t) => <li key={t}>{t}</li>)}
            </ul>
          </div>
        ) : null}
        {r.improve.length ? (
          <div className="rounded-xl bg-amber-50 p-3">
            <h3 className="font-semibold text-amber-800">🎯 পরের বার</h3>
            <ul className="mt-1 list-inside list-disc text-sm text-ink">
              {r.improve.map((t) => <li key={t}>{t}</li>)}
            </ul>
          </div>
        ) : null}
      </div>

      {r.fixes.length ? (
        <div>
          <h3 className="font-semibold text-ink">✏️ এভাবে বললে আরও ভালো</h3>
          <ul className="mt-2 space-y-2">
            {r.fixes.map((x) => (
              <li key={x.said} className="rounded-lg bg-paper p-3">
                <p className="text-muted line-through decoration-rose-300">{x.said}</p>
                <p className="flex items-center gap-2 font-medium text-emerald-800">
                  {x.better} <SpeakButton text={x.better} />
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {r.phrases.length ? (
        <div>
          <h3 className="font-semibold text-ink">💬 এই পরিস্থিতির কাজের বাক্য</h3>
          <ul className="mt-2 space-y-2">
            {r.phrases.map((p) => (
              <li key={p.en} className="flex items-start justify-between gap-2 rounded-lg bg-paper p-3">
                <span>
                  <span className="block font-medium text-ink">{p.en}</span>
                  <span className="block text-sm text-muted">{p.bn}</span>
                </span>
                <SpeakButton text={p.en} />
              </li>
            ))}
          </ul>
          {user ? (
            <button className="btn-ghost mt-3" disabled={kept !== "idle"} onClick={() => void keepPhrases()}>
              {kept === "done" ? "✓ রিভিশনে যোগ হয়েছে" : kept === "busy" ? "যোগ হচ্ছে…" : "📚 বাক্যগুলো রিভিশনে যোগ করুন"}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-paper p-3">
      <p className="text-2xl font-bold text-emerald-700">{value}</p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  );
}
