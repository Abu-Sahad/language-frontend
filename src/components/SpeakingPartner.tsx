"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { clearPartnerMemory, forgetPartnerFact, getPartners, partnerEnd, partnerTalk, saveWords, scenarioReport, transcribeSpeech, type TalkAbout } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { talkLevel } from "@/lib/levelProgress";
import { logBrowserSpeech, markSpan, newSpan } from "@/lib/listen";
import { useRecorder } from "@/lib/recorder";
import type { Partner, PartnerFact, PartnerInfo, PartnerLine, PartnerTheme, Scenario, ScenarioReport, User } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { pickVoice, speakLine, useVoices, voiceGender } from "@/lib/voices";
import { useWhisper } from "./AiPronounce";
import { Bar } from "./Bar";
import { Choices, Switch } from "./Controls";
import { Figures } from "./Figures";
import { HarvestCard } from "./HarvestCard";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";
import { PageHeader } from "./PageHeader";
import { SpeakButton } from "./SpeakButton";
import { getRecognition, type Recognition } from "./SpeechCheck";
import { Avatar, Dots, Fixes, Fold, Marks, Problem, Setting, TalkFace, TwoLists, type TalkPhase as Phase } from "./talk/parts";

// A voice call with an AI friend. The partner speaks, then the mic opens by
// itself; when the learner stops talking for a moment their words are sent,
// and the partner answers. Corrections are shown quietly on screen, never
// spoken, so the talk keeps flowing like a real call.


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
        setError("মাইকের অনুমতি নেই। ঠিকানার পাশের তালা চিহ্ন থেকে Microphone চালু করুন, নয়তো নিচে লিখে কথা বলুন।");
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

  if (loadError && !info) return <Problem>{loadError}</Problem>;
  if (!info || !partner) return <div className="h-64 animate-pulse rounded-2xl bg-paper" aria-busy="true" />;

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
  const about = scenario ? scenario.titleBn : topic === "free" ? "যা মনে আসে" : topicName(info.theme) ? `${topicName(info.theme)}: ${info.theme.titleBn}` : "যা মনে আসে";

  return (
    <div>
      <PageHeader path="/partner" title="স্পিকিং পার্টনার" intro={<p>ফোনে কথা বলার মতো। আপনি বলবেন, পার্টনার শুনে উত্তর দেবে, আপনার কথা মনে রাখবে, আর কাল সেখান থেকেই গল্প শুরু হবে।</p>} />

      <div className="space-y-4 not-empty:mb-8">
        {!info.ai ? (
          <Problem>
            AI এখন বন্ধ, তাই কল করা যাচ্ছে না। ততক্ষণ{" "}
            <Link href="/chat" className="underline">
              লিখে চ্যাট করুন
            </Link>
            ।
          </Problem>
        ) : null}
        {unfinished ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-soft p-4">
            <p>
              <b>{info.partners.find((p) => p.id === call.partner)?.name}</b>-এর সাথে কল মাঝপথে থেমে গিয়েছিল। {bn(call.lines.filter((l) => l.role === "user").length)}টা উত্তর দিয়েছিলেন।
            </p>
            <div className="flex gap-2">
              <button type="button" className="btn-primary" onClick={resumeCall} disabled={!info.ai}>
                আবার ধরি
              </button>
              <button type="button" className="btn-ghost" onClick={newCall}>
                নতুন কল
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="grid items-start gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="rounded-2xl border-[1.5px] border-edge p-6 text-center lg:sticky lg:top-32 lg:order-last" aria-label="কল">
          <Avatar name={partner.name} className="mx-auto size-24 text-5xl" />
          <h2 className="mt-3 text-2xl">{partner.name}</h2>
          <p className="leading-snug">{about}</p>
          <button type="button" className="btn-primary mt-4 w-full py-3 text-lg" onClick={() => void startCall()} disabled={!info.ai}>
            <Icon name="phone" />
            {scenario ? "মহড়া শুরু করি" : "কল করি"}
          </button>
          {error ? (
            <div className="mt-3 text-left">
              <Problem>{error}</Problem>
            </div>
          ) : null}
          <ul className="mt-5 space-y-2 text-left text-sm">
            {[
              "হেডফোন থাকলে লাগিয়ে নিন।",
              "বলা শেষে একটু থামলেই কথাটা চলে যাবে।",
              "ভুল হলেও থামাবে না, ঠিকটা লেখায় দেখাবে।",
              scenario ? "৬ থেকে ৮টা উত্তরে কাজটা সারুন, শেষে নম্বর পাবেন।" : "৮ থেকে ১০টা উত্তরে একটা কল পুরো হয়।",
              ...(!hasRecognition && aiEar ? ["এই ব্রাউজারে আপনার কথা AI শুনবে।"] : []),
            ].map((t) => (
              <li key={t} className="flex gap-2">
                <Icon name="check" className="mt-0.5 size-4 text-deep" />
                {t}
              </li>
            ))}
          </ul>
          {!hasRecognition && !aiEar ? <p className="mt-3 text-left text-sm font-bold text-bad">এই ব্রাউজার কথা শুনতে পারে না। Chrome বা Edge-এ খুলুন, নয়তো লিখে উত্তর দিন।</p> : null}
        </section>

        <div className="min-w-0 space-y-10">
          <section aria-labelledby="who">
            <h2 id="who" className="text-2xl">
              কার সাথে কথা বলবেন?
            </h2>
            <ul className="mt-3 border-t-[1.5px] border-line">
              {info.partners.map((p) => {
                const on = p.id === partner.id;
                return (
                  <li key={p.id} className="border-b-[1.5px] border-line last:border-transparent">
                    <button type="button" onClick={() => setSettings((s) => ({ ...s, partner: p.id }))} aria-pressed={on} className={`flex w-full items-center gap-4 px-3 py-3 text-left transition-colors ${on ? "bg-flag" : "hover:bg-soft"}`}>
                      <Avatar name={p.name} className={`size-12 text-xl ${on ? "!bg-white" : ""}`} />
                      <span className="min-w-0 flex-1 leading-snug">
                        <b className="text-lg">{p.name}</b>, {bn(p.age)}, {p.titleBn.split("·")[1]?.trim()}
                        <span className="block text-sm">{p.bioBn}</span>
                      </span>
                      {on ? <Icon name="check" className="size-6" /> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-labelledby="what">
            <h2 id="what" className="text-2xl">
              কী নিয়ে?
            </h2>
            <div className="mt-3">
              <Choices
                label="কী নিয়ে কথা"
                value={topic}
                options={[
                  { id: "day" as Settings["topic"], label: "আজকের পাঠ" },
                  { id: "free" as Settings["topic"], label: "আড্ডা" },
                  ...(info.scenarios.length ? [{ id: "scenario" as Settings["topic"], label: "আসল পরিস্থিতি" }] : []),
                ]}
                onChange={(t) => pickTopic(t)}
              />
            </div>
            {topic === "scenario" ? (
              <div className="mt-4">
                <p>পার্টনার ওই চরিত্রে অভিনয় করবে। শেষে কাজটা কতটা পারলেন, তার নম্বর আর পরামর্শ পাবেন।</p>
                <ul className="mt-3 grid gap-x-8 border-t-[1.5px] border-line sm:grid-cols-2">
                  {info.scenarios.map((x) => {
                    const on = x.id === scenario?.id;
                    return (
                      <li key={x.id} className="border-b-[1.5px] border-line">
                        <button type="button" aria-pressed={on} onClick={() => pickTopic("scenario", x.id)} className={`flex h-full w-full items-start justify-between gap-2 px-3 py-2.5 text-left leading-snug transition-colors ${on ? "bg-flag" : "hover:bg-soft"}`}>
                          <span>
                            <b className="block">{x.titleBn}</b>
                            <span className="text-sm">{x.goalBn}</span>
                          </span>
                          {on ? <Icon name="check" className="mt-0.5" /> : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {scenario?.starters.length ? (
                  <div className="mt-5">
                    <h3 className="font-bold">এই বাক্যগুলো কাজে লাগবে</h3>
                    <Sentences list={scenario.starters.map((en) => ({ en }))} />
                  </div>
                ) : null}
              </div>
            ) : topicName(info.theme) ? (
              <div className="mt-4 space-y-5">
                <p className="text-lg leading-snug">
                  <b>
                    {topicName(info.theme)}: {info.theme.title}
                  </b>
                  <span className="block text-base">{info.theme.titleBn}</span>
                </p>
                {info.theme.words.length ? (
                  <div>
                    <h3 className="font-bold">এই শব্দগুলো কথায় আনার চেষ্টা করুন</h3>
                    <p className="mt-1.5 flex flex-wrap gap-1.5">
                      {info.theme.words.map((w) => (
                        <span key={w} className="rounded-lg bg-soft px-2.5 pb-0.5 font-bold">
                          {w}
                        </span>
                      ))}
                    </p>
                  </div>
                ) : null}
                {info.theme.questions.length ? (
                  <div>
                    <h3 className="font-bold">এমন প্রশ্ন আসতে পারে, উত্তর ভেবে রাখুন</h3>
                    <Sentences list={info.theme.questions} />
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="mt-4">দিন কেমন গেল, কাজ, পরিবার, খাবার, শখ। যা মন চায় তা নিয়েই।</p>
            )}
          </section>

          <div>
            <Fold title={`আপনার সম্পর্কে যা মনে রেখেছে${memory.length ? ` (${bn(memory.length)})` : ""}`}>
              {memory.length ? (
                <>
                  <ul className="border-t-[1.5px] border-line">
                    {memory.map((f, i) => (
                      <li key={f.id ?? i} className="flex items-center justify-between gap-3 border-b-[1.5px] border-line py-1.5">
                        {f.fact}
                        <button type="button" aria-label={`ভুলে যাও: ${f.fact}`} className="rounded-lg p-1.5 text-muted hover:text-bad" onClick={() => void forget(f)}>
                          <Icon name="close" className="size-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <button type="button" className="mt-3 text-sm font-bold text-bad hover:underline" onClick={() => void forgetAll()}>
                    সব মুছে ফেলি
                  </button>
                </>
              ) : (
                <p>এখনো কিছু না। কথা বলতে বলতে আপনার নাম, কাজ, পরিবার আর শখ মনে রাখবে, পরের কলে সেগুলো নিয়েই জিজ্ঞেস করবে।</p>
              )}
              {!user ? <p className="mt-2 text-sm text-muted">নাম না দিলে এগুলো শুধু এই ব্রাউজারে থাকে।</p> : null}
            </Fold>

            <Fold title="গতি, লেভেল আর কণ্ঠ">
              <div className="grid gap-5 sm:grid-cols-2">
                <Setting label="পার্টনার কত দ্রুত বলবে">
                  <select className="field" value={settings.rate} onChange={(e) => setSettings((s) => ({ ...s, rate: Number(e.target.value) }))}>
                    <option value={0.75}>ধীরে</option>
                    <option value={0.9}>একটু ধীরে</option>
                    <option value={1}>স্বাভাবিক</option>
                  </select>
                </Setting>
                <Setting label="কথার লেভেল">
                  <select className="field" value={settings.level} onChange={(e) => setSettings((s) => ({ ...s, level: Number(e.target.value) }))}>
                    <option value={-1}>নিজে থেকে ({LEVEL_NAMES[autoLevel]})</option>
                    {LEVEL_NAMES.map((n, i) => (
                      <option key={n} value={i}>
                        {n}
                      </option>
                    ))}
                  </select>
                </Setting>
                <Setting label="চুপ করার কতক্ষণ পর পাঠাবে">
                  <select className="field" value={settings.pause} onChange={(e) => setSettings((s) => ({ ...s, pause: Number(e.target.value) }))}>
                    {PAUSES.map(([ms, label]) => (
                      <option key={ms} value={ms}>
                        {label}
                      </option>
                    ))}
                  </select>
                </Setting>
                <Setting label="কোন উচ্চারণ ধরে শুনবে">
                  <select className="field" value={settings.accent} onChange={(e) => setSettings((s) => ({ ...s, accent: e.target.value }))}>
                    <option value="en-IN">দক্ষিণ এশীয় ইংরেজি (আপনার জন্য ভালো)</option>
                    <option value="en-US">আমেরিকান</option>
                    <option value="en-GB">ব্রিটিশ</option>
                  </select>
                </Setting>
                <Setting label={`${partner.name}-এর কণ্ঠ`} note="Edge ব্রাউজারের “Natural” কণ্ঠগুলো সবচেয়ে মানুষের মতো।">
                  <select className="field min-w-0 flex-1" value={partnerVoice?.voiceURI ?? ""} onChange={(e) => setSettings((s) => ({ ...s, voices: { ...s.voices, [partner.id]: e.target.value } }))}>
                    {(femaleOrMale.length ? femaleOrMale : voices).map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                  <button type="button" className="btn-ghost shrink-0 px-3" aria-label="কণ্ঠটা শুনি" onClick={() => speakLine(`Hi, I'm ${partner.name}. Nice to talk to you!`, partnerVoice, settings.rate, () => {})}>
                    <Icon name="speaker" />
                  </button>
                </Setting>
                {canAiEar ? (
                  <Setting label="কে শুনবে আপনার কথা">
                    <select className="field" value={settings.ear ?? "auto"} onChange={(e) => setSettings((s) => ({ ...s, ear: e.target.value as Settings["ear"] }))}>
                      <option value="auto">নিজে থেকে বেছে নিক</option>
                      <option value="ai">AI: বাংলাদেশি উচ্চারণ ভালো বোঝে</option>
                      <option value="browser">ব্রাউজার: দ্রুত, সাথে সাথে লেখা দেখায়</option>
                    </select>
                  </Setting>
                ) : null}
                <Switch on={settings.handsFree} onChange={(handsFree) => setSettings((s) => ({ ...s, handsFree }))}>
                  পার্টনার থামলেই মাইক চালু হবে
                </Switch>
                <Switch on={settings.captions} onChange={(captions) => setSettings((s) => ({ ...s, captions }))}>
                  কলের সময় লেখা দেখাও
                </Switch>
              </div>
            </Fold>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Sentences to hear and say. */
function Sentences({ list }: { list: { en: string; bn?: string }[] }) {
  return (
    <ul className="mt-1.5">
      {list.map((s) => (
        <li key={s.en} className="flex items-start gap-1 py-1">
          <SpeakButton text={s.en} className="-ml-2" />
          <span className="pt-0.5 leading-snug">
            <b>{s.en}</b>
            {s.bn ? <span className="block text-sm text-muted">{s.bn}</span> : null}
          </span>
        </li>
      ))}
    </ul>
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
    // Only the list of lines moves, never the page: the call stays in view.
    const box = endRef.current?.parentElement;
    box?.scrollTo({ top: box.scrollHeight, behavior: "smooth" });
  }, [count]);

  const canHear = !props.muted && !props.micBlocked;
  const status: Record<Phase, string> = {
    idle: "",
    ended: "",
    connecting: `${partner.name}-কে কল করা হচ্ছে…`,
    speaking: `${partner.name} কথা বলছে`,
    thinking: `${partner.name} ভাবছে…`,
    listening: props.muted ? "মাইক বন্ধ আছে" : props.micBlocked ? "নিচে লিখে উত্তর দিন" : props.transcribing ? "আপনার কথা লেখা হচ্ছে…" : "এবার আপনি বলুন",
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="overflow-hidden rounded-2xl border-[1.5px] border-edge" aria-label="কল চলছে">
        <div className="flex items-center justify-between gap-3 border-b-[1.5px] border-line bg-flag px-4 py-2 font-bold">
          <span className="min-w-0 truncate">{props.scenario ? props.scenario.titleBn : `${partner.name}, ${topicName(info.theme) ?? "আড্ডা"}`}</span>
          <span className="shrink-0 tabular-nums">{formatTime(props.elapsed)}</span>
        </div>
        <div className="flex flex-col items-center gap-4 px-4 py-8 text-center">
          <TalkFace name={partner.name} phase={phase} micOn={canHear} level={props.aiEar ? props.micLevel : null} />
          <p className="text-2xl font-bold" aria-live="polite">
            {status[phase]}
          </p>
          {phase === "listening" && (props.heard || props.interim) ? (
            <p className="ruled max-w-xl px-4 text-xl font-bold">
              {props.heard} <span className="text-muted">{props.interim}</span>
            </p>
          ) : phase === "listening" && props.aiEar && canHear ? (
            <p className="text-sm text-muted">বলা শেষে একটু থামুন, নিজে থেকেই চলে যাবে।</p>
          ) : null}
          <div className="flex w-full max-w-xs items-center gap-3 text-sm">
            <Bar value={Math.min(1, turns / info.turns)} label="কলের কতটা হলো" fill="bg-flag" className="h-3 flex-1" />
            {bn(turns)}/{bn(info.turns)} উত্তর
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 border-t-[1.5px] border-line p-3">
          {phase === "speaking" ? (
            <button type="button" className="btn-primary" onClick={props.onInterrupt}>
              <Icon name="mic" />
              থামিয়ে আমি বলি
            </button>
          ) : null}
          {phase === "listening" && props.heard ? (
            <button type="button" className="btn-primary" onClick={props.onSendHeard}>
              <Icon name="send" />
              এখনই পাঠাই
            </button>
          ) : null}
          {phase === "listening" && props.aiEar && canHear && !props.transcribing ? (
            <button type="button" className="btn-primary" onClick={props.onDoneSpeaking}>
              <Icon name="check" />
              বলা শেষ
            </button>
          ) : null}
          {phase === "listening" && !props.micBlocked ? (
            <button type="button" className="btn-ghost" onClick={props.onMute}>
              <Icon name="mic" />
              {props.muted ? "মাইক চালু করি" : "মাইক বন্ধ করি"}
            </button>
          ) : null}
          {phase === "listening" && canHear && !props.heard && !props.aiEar ? (
            <button type="button" className="btn-ghost" onClick={props.onListen}>
              শুনছে না?
            </button>
          ) : null}
          {(phase === "listening" || phase === "speaking") && lastBot ? (
            <button type="button" className="btn-ghost" onClick={props.onReplay}>
              <Icon name="repeat" />
              আবার শুনি
            </button>
          ) : null}
          <button type="button" className="btn-ghost" onClick={props.onHints} aria-expanded={props.showHints}>
            <Icon name="bulb" />
            কী বলব?
          </button>
          <button type="button" className="btn-bad" onClick={props.onHangUp}>
            <Icon name="phone" />
            কল শেষ করি
          </button>
        </div>
        <form
          className="flex gap-2 border-t-[1.5px] border-line p-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (props.typed.trim()) props.onSend(props.typed);
          }}
        >
          <input
            className="field min-w-0 flex-1"
            aria-label="লিখে বলুন"
            placeholder={props.micBlocked ? "ইংরেজিতে লিখুন" : "মাইক না ধরলে এখানে লিখুন"}
            value={props.typed}
            maxLength={500}
            onChange={(e) => props.onTyped(e.target.value)}
            disabled={phase === "thinking" || phase === "connecting"}
          />
          <button type="submit" className="btn-primary" disabled={!props.typed.trim() || phase === "thinking" || phase === "connecting"}>
            পাঠাই
          </button>
        </form>
      </section>

      {props.scenario ? (
        <p className="flex gap-2 font-bold">
          <Icon name="target" className="mt-0.5 text-deep" />
          {props.scenario.goalBn}
        </p>
      ) : null}
      {props.error ? <Problem>{props.error}</Problem> : null}

      {props.showHints && lastBot ? (
        <section className="animate-rise rounded-2xl bg-soft p-5" aria-label="কী বলা যায়">
          <h2 className="text-lg">এভাবে বলতে পারেন</h2>
          <ul className="mt-2 space-y-1.5">
            {(lastBot.suggestions ?? []).map((s) => (
              <li key={s} className="flex items-center justify-between gap-3 text-lg font-bold">
                {s}
                {props.micBlocked ? (
                  <button type="button" className="text-sm text-brand hover:underline" onClick={() => props.onSend(s)}>
                    পাঠাই
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
          {props.scenario ? <p className="mt-3 text-sm">কাজে লাগবে: {props.scenario.starters.join(" ")}</p> : info.theme.words.length ? <p className="mt-3 text-sm">আজকের শব্দ: {info.theme.words.join(", ")}</p> : null}
        </section>
      ) : null}

      <Switch on={captions} onChange={props.onCaptions}>
        কথাগুলো লেখায় দেখাও
      </Switch>
      {captions ? (
        <div className="thin-scrollbar max-h-[50vh] space-y-4 overflow-y-auto">
          {call.lines.map((l, i) =>
            l.role === "bot" ? (
              <div key={i} className="max-w-[85%]">
                <p className="w-fit rounded-2xl rounded-tl-sm bg-paper px-4 pt-1.5 pb-2 text-lg">{l.text}</p>
                {l.bn ? (
                  <button type="button" className="mt-0.5 text-left text-sm text-muted hover:underline" onClick={() => setOpenBn(openBn === i ? null : i)}>
                    {openBn === i ? l.bn : "বাংলা মানে"}
                  </button>
                ) : null}
              </div>
            ) : (
              <div key={i} className="ml-auto flex max-w-[85%] flex-col items-end gap-1 text-right">
                <p className="rounded-2xl rounded-br-sm bg-ink px-4 pt-1.5 pb-2 text-left text-lg text-white">{l.text}</p>
                {l.corrected ? <p className="font-bold text-good">{l.corrected}</p> : null}
                {l.feedback?.map((f) => (
                  <p key={f.excerpt} className="text-sm">
                    <span className="text-bad line-through">{f.excerpt}</span> {f.tip}
                  </p>
                ))}
              </div>
            )
          )}
          <div ref={endRef} />
        </div>
      ) : null}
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
    <div className="mx-auto max-w-3xl space-y-10">
      <header>
        <h1 className="page-title">
          <span className="mark">{scenario ? "মহড়া শেষ" : "কল শেষ"}</span>
        </h1>
        <p className="mt-3 text-lg">
          {scenario
            ? `${scenario.titleBn}। কেমন হলো, নিচে দেখুন।`
            : call.done
              ? `${partner.name}-এর সাথে আজকের কথা বলা হয়ে গেল।`
              : need > 0
                ? `আর ${bn(need)}টা উত্তর দিলে কলটা পুরো হতো। আরেকবার কল দিন।`
                : "ভালো হয়েছে।"}
        </p>
      </header>
      <Figures
        label="কলের হিসাব"
        cols="grid-cols-2 sm:grid-cols-4"
        items={[
          { label: "মিনিট", value: bn(minutes) },
          { label: "উত্তর", value: bn(mine.length) },
          { label: "ইংরেজি শব্দ বলেছেন", value: bn(words) },
          { label: "XP", value: bn(call.xp) },
        ]}
      />

      {scenario ? <ScenarioResult call={call} scenario={scenario} onReport={onReport} /> : null}

      {theme && theme.words.length > 0 ? (
        <section>
          <h2 className="text-xl">
            আজকের {bn(theme.words.length)}টা শব্দের {bn(used.length)}টা বলেছেন
          </h2>
          <p className="mt-2 flex flex-wrap gap-1.5">
            {theme.words.map((w) => (
              <span key={w} className={`inline-flex items-center gap-1 rounded-lg px-2.5 pb-0.5 font-bold ${used.includes(w) ? "bg-flag" : "border-[1.5px] border-line text-muted"}`}>
                {used.includes(w) ? <Icon name="check" className="size-4" /> : null}
                {w}
              </span>
            ))}
          </p>
        </section>
      ) : null}

      <section>
        <h2 className="text-xl">{fixes.length ? `${bn(fixes.length)}টা বাক্য আরও ঠিক করে বলা যায়` : "বড় কোনো ভুল পাওয়া যায়নি"}</h2>
        {fixes.length ? <Fixes items={fixes.map((l) => ({ said: l.text, better: l.corrected, tips: l.feedback?.map((f) => f.tip) }))} /> : null}
        {fixes.length && learner ? (
          <p className="mt-3">
            সব জমা আছে{" "}
            <Link href="/mistakes" className="link font-bold">
              ভুলের খাতায়
            </Link>
            ।
          </p>
        ) : null}
      </section>

      <HarvestCard cacheKey={`call-${call.startedAt}`} lines={call.lines.map((l) => ({ role: l.role, text: l.text, corrected: l.corrected ?? null }))} />

      {call.remembered.length > 0 ? (
        <section>
          <h2 className="text-xl">{partner.name} নতুন যা মনে রাখল</h2>
          <ul className="mt-2 border-t-[1.5px] border-line">
            {call.remembered.map((f) => (
              <li key={f} className="border-b-[1.5px] border-line py-1.5">
                {f}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="flex flex-wrap gap-2.5">
        <button type="button" className="btn-primary" onClick={onAgain}>
          <Icon name="phone" />
          আবার কল করি
        </button>
        {call.day || call.chapter ? (
          <Link className="btn-ghost" href={call.day ? `/lesson/${call.day}` : `/chapter/${call.chapter}`}>
            পাঠে ফিরি
          </Link>
        ) : null}
        <Link className="btn-ghost" href="/speaking">
          বলার হিসাব
        </Link>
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

  if (answers < 3) return <p>নম্বর পেতে অন্তত তিনটা উত্তর দিতে হয়। আরেকবার পুরোটা শেষ করে দেখুন।</p>;
  if (!r)
    return error ? (
      <Problem>রিপোর্ট বানানো গেল না: {error}</Problem>
    ) : (
      <p className="flex items-center gap-3" aria-busy="true">
        <Dots /> আপনার উত্তরগুলো দেখে নম্বর দেওয়া হচ্ছে…
      </p>
    );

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
    <section className="animate-rise space-y-8" aria-label="মহড়ার ফল">
      <div className="grid items-center gap-x-10 gap-y-6 border-y-[1.5px] border-line py-6 sm:grid-cols-[auto_1fr]">
        <div>
          <p className="text-7xl leading-none font-extrabold" aria-label={`১০০-তে ${bn(r.overall)}`}>
            <span className="hl hl-draw px-1">{bn(r.overall)}</span>
          </p>
          <p className="mt-2">১০০-তে</p>
        </div>
        <Marks items={SCORE_NAMES.map(([k, label]) => ({ label, value: r.scores[k] }))} />
      </div>
      <div>
        <h2 className="text-xl">{r.overall >= 80 ? "দারুণ পেরেছেন" : r.overall >= 60 ? "ভালো, আরেকটু ঘষামাজা লাগবে" : "আরেকবার করলে অনেক ভালো হবে"}</h2>
        {r.summary ? <p className="mt-1">{r.summary}</p> : null}
      </div>
      <TwoLists good={r.strengths} next={r.improve} />
      {r.fixes.length ? (
        <div>
          <h2 className="text-xl">এভাবে বললে আরও ভালো</h2>
          <Fixes items={r.fixes} />
        </div>
      ) : null}
      {r.phrases.length ? (
        <div>
          <h2 className="text-xl">এই পরিস্থিতির কাজের বাক্য</h2>
          <Sentences list={r.phrases} />
          {user ? (
            <button type="button" className="btn-ghost mt-3" disabled={kept !== "idle"} onClick={() => void keepPhrases()}>
              <Icon name={kept === "done" ? "check" : "bookmark"} />
              {kept === "done" ? "রিভিশনে আছে" : kept === "busy" ? "রাখা হচ্ছে…" : "রিভিশনে রাখি"}
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
