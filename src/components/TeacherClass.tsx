"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { forgetTeacherNote, getTeacherLessons, teacherAssess, teacherEnd, teacherTalk, transcribeSpeech } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { celebrate } from "@/lib/celebrate";
import { talkLevel } from "@/lib/levelProgress";
import type { LevelReport, TeacherBot, TeacherInfo, TeacherLine, TeacherStage, TeacherTask, User } from "@/lib/types";
import { useRecorder } from "@/lib/recorder";
import { useLevels } from "@/lib/useLevels";
import { useStoredState } from "@/lib/useStoredState";
import { pickBanglaVoice, pickVoice, speakLine, speakParts, useBanglaVoices, useVoices } from "@/lib/voices";
import { useLearner } from "./LearnerProvider";
import { MicLevel, useWhisper } from "./AiPronounce";
import { WeeklyPlan } from "./WeeklyPlan";
import { HarvestCard } from "./HarvestCard";
import { getRecognition, type Recognition } from "./SpeechCheck";
import { logBrowserSpeech, markSpan, newSpan } from "@/lib/listen";

// A live one-to-one class with an AI teacher. She explains in Bangla, writes
// on a board, gives one small speaking task at a time and checks each answer;
// the learner answers by voice (or typing), and can ask in Bangla any time.

type Phase = "idle" | "connecting" | "speaking" | "listening" | "thinking" | "ended";

type Class = {
  lesson: string;
  title: string;
  startedAt: number;
  endedAt: number | null;
  lines: TeacherLine[];
  stage: TeacherStage;
  stageTurns: number;
  total: number;
  tries: number;
  board: string;
  xp: number;
  notes: string[];
  finished: boolean;
  done: boolean;
  /** Level checks only: the examiner's report, once it's ready. */
  report?: LevelReport | null;
  reportError?: string | null;
};

const CHECK_ID = "check";
const isCheck = (c: Class) => c.lesson === CHECK_ID;

type Settings = {
  rate: number;
  level: number; // -1 = from the level roadmap
  accent: string;
  pause: number;
  speakBangla: boolean;
  handsFree: boolean;
  voices: { en?: string; bn?: string };
  /** Who listens: the browser recognizer, the AI (Whisper), or AI only where the browser cannot. */
  ear?: "auto" | "ai" | "browser";
};

const DEFAULTS: Settings = { rate: 0.85, level: -1, accent: "en-IN", pause: 2200, speakBangla: true, handsFree: true, voices: {} };
const isSettings = (v: unknown): v is Settings =>
  typeof v === "object" && v !== null && typeof (v as Settings).rate === "number" && typeof (v as Settings).voices === "object";
const isClass = (v: unknown): v is Class | null =>
  v === null || (typeof v === "object" && Array.isArray((v as Class).lines) && typeof (v as Class).lesson === "string");
const isNotes = (v: unknown): v is string[] => Array.isArray(v) && v.every((n) => typeof n === "string");
const NO_NOTES: string[] = [];

const LEVEL_NAMES = ["Starter (একদম শুরু)", "A1", "A2", "B1−", "B1", "B2", "C1"];
const STAGE_BN: Record<TeacherStage, string> = { warmup: "শুরু", teach: "বোঝা", practice: "অনুশীলন", talk: "নিজের কথা", wrap: "শেষ" };
const STAGE_ORDER: TeacherStage[] = ["warmup", "teach", "practice", "talk", "wrap"];
const TASK_BN: Record<TeacherTask["kind"], string> = {
  repeat: "🔁 শুনে বলুন",
  translate: "🔄 ইংরেজিতে বলুন",
  answer: "💬 উত্তর দিন",
  free: "🗣️ নিজের মতো বলুন",
  none: "",
};
const QUICK = [
  ["🤔 বুঝিনি", "বুঝিনি, আরেকটু সহজ করে বাংলায় বুঝিয়ে বলুন।"],
  ["➕ আরেকটা উদাহরণ", "আরেকটা উদাহরণ দিন, প্লিজ।"],
  ["❓ কেন এমন হয়?", "এটা কেন এমন হয়, বাংলায় বলবেন?"],
] as const;

const noop = () => () => {};
const formatTime = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

function scoreOf(c: Class) {
  if (isCheck(c)) return { answers: c.lines.filter((l) => l.role === "user").length, correct: 0 };
  const judged = c.lines.filter((l) => l.role === "user" && l.check && l.check !== "none");
  return { answers: judged.length, correct: judged.filter((l) => l.role === "user" && l.check === "correct").length };
}

/** Every class in the order of the course: a chapter's grammar topics, then its full lessons. */
const inOrder = (info: TeacherInfo) => [...info.grammar, ...info.days].sort((a, b) => a.chapter - b.chapter);
type ClassInfo = ReturnType<typeof inOrder>[number];

/** The class to suggest: today's, else the first one not done from the learner's chapter on. */
function suggestLesson(classes: ClassInfo[], user: User | null) {
  if (!user) return classes[0].id;
  const { path } = user;
  if (path.class && !path.class.done) return path.class.id;
  const open = classes.filter((c) => !user.done.class.includes(c.id));
  return (open.find((c) => c.chapter >= (path.chapter ?? 1)) ?? open[0] ?? classes[0]).id;
}

export function TeacherClass() {
  const { user, refresh } = useLearner();
  const params = useSearchParams();
  const askedLesson = params.get("lesson");

  const [settings, setSettings] = useStoredState<Settings>("teacher.settings", DEFAULTS, isSettings);
  const [cls, setCls, clearCls] = useStoredState<Class | null>("teacher.class", null, isClass);
  const [guestNotes, setGuestNotes] = useStoredState<string[]>("teacher.notes", NO_NOTES, isNotes);
  const [info, setInfo] = useState<TeacherInfo | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [phase, setPhaseState] = useState<Phase>("idle");
  const [heard, setHeard] = useState("");
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [micBlocked, setMicBlocked] = useState(false);
  const [muted, setMuted] = useState(false);
  const [banglaTurn, setBanglaTurn] = useState(false);
  const [speakingPart, setSpeakingPart] = useState(-1);
  const [now, setNow] = useState(0);
  const [infoVersion, setInfoVersion] = useState(0);

  const enVoices = useVoices();
  const bnVoices = useBanglaVoices();
  const hasRecognition = useSyncExternalStore(noop, () => getRecognition() !== null, () => true);
  const whisper = useWhisper();
  const recorder = useRecorder();
  const [transcribing, setTranscribing] = useState(false);
  const aiTurn = useRef(0);
  const canAiEar = !!whisper && recorder.supported && !!user;
  const aiEar = canAiEar && (settings.ear === "ai" || (settings.ear !== "browser" && !hasRecognition));

  const phaseRef = useRef<Phase>("idle");
  const clsRef = useRef<Class | null>(null);
  const recRef = useRef<Recognition | null>(null);
  const spanRef = useRef(newSpan());
  const heardRef = useRef("");
  const silenceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopVoiceRef = useRef<(() => void) | null>(null);
  const mutedRef = useRef(false);
  const banglaRef = useRef(false);

  const teacherGender = info?.teacher.voice ?? "female";
  const enVoice = pickVoice(enVoices, teacherGender, settings.voices.en);
  const bnVoice = settings.speakBangla ? pickBanglaVoice(bnVoices, teacherGender, settings.voices.bn) : null;
  const autoLevel = talkLevel(user);
  const level = settings.level >= 0 ? settings.level : autoLevel;
  const classes = info ? inOrder(info) : [];
  const allLessons = info ? [...classes, info.check] : [];
  const lessonId = picked ?? (askedLesson && allLessons.some((l) => l.id === askedLesson) ? askedLesson : info ? suggestLesson(classes, user) : null);
  const lessonInfo = allLessons.find((l) => l.id === lessonId) ?? null;
  const notes = info?.notes?.map((n) => n.note) ?? guestNotes;

  useEffect(() => {
    let alive = true;
    getTeacherLessons(user?.id)
      .then((r) => {
        if (!alive) return;
        setInfo(r);
        setLoadError(null);
      })
      .catch((e: Error) => alive && setLoadError(e.message));
    return () => {
      alive = false;
    };
  }, [user?.id, infoVersion]);

  const live = phase !== "idle" && phase !== "ended";
  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [live]);

  useEffect(
    () => () => {
      recRef.current?.stop();
      stopVoiceRef.current?.();
      if (silenceRef.current) clearTimeout(silenceRef.current);
    },
    []
  );

  const updateCls = useCallback(
    (fn: (c: Class) => Class) => {
      setCls((prev) => {
        const base = prev ?? clsRef.current;
        if (!base) return prev;
        const next = fn(base);
        clsRef.current = next;
        return next;
      });
    },
    [setCls]
  );

  function setPhase(p: Phase) {
    phaseRef.current = p;
    setPhaseState(p);
  }
  const phaseNow = () => phaseRef.current;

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
    logBrowserSpeech(user?.id, "teacher", heardRef.current, spanRef.current);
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
    if (!Ctor) return;
    const rec = new Ctor() as Recognition & { continuous: boolean };
    spanRef.current = newSpan();
    rec.lang = banglaRef.current ? "bn-BD" : settings.accent;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      markSpan(spanRef.current);
      let finalText = "";
      let liveText = "";
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i] as ArrayLike<{ transcript: string }> & { isFinal?: boolean };
        if (r.isFinal) finalText += r[0].transcript + " ";
        else liveText += r[0].transcript;
      }
      heardRef.current = (finalText + liveText).replace(/\s+/g, " ").trim();
      setHeard(finalText.trim());
      setInterim(liveText);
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
        setError("মাইক্রোফোন ব্যবহারের অনুমতি নেই। ঠিকানা-বারের 🔒 থেকে Microphone চালু করুন, অথবা নিচে লিখে উত্তর দিন।");
        recRef.current = null;
      }
    };
    rec.onend = () => {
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

  /** Records one answer and lets Whisper write it down, then sends it. */
  async function listenWithAi() {
    const turn = ++aiTurn.current;
    const bangla = banglaRef.current;
    const lastBot = [...(clsRef.current?.lines ?? [])].reverse().find((l) => l.role === "bot");
    const hint = lastBot?.role === "bot" ? lastBot.task.expected || lastBot.board?.split("\n")[0] || "" : "";
    const started = await recorder.start({
      silenceMs: Math.max(1100, settings.pause - 700),
      waitMs: 25_000,
      maxMs: 45_000,
      onDone: async (audio) => {
        if (turn !== aiTurn.current || phaseRef.current !== "listening") return;
        // Nothing said for a while: keep the mic open, like the browser does.
        if (!audio) return void (mutedRef.current || listen());
        setTranscribing(true);
        try {
          const t = await transcribeSpeech(user!.id, audio, { src: "teacher", lang: bangla ? "bn" : "en", hint });
          if (turn !== aiTurn.current || phaseRef.current !== "listening") return;
          if (t.text) void send(t.text);
          else {
            setError("কিছু বোঝা গেল না। আরেকবার একটু জোরে বলুন।");
            listen();
          }
        } catch (e) {
          if (turn === aiTurn.current) setError(`${(e as Error).message} (নিচে লিখেও উত্তর দিতে পারেন)`);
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

  /** Listen for one answer in Bangla (to ask the teacher something). */
  function askInBangla() {
    banglaRef.current = !banglaRef.current;
    setBanglaTurn(banglaRef.current);
    stopVoiceRef.current?.();
    stopVoiceRef.current = null;
    listen();
  }

  // ---------- Teacher speaking ----------

  function say(bot: TeacherBot, after?: () => void) {
    setPhase("speaking");
    stopVoiceRef.current?.();
    stopVoiceRef.current = speakParts(
      bot.speech,
      { en: enVoice, bn: bnVoice },
      settings.rate,
      () => {
        stopVoiceRef.current = null;
        if (phaseRef.current !== "speaking") return;
        if (after) after();
        else if (settings.handsFree) listen();
        else setPhase("listening");
      },
      setSpeakingPart
    );
  }

  function interrupt() {
    stopVoiceRef.current?.();
    stopVoiceRef.current = null;
    setSpeakingPart(-1);
    listen();
  }

  function replayLast() {
    const last = [...(clsRef.current?.lines ?? [])].reverse().find((l) => l.role === "bot");
    if (!last || last.role !== "bot") return;
    stopListening();
    say(last);
  }

  // ---------- Talking to the server ----------

  async function ask(c: Class, text: string | null) {
    const lastBot = [...c.lines].reverse().find((l) => l.role === "bot");
    return teacherTalk({
      lesson: c.lesson,
      level,
      stage: c.stage,
      stageTurns: c.stageTurns,
      total: c.total,
      tries: c.tries,
      task: lastBot?.role === "bot" ? lastBot.task : null,
      history: c.lines.slice(-12).map((l) => ({ role: l.role, text: l.text })),
      ...(text ? { text } : { start: true }),
      ...(user ? { userId: user.id } : { name: "", notes: guestNotes }),
    });
  }

  function absorb(c: Class, text: string | null, res: Awaited<ReturnType<typeof teacherTalk>>): Class {
    const lines = [...c.lines];
    const prevTask = [...c.lines].reverse().find((l) => l.role === "bot");
    if (text) {
      const mine = lines.length - 1;
      const line = lines[mine];
      if (line?.role === "user") lines[mine] = { ...line, check: res.bot.check, corrected: res.bot.corrected, tip: res.bot.tip };
    }
    const sameItem = prevTask?.role === "bot" && !!res.bot.task.expected && prevTask.task.expected === res.bot.task.expected;
    const moved = res.bot.stage !== c.stage;
    return {
      ...c,
      lines: [...lines, { ...res.bot, role: "bot" }],
      stage: res.bot.stage,
      stageTurns: moved ? 0 : c.stageTurns + (text ? 1 : 0),
      total: c.total + (text ? 1 : 0),
      tries: sameItem ? c.tries + 1 : 0,
      board: res.bot.board || c.board,
      xp: c.xp + res.xp,
      notes: res.noted ? [...c.notes, res.noted] : c.notes,
    };
  }

  async function send(raw: string) {
    const text = raw.replace(/\s+/g, " ").trim();
    const c = clsRef.current;
    if (!text || !c || phaseRef.current === "thinking") return;
    stopListening();
    stopVoiceRef.current?.();
    setSpeakingPart(-1);
    setHeard("");
    setInterim("");
    setTyped("");
    setError(null);
    banglaRef.current = false;
    setBanglaTurn(false);
    setPhase("thinking");
    const withMine: Class = { ...c, lines: [...c.lines, { role: "user", text }] };
    clsRef.current = withMine;
    setCls(withMine);
    try {
      const res = await ask(c, text);
      if (phaseNow() !== "thinking") return;
      updateCls((x) => absorb({ ...x, lines: x.lines }, text, res));
      const noted = res.noted;
      if (!user && noted) setGuestNotes((prev) => [...prev, noted].slice(-12));
      if (res.xp) refresh();
      say(res.bot, res.bot.done ? () => void endClass(true) : undefined);
    } catch (e) {
      setError((e as Error).message);
      updateCls((x) => ({ ...x, lines: x.lines.slice(0, -1) }));
      if (phaseNow() === "thinking") setPhase("listening");
      heardRef.current = text;
      setHeard(text);
    }
  }

  async function startClass() {
    if (!lessonInfo) return;
    setError(null);
    const c: Class = {
      lesson: lessonInfo.id,
      title: lessonInfo.title,
      startedAt: Date.now(),
      endedAt: null,
      lines: [],
      stage: "warmup",
      stageTurns: 0,
      total: 0,
      tries: 0,
      board: "",
      xp: 0,
      notes: [],
      finished: false,
      done: false,
    };
    clsRef.current = c;
    setCls(c);
    setNow(Date.now());
    setPhase("connecting");
    window.speechSynthesis?.cancel();
    try {
      const res = await ask(c, null);
      if (phaseRef.current !== "connecting") return;
      updateCls((x) => absorb(x, null, res));
      say(res.bot);
    } catch (e) {
      setError((e as Error).message);
      setPhase("idle");
      clsRef.current = null;
      clearCls();
    }
  }

  function resumeClass() {
    if (!cls) return;
    clsRef.current = cls;
    setNow(Date.now());
    const last = cls.lines.at(-1);
    if (last?.role === "bot") say(last);
    else listen();
  }

  async function endClass(finished: boolean) {
    stopListening();
    stopVoiceRef.current?.();
    stopVoiceRef.current = null;
    setSpeakingPart(-1);
    const c = clsRef.current ?? cls;
    setPhase("ended");
    setInfoVersion((v) => v + 1);
    if (!c) return;
    updateCls((x) => ({ ...x, endedAt: Date.now(), finished }));
    const { answers, correct } = scoreOf(c);
    if (isCheck(c)) {
      if (answers < 4) return;
      try {
        const r = await teacherAssess({ userId: user?.id, history: [...c.lines].map((l) => ({ role: l.role, text: l.text })) });
        updateCls((x) => ({ ...x, report: r.report, reportError: null, done: true, xp: x.xp + r.xp }));
        celebrate();
        if (r.xp) refresh();
      } catch (e) {
        updateCls((x) => ({ ...x, reportError: (e as Error).message }));
      }
      return;
    }
    try {
      const r = await teacherEnd({ userId: user?.id, lesson: c.lesson, answers, correct, finished });
      updateCls((x) => ({ ...x, done: r.done, xp: x.xp + r.xp }));
      if (r.done) celebrate();
      if (r.xp) refresh();
    } catch {
      // The summary works without the server.
    }
  }

  function newClass(next?: string) {
    clsRef.current = null;
    clearCls();
    setPhase("idle");
    setError(null);
    if (next) setPicked(next);
  }

  async function forget(id: number | null, note: string) {
    if (user && id != null) {
      await forgetTeacherNote(user.id, id).catch(() => {});
      setInfo((i) => (i ? { ...i, notes: i.notes?.filter((n) => n.id !== id) ?? null } : i));
    } else setGuestNotes((prev) => prev.filter((n) => n !== note));
  }

  // ---------- Screens ----------

  if (loadError && !info) return <p className="card bn text-bad">{loadError}</p>;
  if (!info || !lessonInfo) return <div className="card h-64 animate-pulse" aria-busy="true" />;

  if (phase === "ended" && cls) {
    if (isCheck(cls)) return <CheckReport cls={cls} onAgain={() => newClass()} onRetry={() => void endClass(true)} />;
    const at = classes.findIndex((l) => l.id === cls.lesson);
    const nextId = classes[at + 1]?.id;
    return <Summary cls={cls} info={info} chapter={classes[at]?.chapter} onAgain={() => newClass()} onNext={nextId ? () => newClass(nextId) : undefined} />;
  }

  if (phase !== "idle" && cls) {
    return (
      <InClass
        cls={cls}
        info={info}
        phase={phase}
        elapsed={now - cls.startedAt}
        heard={heard}
        interim={interim}
        error={error ?? recorder.error}
        muted={muted}
        micBlocked={micBlocked || (!hasRecognition && !aiEar)}
        aiEar={aiEar}
        micLevel={recorder.level}
        transcribing={transcribing}
        onDoneSpeaking={recorder.stop}
        banglaTurn={banglaTurn}
        speakingPart={speakingPart}
        typed={typed}
        hasBanglaVoice={!!bnVoice}
        rate={settings.rate}
        enVoice={enVoice}
        onTyped={setTyped}
        onSend={(t) => void send(t)}
        onSendHeard={() => sendHeard()}
        onMute={toggleMute}
        onInterrupt={interrupt}
        onReplay={replayLast}
        onListen={listen}
        onBangla={askInBangla}
        onSlower={() => {
          setSettings((s) => ({ ...s, rate: Math.max(0.6, Math.round((s.rate - 0.1) * 100) / 100) }));
          replayLast();
        }}
        onEnd={() => void endClass(false)}
      />
    );
  }

  const unfinished = cls && !cls.endedAt && cls.lines.length > 1;
  const doneSet = new Set(user?.done.class ?? []);

  return (
    <div className="space-y-6">
      <header className="hero">
        <p className="eyebrow">👩‍🏫 AI শিক্ষকের লাইভ ক্লাস</p>
        <h1 className="page-title mt-2">একজন শিক্ষক, শুধু আপনার জন্য: মুখে মুখে শিখুন</h1>
        <p className="bn mt-2 max-w-2xl text-white/90">
          {info.teacher.name} ম্যাডাম বাংলায় নিয়মটা বুঝিয়ে দেবেন, বোর্ডে লিখবেন, তারপর একটা একটা করে আপনাকে দিয়ে বলাবেন। ভুল হলে সাথে সাথে
          ঠিক করে আবার বলাবেন। না বুঝলে বাংলায় জিজ্ঞেস করুন। প্রতিদিন ১৫ মিনিট।
        </p>
      </header>

      {!info.ai ? (
        <div className="card bn border-warn/40 bg-warn-soft">
          শিক্ষকের ক্লাসের জন্য AI চালু থাকা লাগবে। backend/.env-এ GROQ_API_KEY দিয়ে সার্ভার আবার চালু করুন।
        </div>
      ) : null}

      {unfinished ? (
        <div className="card flex flex-wrap items-center justify-between gap-3 border-good/40 bg-good-soft">
          <p className="bn">
            “{cls.title}” ক্লাসটা মাঝপথে থেমে গিয়েছিল ({bn(scoreOf(cls).answers)}টা উত্তর দিয়েছিলেন)।
          </p>
          <div className="flex gap-2">
            <button type="button" className="btn-primary" onClick={resumeClass} disabled={!info.ai}>
              ▶ ক্লাস চালিয়ে যান
            </button>
            <button type="button" className="btn-ghost" onClick={() => newClass()}>
              নতুন ক্লাস
            </button>
          </div>
        </div>
      ) : null}

      <section className="card flex flex-col items-center gap-3 text-center">
        <span className="text-6xl" aria-hidden>
          {info.teacher.icon}
        </span>
        <p className="eyebrow">{picked ? "আপনার বাছাই করা ক্লাস" : user?.path.class?.id === lessonInfo.id ? "আজকের ক্লাস" : "ক্লাস"}</p>
        <h2 className="text-2xl font-bold">{lessonInfo.title}</h2>
        <p className="bn text-muted">
          {lessonInfo.titleBn} · {"chapter" in lessonInfo ? `অধ্যায় ${bn(lessonInfo.chapter)}` : `লেভেল ${lessonInfo.level}`}
          {doneSet.has(lessonInfo.id) ? " · ✓ আগে করেছেন" : ""}
        </p>
        <button type="button" className="btn-primary px-8 py-3 text-lg" onClick={() => void startClass()} disabled={!info.ai}>
          {lessonInfo.id === CHECK_ID ? "🎯 লেভেল চেক শুরু করুন" : "🎓 ক্লাস শুরু করুন"}
        </button>
        <ol className="bn mt-2 flex flex-wrap justify-center gap-2 text-sm text-muted">
          {STAGE_ORDER.map((s, i) => (
            <li key={s} className="chip bg-paper">
              {bn(i + 1)}. {STAGE_BN[s]}
            </li>
          ))}
        </ol>
        <ul className="bn max-w-xl space-y-1 text-sm text-muted">
          <li>🎧 হেডফোন দিলে সবচেয়ে ভালো কাজ করে। ম্যাডাম থামলেই মাইক নিজে চালু হবে।</li>
          <li>🙋 না বুঝলে “বাংলায় জিজ্ঞেস” চাপুন বা লিখুন। ভুল করতে ভয় পাবেন না, ক্লাসটা অনুশীলনের জন্যই।</li>
          {!bnVoice ? (
            <li>🔈 এই ব্রাউজারে বাংলা কণ্ঠ নেই, তাই বাংলা ব্যাখ্যা লেখায় দেখাবে আর ইংরেজি অংশ শোনাবে। Microsoft Edge-এ বাংলাও শোনা যায়।</li>
          ) : null}
          {!hasRecognition && !aiEar ? <li className="font-semibold text-warn">এই ব্রাউজারে কথা শোনার সুবিধা নেই (Chrome বা Edge লাগবে)। লিখে উত্তর দিতে পারবেন।</li> : null}
          {!hasRecognition && aiEar ? <li>এই ব্রাউজারে আপনার কথা AI (Whisper) শুনবে: বলা শেষে একটু থামলেই চলে যাবে।</li> : null}
        </ul>
      </section>

      <LessonPicker classes={classes} current={lessonInfo.id} here={user?.path.chapter ?? null} done={doneSet} onPick={setPicked} />

      <section className="card flex flex-wrap items-center gap-4 border-violet/30 bg-gradient-to-r from-violet-soft to-white">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-violet text-2xl text-white" aria-hidden>
          🎯
        </span>
        <span className="min-w-0 flex-[1_1_14rem]">
          <span className="block text-lg font-bold">সাপ্তাহিক লেভেল চেক (৫ মিনিট)</span>
          <span className="bn block text-sm text-muted">
            ম্যাডাম {bn(info.check.questions)}টা প্রশ্ন করবেন, সহজ থেকে কঠিন। শেষে জানাবেন আপনি এখন কোন লেভেলে (A1, A2, B1…), কোথায় ভালো আর কোথায় কাজ করতে হবে। সপ্তাহে একবার দিন, উন্নতি নিজেই দেখবেন।
          </span>
        </span>
        <button
          type="button"
          className="btn-primary shrink-0"
          onClick={() => {
            setPicked(CHECK_ID);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          লেভেল চেক বেছে নিন
        </button>
      </section>

      <section className="card">
        <h2 className="text-lg font-bold">📝 ম্যাডাম যা খেয়াল করেছেন</h2>
        {(info.notes ?? guestNotes.map((note) => ({ id: null as number | null, note }))).length ? (
          <ul className="mt-3 flex flex-wrap gap-2">
            {(info.notes ?? guestNotes.map((note) => ({ id: null as number | null, note }))).map((n, i) => (
              <li key={n.id ?? i} className="flex items-center gap-1 rounded-full bg-paper py-1 pr-1 pl-3 text-sm">
                {n.note}
                <button
                  type="button"
                  aria-label={`মুছুন: ${n.note}`}
                  className="grid h-6 w-6 place-items-center rounded-full text-muted hover:bg-white hover:text-bad"
                  onClick={() => void forget(n.id, n.note)}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="bn mt-2 text-sm text-muted">এখনো কিছু না। ক্লাসে যেগুলোতে বারবার আটকান, ম্যাডাম মনে রাখবেন আর পরের ক্লাসে সেগুলো বেশি অনুশীলন করাবেন।</p>
        )}
        {notes.length && !user ? <p className="mt-2 text-xs text-muted">প্রোফাইল ছাড়া এগুলো শুধু এই ব্রাউজারে থাকে।</p> : null}
      </section>

      <details className="card">
        <summary className="cursor-pointer font-semibold">⚙️ সেটিংস (গতি, লেভেল, কণ্ঠ)</summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="font-medium">ইংরেজি কত দ্রুত বলবেন</span>
            <select className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2" value={settings.rate} onChange={(e) => setSettings((s) => ({ ...s, rate: Number(e.target.value) }))}>
              <option value={0.7}>খুব ধীরে</option>
              <option value={0.85}>ধীরে</option>
              <option value={1}>স্বাভাবিক</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="font-medium">আমার লেভেল</span>
            <select className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2" value={settings.level} onChange={(e) => setSettings((s) => ({ ...s, level: Number(e.target.value) }))}>
              <option value={-1}>নিজে থেকে ({LEVEL_NAMES[autoLevel]})</option>
              {LEVEL_NAMES.map((n, i) => (
                <option key={n} value={i}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="font-medium">চুপ করার কতক্ষণ পর উত্তর যাবে</span>
            <select className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2" value={settings.pause} onChange={(e) => setSettings((s) => ({ ...s, pause: Number(e.target.value) }))}>
              <option value={1500}>দ্রুত</option>
              <option value={2200}>স্বাভাবিক</option>
              <option value={3200}>ধীরে (ভেবে ভেবে বলি)</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="font-medium">আপনার উচ্চারণ বোঝার ধরন</span>
            <select className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2" value={settings.accent} onChange={(e) => setSettings((s) => ({ ...s, accent: e.target.value }))}>
              <option value="en-IN">দক্ষিণ এশীয় ইংরেজি (সুপারিশকৃত)</option>
              <option value="en-US">আমেরিকান</option>
              <option value="en-GB">ব্রিটিশ</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="font-medium">ইংরেজি কণ্ঠ</span>
            <span className="mt-1 flex gap-2">
              <select
                className="block w-full rounded-xl border border-line bg-white px-3 py-2"
                value={enVoice?.voiceURI ?? ""}
                onChange={(e) => setSettings((s) => ({ ...s, voices: { ...s.voices, en: e.target.value } }))}
              >
                {enVoices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
              <button type="button" className="btn-ghost shrink-0" onClick={() => speakLine("Hello! Let's start our class.", enVoice, settings.rate, () => {})}>
                🔊
              </button>
            </span>
          </label>
          <label className="block text-sm">
            <span className="font-medium">বাংলা কণ্ঠ</span>
            {bnVoices.length ? (
              <span className="mt-1 flex gap-2">
                <select
                  className="block w-full rounded-xl border border-line bg-white px-3 py-2"
                  value={bnVoice?.voiceURI ?? ""}
                  disabled={!settings.speakBangla}
                  onChange={(e) => setSettings((s) => ({ ...s, voices: { ...s.voices, bn: e.target.value } }))}
                >
                  {bnVoices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name}
                    </option>
                  ))}
                </select>
                <button type="button" className="btn-ghost shrink-0" onClick={() => speakLine("চলুন, আজকের ক্লাস শুরু করি।", bnVoice, 1, () => {})} disabled={!bnVoice}>
                  🔊
                </button>
              </span>
            ) : (
              <span className="bn mt-1 block text-muted">এই ব্রাউজারে নেই। বাংলা ব্যাখ্যা লেখায় দেখাবে (Edge-এ পাবেন)।</span>
            )}
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={settings.speakBangla} onChange={(e) => setSettings((s) => ({ ...s, speakBangla: e.target.checked }))} />
            বাংলা ব্যাখ্যাও পড়ে শোনাবে
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={settings.handsFree} onChange={(e) => setSettings((s) => ({ ...s, handsFree: e.target.checked }))} />
            হ্যান্ডস-ফ্রি: ম্যাডাম থামলেই মাইক চালু
          </label>
          {canAiEar ? (
            <label className="block text-sm sm:col-span-2">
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
        </div>
      </details>

      {error ? <p className="bn rounded-xl bg-bad-soft p-3 text-bad">{error}</p> : null}
    </div>
  );
}

// ---------- Choosing a class ----------

function LessonPicker({
  classes,
  current,
  here,
  done,
  onPick,
}: {
  classes: ClassInfo[];
  current: string;
  /** The learner's chapter. */
  here: number | null;
  done: Set<string>;
  onPick: (id: string) => void;
}) {
  const titles = new Map(useLevels()?.flatMap((l) => l.chapters).map((c) => [c.n, c.titleBn]));
  const chapters = [...new Set(classes.map((c) => c.chapter))];
  const [picked, setPicked] = useState<number | null>(null);
  // The chapter of the class shown above, until the learner looks into another one.
  const chapter = picked ?? classes.find((c) => c.id === current)?.chapter ?? here ?? chapters[0];
  const list = classes.filter((c) => c.chapter === chapter);
  return (
    <section className="card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">📚 অন্য ক্লাস বেছে নিন</h2>
        <label className="w-full text-sm sm:w-auto">
          <span className="sr-only">অধ্যায়</span>
          <select className="w-full rounded-xl border border-line bg-white px-3 py-2" value={chapter} onChange={(e) => setPicked(Number(e.target.value))}>
            {chapters.map((n) => (
              <option key={n} value={n}>
                অধ্যায় {bn(n)}
                {titles.has(n) ? `: ${titles.get(n)}` : ""}
                {n === here ? " (এখন)" : ""}
              </option>
            ))}
          </select>
        </label>
      </div>
      <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {list.map((l) => (
          <li key={l.id}>
            <button
              type="button"
              onClick={() => {
                onPick(l.id);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              aria-pressed={l.id === current}
              className={`flex w-full items-center gap-2 rounded-xl border p-2.5 text-left text-sm transition ${
                l.id === current ? "border-brand bg-brand-soft" : "border-line hover:border-brand"
              }`}
            >
              <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${done.has(l.id) ? "bg-good text-white" : "bg-paper text-muted"}`}>
                {done.has(l.id) ? "✓" : l.id.startsWith("g-") ? "🧠" : "📘"}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{l.title}</span>
                <span className="bn block truncate text-muted">{l.titleBn}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---------- During the class ----------

function InClass(props: {
  cls: Class;
  info: TeacherInfo;
  phase: Phase;
  elapsed: number;
  heard: string;
  interim: string;
  error: string | null;
  muted: boolean;
  micBlocked: boolean;
  banglaTurn: boolean;
  speakingPart: number;
  typed: string;
  hasBanglaVoice: boolean;
  rate: number;
  enVoice: SpeechSynthesisVoice | null;
  aiEar: boolean;
  micLevel: number;
  transcribing: boolean;
  onDoneSpeaking: () => void;
  onTyped: (s: string) => void;
  onSend: (s: string) => void;
  onSendHeard: () => void;
  onMute: () => void;
  onInterrupt: () => void;
  onReplay: () => void;
  onListen: () => void;
  onBangla: () => void;
  onSlower: () => void;
  onEnd: () => void;
}) {
  const { cls, info, phase } = props;
  const lastBot = [...cls.lines].reverse().find((l): l is Extract<TeacherLine, { role: "bot" }> => l.role === "bot");
  const lastMine = cls.lines.at(-2)?.role === "user" ? cls.lines.at(-2) : null;
  const judged = lastMine && lastMine.role === "user" && lastMine.check && lastMine.check !== "none" ? lastMine : null;
  const { answers, correct } = scoreOf(cls);
  const [showAnswer, setShowAnswer] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [seenTask, setSeenTask] = useState(lastBot?.task.expected);
  // A new task hides the answer again.
  if (lastBot?.task.expected !== seenTask) {
    setSeenTask(lastBot?.task.expected);
    setShowAnswer(false);
  }
  const stageAt = STAGE_ORDER.indexOf(cls.stage);
  const task = lastBot?.task;

  const status: Record<Phase, string> = {
    idle: "",
    ended: "",
    connecting: "ক্লাসে ঢুকছি…",
    speaking: `${info.teacher.name} ম্যাডাম বলছেন…`,
    thinking: "ম্যাডাম শুনছেন…",
    listening: props.muted
      ? "মাইক বন্ধ"
      : props.micBlocked
        ? "নিচে লিখে উত্তর দিন"
        : props.transcribing
          ? "AI লিখে নিচ্ছে…"
          : props.banglaTurn
            ? "বাংলায় বলুন 🙋"
            : "আপনার পালা: ইংরেজিতে বলুন 🎙️",
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="card overflow-hidden p-0">
        <div className="flex items-center justify-between gap-2 bg-ink px-4 py-2 text-sm text-white/90">
          <span className="min-w-0 truncate">
            {info.teacher.icon} {cls.title}
          </span>
          <span className="shrink-0 tabular-nums">{formatTime(props.elapsed)}</span>
          <span className="shrink-0">{isCheck(cls) ? `${bn(answers)}টা উত্তর` : `✓ ${bn(correct)}/${bn(answers)}`}</span>
        </div>
        {isCheck(cls) ? (
          <div className="border-b border-line px-4 py-2">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold">🎯 লেভেল চেক</span>
              <span>
                প্রশ্ন {bn(Math.min(info.check.questions, answers + 1))}/{bn(info.check.questions)}
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-paper">
              <div className="h-full rounded-full bg-violet transition-all" style={{ width: `${(answers / info.check.questions) * 100}%` }} />
            </div>
          </div>
        ) : (
        <ol className="flex border-b border-line text-center text-xs" aria-label="ক্লাসের ধাপ">
          {STAGE_ORDER.map((s, i) => (
            <li
              key={s}
              aria-current={i === stageAt ? "step" : undefined}
              className={`flex-1 py-1.5 font-semibold ${i < stageAt ? "bg-good-soft text-good" : i === stageAt ? "bg-brand text-white" : "text-muted"}`}
            >
              {STAGE_BN[s]}
            </li>
          ))}
        </ol>
        )}

        {/* Whiteboard */}
        {isCheck(cls) ? (
          <p className="bn m-3 rounded-xl bg-violet-soft p-3 text-center text-sm sm:m-4">
            যতটা পারেন লম্বা করে, নিজের মতো বলুন। ভুল নিয়ে চিন্তা করবেন না, এখানে কিছু ঠিক করে দেওয়া হবে না; শেষে পুরো রিপোর্ট পাবেন।
          </p>
        ) : (
        <div className="m-3 min-h-28 rounded-xl border-4 border-[#8b5e34] bg-[#1f3b2d] p-4 font-mono text-[#f4f1de] shadow-inner sm:m-4">
          {cls.board ? (
            cls.board.split("\n").filter(Boolean).map((line, i) => (
              <p key={i} className={i === 0 ? "text-lg font-bold text-sun" : "mt-1"}>
                {line}
              </p>
            ))
          ) : (
            <p className="bn text-[#f4f1de]/60">বোর্ড এখনো খালি — ম্যাডাম নিয়ম লিখবেন এখানে।</p>
          )}
        </div>
        )}

        {/* What the teacher is saying */}
        <div className="flex items-start gap-3 px-4 pb-3">
          <span
            className={`grid h-12 w-12 shrink-0 place-items-center rounded-full bg-paper text-2xl ring-4 ${
              phase === "speaking" ? "animate-pulse ring-good/60" : phase === "listening" && !props.muted ? "ring-brand/40" : "ring-line"
            }`}
            aria-hidden
          >
            {info.teacher.icon}
          </span>
          <div className="min-w-0 flex-1 space-y-1" aria-live="polite">
            {phase === "connecting" || phase === "thinking" ? (
              <p className="text-2xl tracking-widest text-muted">• • •</p>
            ) : lastBot ? (
              lastBot.speech.map((p, i) =>
                p.lang === "en" ? (
                  <p key={i} className={`flex items-center gap-2 text-lg font-semibold ${props.speakingPart === i ? "text-brand" : ""}`}>
                    <span>{p.text}</span>
                    <button type="button" aria-label="আবার শুনুন" className="text-sm text-brand" onClick={() => speakLine(p.text, props.enVoice, props.rate, () => {})}>
                      🔊
                    </button>
                  </p>
                ) : (
                  <p key={i} className={`bn ${props.speakingPart === i ? "text-brand" : "text-ink/85"}`}>
                    {p.text}
                  </p>
                )
              )
            ) : null}
          </div>
        </div>

        {/* How the last answer went */}
        {judged ? (
          <div
            className={`mx-4 mb-3 rounded-xl px-3 py-2 text-sm ${
              judged.check === "correct" ? "bg-good-soft text-good" : judged.check === "close" ? "bg-warn-soft" : "bg-bad-soft"
            }`}
          >
            <p className="font-semibold">
              {judged.check === "correct" ? "✓ একদম ঠিক!" : judged.check === "close" ? "≈ প্রায় হয়েছে" : "✗ আরেকটু ঠিক করতে হবে"}{" "}
              <span className="font-normal text-muted">আপনি বলেছেন: “{judged.text}”</span>
            </p>
            {judged.corrected ? <p className="mt-0.5 font-semibold text-good">✏️ {judged.corrected}</p> : null}
            {judged.tip ? <p className="bn mt-0.5 text-ink/80">💡 {judged.tip}</p> : null}
          </div>
        ) : null}

        {/* The task */}
        {task && task.kind !== "none" && phase !== "connecting" ? (
          <div className="mx-4 mb-4 rounded-2xl border-2 border-brand/30 bg-brand-soft/50 p-4">
            <p className="text-xs font-bold tracking-wide text-brand uppercase">{TASK_BN[task.kind]}</p>
            <p className="bn mt-1 text-xl font-semibold">{task.promptBn}</p>
            {task.expected && task.kind !== "repeat" ? (
              showAnswer ? (
                <p className="mt-2 flex items-center gap-2 text-good">
                  {task.expected}
                  <button type="button" aria-label="শুনুন" onClick={() => speakLine(task.expected, props.enVoice, props.rate, () => {})}>
                    🔊
                  </button>
                </p>
              ) : (
                <button type="button" className="mt-2 text-sm font-semibold text-brand underline" onClick={() => setShowAnswer(true)}>
                  💡 উত্তর দেখে নিই
                </button>
              )
            ) : null}
          </div>
        ) : task?.kind === "none" && phase === "listening" && !lastBot?.done ? (
          <p className="bn mx-4 mb-4 rounded-xl bg-paper p-3 text-center text-muted">বলুন “OK” বা “yes”, ম্যাডাম চালিয়ে যাবেন।</p>
        ) : null}

        {/* Live mic */}
        <div className="border-t border-line bg-paper/60 px-4 py-3 text-center">
          <p className="flex items-center justify-center gap-2 font-semibold" aria-live="polite">
            {phase === "listening" && props.aiEar && !props.muted && !props.micBlocked && !props.transcribing ? (
              <span className="text-brand">
                <MicLevel level={props.micLevel} />
              </span>
            ) : null}
            {status[phase]}
          </p>
          {phase === "listening" && props.aiEar && !props.muted && !props.micBlocked ? (
            <p className="bn mt-0.5 text-xs text-muted">🤖 AI (Whisper) শুনছে · বলা শেষে একটু থামলে নিজেই পাঠাবে</p>
          ) : null}
          {phase === "listening" && (props.heard || props.interim) ? (
            <p className="mx-auto mt-1 max-w-xl rounded-xl bg-white px-4 py-2 text-lg">
              {props.heard} <span className="text-muted">{props.interim}</span>
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            {phase === "speaking" ? (
              <button type="button" className="btn-ghost" onClick={props.onInterrupt}>
                ✋ থামিয়ে আমি বলি
              </button>
            ) : null}
            {phase === "listening" && props.heard ? (
              <button type="button" className="btn-primary" onClick={props.onSendHeard}>
                ➤ এখনই পাঠাও
              </button>
            ) : null}
            {phase === "listening" && props.aiEar && !props.muted && !props.micBlocked && !props.transcribing ? (
              <button type="button" className="btn-primary" onClick={props.onDoneSpeaking}>
                ➤ বলা শেষ
              </button>
            ) : null}
            {(phase === "listening" || phase === "speaking") && !props.micBlocked ? (
              <button type="button" className={`btn-ghost ${props.banglaTurn ? "border-brand text-brand" : ""}`} onClick={props.onBangla}>
                🙋 {props.banglaTurn ? "ইংরেজিতে ফিরি" : "বাংলায় জিজ্ঞেস"}
              </button>
            ) : null}
            {phase === "listening" && !props.micBlocked ? (
              <button type="button" className="btn-ghost" onClick={props.onMute}>
                {props.muted ? "🎙️ মাইক চালু" : "🔇 মাইক বন্ধ"}
              </button>
            ) : null}
            {phase === "listening" && !props.muted && !props.micBlocked && !props.heard && !props.aiEar ? (
              <button type="button" className="btn-ghost" onClick={props.onListen} title="মাইক কাজ না করলে">
                🔄 আবার শুনুন
              </button>
            ) : null}
            {(phase === "listening" || phase === "speaking") && lastBot ? (
              <>
                <button type="button" className="btn-ghost" onClick={props.onReplay}>
                  🔁 আবার বলুন
                </button>
                <button type="button" className="btn-ghost" onClick={props.onSlower}>
                  🐢 আস্তে
                </button>
              </>
            ) : null}
            <button type="button" className="rounded-full bg-bad px-5 py-2 font-semibold text-white hover:brightness-110" onClick={props.onEnd}>
              ⏹ ক্লাস শেষ
            </button>
          </div>
          {phase === "listening" && !isCheck(cls) ? (
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {QUICK.map(([label, text]) => (
                <button key={label} type="button" className="chip bg-white hover:text-brand" onClick={() => props.onSend(text)}>
                  {label}
                </button>
              ))}
            </div>
          ) : null}
          {!props.hasBanglaVoice && phase === "speaking" ? (
            <p className="bn mt-2 text-xs text-muted">বাংলা অংশ উপরে পড়ে নিন; ইংরেজি অংশ শোনানো হচ্ছে।</p>
          ) : null}
        </div>
      </div>

      {props.error ? <p className="bn rounded-xl bg-bad-soft p-3 text-bad">{props.error}</p> : null}

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (props.typed.trim()) props.onSend(props.typed);
        }}
      >
        <input
          className="min-w-0 flex-1 rounded-xl border border-line bg-white px-3 py-2"
          aria-label="লিখে উত্তর দিন"
          placeholder={props.micBlocked ? "ইংরেজিতে লিখুন (প্রশ্ন থাকলে বাংলায়)…" : "মাইক না ধরলে এখানে লিখুন…"}
          value={props.typed}
          maxLength={500}
          onChange={(e) => props.onTyped(e.target.value)}
          disabled={phase === "thinking" || phase === "connecting"}
        />
        <button type="submit" className="btn-primary" disabled={!props.typed.trim() || phase === "thinking" || phase === "connecting"}>
          পাঠাও
        </button>
      </form>

      <div className="card">
        <button type="button" className="font-semibold" onClick={() => setShowLog((v) => !v)} aria-expanded={showLog}>
          {showLog ? "▾" : "▸"} পুরো ক্লাসের লেখা ({bn(cls.lines.length)})
        </button>
        {showLog ? (
          <ul className="mt-3 max-h-[45vh] space-y-2 overflow-y-auto text-sm">
            {cls.lines.map((l, i) =>
              l.role === "bot" ? (
                <li key={i} className="rounded-xl bg-paper p-2.5">
                  {l.speech.map((p, k) => (
                    <span key={k} className={p.lang === "en" ? "font-semibold" : "bn"}>
                      {p.text}{" "}
                    </span>
                  ))}
                </li>
              ) : (
                <li key={i} className="ml-8 rounded-xl bg-brand-soft p-2.5">
                  {l.check === "correct" ? "✓ " : l.check === "close" ? "≈ " : l.check === "wrong" ? "✗ " : ""}
                  {l.text}
                  {l.corrected ? <span className="block font-semibold text-good">→ {l.corrected}</span> : null}
                </li>
              )
            )}
          </ul>
        ) : null}
      </div>
    </div>
  );
}

// ---------- After the class ----------

function Summary({ cls, info, chapter, onAgain, onNext }: { cls: Class; info: TeacherInfo; chapter?: number; onAgain: () => void; onNext?: () => void }) {
  const { user } = useLearner();
  const { answers, correct } = scoreOf(cls);
  const fixes = cls.lines.filter((l): l is Extract<TeacherLine, { role: "user" }> => l.role === "user" && !!l.corrected);
  const minutes = Math.max(1, Math.round(((cls.endedAt ?? cls.startedAt) - cls.startedAt) / 60000));
  const pct = answers ? Math.round((correct / answers) * 100) : 0;
  const lastBoard = cls.board;
  const day = /^day-(\d+)$/.exec(cls.lesson)?.[1];

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="card text-center">
        <p className="text-5xl" aria-hidden>
          {cls.done ? "🎓" : info.teacher.icon}
        </p>
        <h1 className="mt-2 text-2xl font-bold">{cls.done ? "ক্লাস শেষ, দারুণ করেছেন!" : "ক্লাস থামানো হলো"}</h1>
        <p className="mt-1 text-muted">{cls.title}</p>
        {!cls.done ? (
          <p className="bn mt-1 text-sm text-muted">পুরো ক্লাস হিসেবে গণ্য হতে অন্তত {bn(info.doneAnswers)}টা উত্তর লাগে। আবার শুরু করলে আগের চেয়ে দ্রুত এগোবে।</p>
        ) : null}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="মিনিট" value={bn(minutes)} />
          <Stat label="উত্তর দিয়েছেন" value={bn(answers)} />
          <Stat label="একবারেই ঠিক" value={`${bn(pct)}%`} />
          <Stat label="XP" value={`+${bn(cls.xp)}`} />
        </div>
      </div>

      {lastBoard ? (
        <div className="rounded-xl border-4 border-[#8b5e34] bg-[#1f3b2d] p-4 font-mono text-[#f4f1de]">
          <p className="bn mb-1 text-xs text-[#f4f1de]/60">আজকের বোর্ড</p>
          {lastBoard.split("\n").filter(Boolean).map((line, i) => (
            <p key={i} className={i === 0 ? "font-bold text-sun" : ""}>
              {line}
            </p>
          ))}
        </div>
      ) : null}

      <div className="card">
        <h2 className="font-bold">✏️ যেগুলো ঠিক করে শিখলেন ({bn(fixes.length)})</h2>
        {fixes.length ? (
          <ul className="mt-3 space-y-2">
            {fixes.map((l, i) => (
              <li key={i} className="rounded-xl bg-paper p-3">
                <p className="text-muted line-through decoration-bad/50">{l.text}</p>
                <p className="font-semibold text-good">{l.corrected}</p>
                {l.tip ? <p className="bn text-sm text-ink/80">💡 {l.tip}</p> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="bn mt-2 text-muted">কোনো ভুল সংশোধন লাগেনি। চমৎকার! 👏</p>
        )}
        {fixes.length && user ? (
          <Link href="/mistakes" className="btn-ghost mt-3">
            📕 ভুলের খাতায় জমা হয়েছে, পরে আবার অনুশীলন করুন
          </Link>
        ) : null}
      </div>

      <HarvestCard
        cacheKey={`class-${cls.startedAt}`}
        lines={cls.lines.map((l) =>
          l.role === "user" ? { role: "user" as const, text: l.text, corrected: l.corrected ?? null } : { role: "bot" as const, text: l.text, board: l.board }
        )}
      />

      {cls.notes.length ? (
        <div className="card">
          <h2 className="font-bold">📝 ম্যাডাম নতুন যা খেয়াল করলেন</h2>
          <ul className="mt-2 list-inside list-disc">
            {cls.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
          <p className="bn mt-1 text-sm text-muted">পরের ক্লাসে এগুলো বেশি অনুশীলন করাবেন।</p>
        </div>
      ) : null}

      <div className="card">
        <h2 className="font-bold">এরপর কী করবেন?</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Link href={`/partner${day ? `?day=${day}` : chapter ? `?chapter=${chapter}` : ""}`} className="rounded-xl border border-line p-3 transition hover:border-brand">
            <span className="font-semibold">📞 বন্ধুর সাথে কথা বলে কাজে লাগান</span>
            <span className="bn block text-sm text-muted">আজ যা শিখলেন, পার্টনারের সাথে গল্পে ব্যবহার করুন।</span>
          </Link>
          {day ? (
            <Link href={`/lesson/${day}`} className="rounded-xl border border-line p-3 transition hover:border-brand">
              <span className="font-semibold">📖 পাঠ {bn(Number(day))} খুলুন</span>
              <span className="bn block text-sm text-muted">শব্দ, অনুশীলন আর চেকলিস্ট শেষ করুন।</span>
            </Link>
          ) : (
            <Link href={`/grammar/${cls.lesson.replace(/^g-/, "")}`} className="rounded-xl border border-line p-3 transition hover:border-brand">
              <span className="font-semibold">🧠 এই টপিকের পাঠ আর quiz</span>
              <span className="bn block text-sm text-muted">নিয়মটা লেখায় আর একবার দেখে নিজেকে যাচাই করুন।</span>
            </Link>
          )}
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        {onNext ? (
          <button type="button" className="btn-primary" onClick={onNext}>
            পরের ক্লাস →
          </button>
        ) : null}
        <button type="button" className="btn-ghost" onClick={onAgain}>
          🔁 আবার / অন্য ক্লাস
        </button>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-paper p-3">
      <p className="text-2xl font-bold text-brand">{value}</p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  );
}

// ---------- After a level check ----------

const LADDER = ["Pre-A1", "A1", "A2", "B1", "B2", "C1"] as const;
const LADDER_BN: Record<string, string> = {
  "Pre-A1": "একদম শুরু",
  A1: "শুরুর স্তর",
  A2: "প্রাথমিক",
  B1: "মাঝারি (intermediate)",
  B2: "উচ্চ-মাঝারি",
  C1: "উন্নত (advanced)",
};
const SKILLS: [keyof LevelReport["scores"], string][] = [
  ["grammar", "ব্যাকরণ"],
  ["vocabulary", "শব্দভান্ডার"],
  ["fluency", "সাবলীলতা"],
  ["interaction", "কথোপকথন"],
];

function CheckReport({ cls, onAgain, onRetry }: { cls: Class; onAgain: () => void; onRetry: () => void }) {
  const { answers } = scoreOf(cls);
  const r = cls.report;
  if (!r) {
    return (
      <div className="card mx-auto max-w-xl text-center">
        {answers < 4 ? (
          <>
            <p className="text-4xl" aria-hidden>
              🎯
            </p>
            <p className="mt-2 text-lg font-bold">লেভেল চেক অসম্পূর্ণ</p>
            <p className="bn mt-1 text-muted">লেভেল জানাতে অন্তত ৪টা প্রশ্নের উত্তর লাগে। আবার শুরু করুন, ৫ মিনিটের ব্যাপার।</p>
          </>
        ) : cls.reportError ? (
          <>
            <p className="bn text-bad">{cls.reportError}</p>
            <button type="button" className="btn-primary mt-3" onClick={onRetry}>
              আবার চেষ্টা করুন
            </button>
          </>
        ) : (
          <>
            <p className="text-4xl" aria-hidden>
              📝
            </p>
            <p className="mt-2 text-lg font-bold">ফলাফল তৈরি হচ্ছে…</p>
            <p className="bn mt-1 text-muted">ম্যাডাম আপনার সব উত্তর মিলিয়ে দেখছেন।</p>
            <div className="mx-auto mt-4 h-1.5 w-40 overflow-hidden rounded-full bg-paper">
              <div className="h-full w-1/2 animate-pulse rounded-full bg-violet" />
            </div>
          </>
        )}
        <button type="button" className="btn-ghost mt-4" onClick={onAgain}>
          ফিরে যান
        </button>
      </div>
    );
  }
  const at = LADDER.indexOf(r.level);
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="card text-center">
        <p className="eyebrow">মুখে বলার লেভেল</p>
        <p className="mt-2 text-6xl font-black text-violet">{r.level}</p>
        <p className="bn mt-1 font-semibold">{LADDER_BN[r.level]}</p>
        <ol className="mx-auto mt-4 flex max-w-md gap-1" aria-label="লেভেলের সিঁড়ি">
          {LADDER.map((l, i) => (
            <li key={l} className="flex-1">
              <div className={`h-2 rounded-full ${i <= at ? "bg-violet" : "bg-paper"}`} />
              <p className={`mt-1 text-xs ${i === at ? "font-bold text-violet" : "text-muted"}`}>{l}</p>
            </li>
          ))}
        </ol>
        <p className="bn mx-auto mt-4 max-w-xl text-ink/85">{r.summary}</p>
        <p className="mt-2 text-sm text-muted">
          {bn(r.answers)}টা উত্তর · গড়ে {bn(r.avgWords)}টা শব্দ{cls.xp ? ` · +${bn(cls.xp)} XP` : ""}
        </p>
      </div>

      <div className="card">
        <h2 className="font-bold">দক্ষতা (৫-এর মধ্যে)</h2>
        <ul className="mt-3 space-y-2.5">
          {SKILLS.map(([k, label]) => (
            <li key={k} className="flex items-center gap-3">
              <span className="bn w-28 shrink-0 text-sm">{label}</span>
              <span className="flex flex-1 gap-1" aria-label={`${label}: ${r.scores[k]}/5`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <span key={n} className={`h-2.5 flex-1 rounded-full ${n <= r.scores[k] ? "bg-violet" : "bg-paper"}`} />
                ))}
              </span>
              <span className="w-8 text-right text-sm font-semibold">{bn(r.scores[k])}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card">
          <h2 className="font-bold text-good">👍 যেখানে ভালো</h2>
          <ul className="bn mt-2 list-inside list-disc space-y-1 text-sm">
            {r.strengths.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h2 className="font-bold text-warn">🎯 যেখানে কাজ করবেন</h2>
          <ul className="bn mt-2 list-inside list-disc space-y-1 text-sm">
            {r.improve.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
      </div>

      {r.fixes.length ? (
        <div className="card">
          <h2 className="font-bold">✏️ আপনার বাক্য, আরও ভালোভাবে</h2>
          <ul className="mt-3 space-y-2">
            {r.fixes.map((x) => (
              <li key={x.said} className="rounded-xl bg-paper p-3">
                <p className="text-muted line-through decoration-bad/50">{x.said}</p>
                <p className="font-semibold text-good">{x.better}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {r.next ? (
        <p className="card bn border-brand/30 bg-brand-soft">
          <b>পরের সপ্তাহের জন্য:</b> {r.next}
        </p>
      ) : null}

      {r.plan?.length ? (
        <div className="card">
          <WeeklyPlan items={r.plan} />
        </div>
      ) : null}

      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/dashboard" className="btn-primary">
          📊 অগ্রগতি দেখুন
        </Link>
        <button type="button" className="btn-ghost" onClick={onAgain}>
          ক্লাসে ফিরে যান
        </button>
      </div>
    </div>
  );
}
