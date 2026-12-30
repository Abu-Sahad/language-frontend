"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { forgetTeacherNote, getTeacherLessons, teacherAssess, teacherEnd, teacherTalk, transcribeSpeech } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { celebrate } from "@/lib/celebrate";
import { talkLevel } from "@/lib/levelProgress";
import { logBrowserSpeech, markSpan, newSpan } from "@/lib/listen";
import { useRecorder } from "@/lib/recorder";
import type { LevelReport, TeacherBot, TeacherInfo, TeacherLine, TeacherStage, TeacherTask, User } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { pickBanglaVoice, pickVoice, speakLine, speakParts, useBanglaVoices, useVoices } from "@/lib/voices";
import { MicLevel, useWhisper } from "./AiPronounce";
import { Bar } from "./Bar";
import { Switch, Waves } from "./Controls";
import { useLevels } from "./CourseProvider";
import { Figures } from "./Figures";
import { HarvestCard } from "./HarvestCard";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";
import { PageHeader } from "./PageHeader";
import { getRecognition, type Recognition } from "./SpeechCheck";
import { Avatar, Dots, Fixes, Fold, Marks, Problem, Setting, TwoLists, type TalkPhase as Phase } from "./talk/parts";
import { WeeklyPlan } from "./WeeklyPlan";

// A live one-to-one class with an AI teacher. She explains in Bangla, writes
// on a board, gives one small speaking task at a time and checks each answer;
// the learner answers by voice (or typing), and can ask in Bangla any time.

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
const STAGE_BN: Record<TeacherStage, string> = { warmup: "শুরু", teach: "বোঝা", practice: "অনুশীলন", talk: "বলা", wrap: "শেষ" };
const STAGE_ORDER: TeacherStage[] = ["warmup", "teach", "practice", "talk", "wrap"];
const TASK_BN: Record<TeacherTask["kind"], string> = {
  repeat: "শুনে বলুন",
  translate: "ইংরেজিতে বলুন",
  answer: "উত্তর দিন",
  free: "নিজের মতো বলুন",
  none: "",
};
const QUICK = [
  ["বুঝিনি", "বুঝিনি, আরেকটু সহজ করে বাংলায় বুঝিয়ে বলুন।"],
  ["আরেকটা উদাহরণ", "আরেকটা উদাহরণ দিন, প্লিজ।"],
  ["কেন এমন হয়?", "এটা কেন এমন হয়, বাংলায় বলবেন?"],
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
        setError("মাইকের অনুমতি নেই। ঠিকানার পাশের তালা চিহ্ন থেকে Microphone চালু করুন, নয়তো নিচে লিখে উত্তর দিন।");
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

  if (loadError && !info) return <Problem>{loadError}</Problem>;
  if (!info || !lessonInfo) return <div className="h-64 animate-pulse rounded-2xl bg-paper" aria-busy="true" />;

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
  const noteList = info.notes ?? guestNotes.map((note) => ({ id: null as number | null, note }));
  const check = lessonInfo.id === CHECK_ID;

  return (
    <div>
      <PageHeader path="/teacher" title="শিক্ষকের ক্লাস" intro={<p>{info.teacher.name} ম্যাডাম বাংলায় নিয়মটা বোঝাবেন, বোর্ডে লিখবেন, তারপর একটা একটা করে আপনাকে দিয়ে বলাবেন। ভুল হলে সাথে সাথে ঠিক করে দেবেন। দিনে ১৫ মিনিট।</p>} />

      <div className="space-y-4 not-empty:mb-8">
        {!info.ai ? <Problem>AI এখন বন্ধ, তাই ক্লাস শুরু করা যাচ্ছে না। একটু পরে আবার আসুন।</Problem> : null}
        {unfinished ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-soft p-4">
            <p>
              <b>{cls.title}</b> ক্লাসটা মাঝপথে থেমে গিয়েছিল। {bn(scoreOf(cls).answers)}টা উত্তর দিয়েছিলেন।
            </p>
            <div className="flex gap-2">
              <button type="button" className="btn-primary" onClick={resumeClass} disabled={!info.ai}>
                সেখান থেকে চালাই
              </button>
              <button type="button" className="btn-ghost" onClick={() => newClass()}>
                নতুন ক্লাস
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="grid items-start gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section id="class" className="rounded-2xl border-[1.5px] border-edge p-6 text-center lg:sticky lg:top-32 lg:order-last" aria-label="ক্লাস">
          <Avatar name={info.teacher.name} className="mx-auto size-24 text-5xl" />
          <p className="mt-3 text-sm text-muted">
            {check ? "৫ মিনিট" : `${picked ? "আপনার বাছাই" : user?.path.class?.id === lessonInfo.id ? "আজকের ক্লাস" : "ক্লাস"}${"chapter" in lessonInfo ? `, অধ্যায় ${bn(lessonInfo.chapter)}` : ""}`}
          </p>
          <h2 className="text-2xl">{lessonInfo.title}</h2>
          <p className="leading-snug">{lessonInfo.titleBn}</p>
          {doneSet.has(lessonInfo.id) ? (
            <p className="mt-1 inline-flex items-center gap-1 text-sm font-bold text-good">
              <Icon name="check" className="size-4" />
              আগে করেছেন
            </p>
          ) : null}
          <button type="button" className="btn-primary mt-4 w-full py-3 text-lg" onClick={() => void startClass()} disabled={!info.ai}>
            <Icon name={check ? "target" : "board"} />
            {check ? "লেভেল মাপা শুরু করি" : "ক্লাস শুরু করি"}
          </button>
          {error ? (
            <div className="mt-3 text-left">
              <Problem>{error}</Problem>
            </div>
          ) : null}
          <ul className="mt-5 space-y-2 text-left text-sm">
            {[
              "হেডফোন থাকলে লাগিয়ে নিন। ম্যাডাম থামলেই মাইক চালু হবে।",
              "না বুঝলে বাংলায় জিজ্ঞেস করুন।",
              "ভুল করলে সমস্যা নেই, ক্লাসটা অনুশীলনের জন্যই।",
              ...(!bnVoice ? ["এই ব্রাউজারে বাংলা কণ্ঠ নেই, বাংলা কথাগুলো লেখায় দেখাবে। Edge-এ শোনাও যায়।"] : []),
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
          <LessonPicker classes={classes} current={lessonInfo.id} here={user?.path.chapter ?? null} done={doneSet} onPick={setPicked} />

          <section className="rounded-2xl bg-soft p-5" aria-labelledby="check-h">
            <h2 id="check-h" className="text-xl">
              মুখে বলার লেভেল মাপুন
            </h2>
            <p className="mt-1">ম্যাডাম সহজ থেকে কঠিন {bn(info.check.questions)}টা প্রশ্ন করবেন, পাঁচ মিনিট লাগবে। শেষে জানবেন আপনি কোন লেভেলে, কোথায় ভালো আর কোথায় কাজ বাকি। সপ্তাহে একবার দিন।</p>
            <button
              type="button"
              className="btn-ghost mt-3"
              onClick={() => {
                setPicked(CHECK_ID);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              <Icon name="target" />
              লেভেল মাপব
            </button>
          </section>

          <div>
            <Fold title={`ম্যাডাম যা খেয়াল করেছেন${noteList.length ? ` (${bn(noteList.length)})` : ""}`}>
              {noteList.length ? (
                <ul className="border-t-[1.5px] border-line">
                  {noteList.map((n, i) => (
                    <li key={n.id ?? i} className="flex items-center justify-between gap-3 border-b-[1.5px] border-line py-1.5">
                      {n.note}
                      <button type="button" aria-label={`মুছুন: ${n.note}`} className="rounded-lg p-1.5 text-muted hover:text-bad" onClick={() => void forget(n.id, n.note)}>
                        <Icon name="close" className="size-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>এখনো কিছু না। যেখানে বারবার আটকান, ম্যাডাম মনে রাখবেন আর পরের ক্লাসে সেগুলো বেশি করাবেন।</p>
              )}
              {notes.length && !user ? <p className="mt-2 text-sm text-muted">নাম না দিলে এগুলো শুধু এই ব্রাউজারে থাকে।</p> : null}
            </Fold>

            <Fold title="গতি, লেভেল আর কণ্ঠ">
              <div className="grid gap-5 sm:grid-cols-2">
                <Setting label="ইংরেজি কত দ্রুত বলবেন">
                  <select className="field" value={settings.rate} onChange={(e) => setSettings((s) => ({ ...s, rate: Number(e.target.value) }))}>
                    <option value={0.7}>খুব ধীরে</option>
                    <option value={0.85}>ধীরে</option>
                    <option value={1}>স্বাভাবিক</option>
                  </select>
                </Setting>
                <Setting label="আমার লেভেল">
                  <select className="field" value={settings.level} onChange={(e) => setSettings((s) => ({ ...s, level: Number(e.target.value) }))}>
                    <option value={-1}>নিজে থেকে ({LEVEL_NAMES[autoLevel]})</option>
                    {LEVEL_NAMES.map((n, i) => (
                      <option key={n} value={i}>
                        {n}
                      </option>
                    ))}
                  </select>
                </Setting>
                <Setting label="চুপ করার কতক্ষণ পর উত্তর যাবে">
                  <select className="field" value={settings.pause} onChange={(e) => setSettings((s) => ({ ...s, pause: Number(e.target.value) }))}>
                    <option value={1500}>দ্রুত</option>
                    <option value={2200}>স্বাভাবিক</option>
                    <option value={3200}>ধীরে (ভেবে ভেবে বলি)</option>
                  </select>
                </Setting>
                <Setting label="কোন উচ্চারণ ধরে শুনবে">
                  <select className="field" value={settings.accent} onChange={(e) => setSettings((s) => ({ ...s, accent: e.target.value }))}>
                    <option value="en-IN">দক্ষিণ এশীয় ইংরেজি (আপনার জন্য ভালো)</option>
                    <option value="en-US">আমেরিকান</option>
                    <option value="en-GB">ব্রিটিশ</option>
                  </select>
                </Setting>
                <Setting label="ইংরেজি কণ্ঠ">
                  <select className="field min-w-0 flex-1" value={enVoice?.voiceURI ?? ""} onChange={(e) => setSettings((s) => ({ ...s, voices: { ...s.voices, en: e.target.value } }))}>
                    {enVoices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                  <button type="button" className="btn-ghost shrink-0 px-3" aria-label="ইংরেজি কণ্ঠটা শুনি" onClick={() => speakLine("Hello! Let's start our class.", enVoice, settings.rate, () => {})}>
                    <Icon name="speaker" />
                  </button>
                </Setting>
                {bnVoices.length ? (
                  <Setting label="বাংলা কণ্ঠ">
                    <select className="field min-w-0 flex-1" value={bnVoice?.voiceURI ?? ""} disabled={!settings.speakBangla} onChange={(e) => setSettings((s) => ({ ...s, voices: { ...s.voices, bn: e.target.value } }))}>
                      {bnVoices.map((v) => (
                        <option key={v.voiceURI} value={v.voiceURI}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                    <button type="button" className="btn-ghost shrink-0 px-3" aria-label="বাংলা কণ্ঠটা শুনি" onClick={() => speakLine("চলুন, আজকের ক্লাস শুরু করি।", bnVoice, 1, () => {})} disabled={!bnVoice}>
                      <Icon name="speaker" />
                    </button>
                  </Setting>
                ) : null}
                {canAiEar ? (
                  <Setting label="কে শুনবে আপনার কথা">
                    <select className="field" value={settings.ear ?? "auto"} onChange={(e) => setSettings((s) => ({ ...s, ear: e.target.value as Settings["ear"] }))}>
                      <option value="auto">নিজে থেকে বেছে নিক</option>
                      <option value="ai">AI: বাংলাদেশি উচ্চারণ ভালো বোঝে</option>
                      <option value="browser">ব্রাউজার: দ্রুত, সাথে সাথে লেখা দেখায়</option>
                    </select>
                  </Setting>
                ) : null}
                <Switch on={settings.speakBangla} onChange={(speakBangla) => setSettings((s) => ({ ...s, speakBangla }))}>
                  বাংলা কথাও পড়ে শোনাবেন
                </Switch>
                <Switch on={settings.handsFree} onChange={(handsFree) => setSettings((s) => ({ ...s, handsFree }))}>
                  ম্যাডাম থামলেই মাইক চালু হবে
                </Switch>
              </div>
            </Fold>
          </div>
        </div>
      </div>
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
  const titles = new Map(useLevels().flatMap((l) => l.chapters).map((c) => [c.n, c.titleBn]));
  const chapters = [...new Set(classes.map((c) => c.chapter))];
  const [picked, setPicked] = useState<number | null>(null);
  // The chapter of the class shown above, until the learner looks into another one.
  const chapter = picked ?? classes.find((c) => c.id === current)?.chapter ?? here ?? chapters[0];
  const list = classes.filter((c) => c.chapter === chapter);
  return (
    <section aria-labelledby="pick-h">
      <h2 id="pick-h" className="text-2xl">
        কোন ক্লাস করবেন?
      </h2>
      <select aria-label="অধ্যায়" className="field mt-3" value={chapter} onChange={(e) => setPicked(Number(e.target.value))}>
        {chapters.map((n) => (
          <option key={n} value={n}>
            Chapter {n}
            {titles.has(n) ? `: ${titles.get(n)}` : ""}
            {n === here ? " (এখন এখানে)" : ""}
          </option>
        ))}
      </select>
      <ul className="mt-4 border-t-[1.5px] border-line">
        {list.map((l) => {
          const on = l.id === current;
          return (
            <li key={l.id} className="border-b-[1.5px] border-line last:border-transparent">
              <button
                type="button"
                onClick={() => {
                  onPick(l.id);
                  if (window.innerWidth < 1024) window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                aria-pressed={on}
                className={`flex w-full items-center gap-3 px-3 py-2.5 text-left leading-snug transition-colors ${on ? "bg-flag" : "hover:bg-soft"}`}
              >
                <Icon name={l.id.startsWith("g-") ? "blocks" : "book"} className={`size-6 ${on ? "" : "text-deep"}`} />
                <span className="min-w-0 flex-1">
                  <b className="block">{l.title}</b>
                  <span className="text-sm">{l.titleBn}</span>
                </span>
                {done.has(l.id) ? <Icon name="check" className="text-good" /> : null}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The teacher's board: the rule on the first line, then her examples. */
function Board({ text }: { text: string }) {
  return (
    <div className="min-h-28 bg-ink px-5 py-4 text-lg text-white">
      {text ? (
        text
          .split("\n")
          .filter(Boolean)
          .map((line, i) => (
            <p key={line + i} className={`animate-fade ${i === 0 ? "text-2xl leading-snug font-bold text-flag" : "mt-1"}`}>
              {line}
            </p>
          ))
      ) : (
        <p className="text-white/60">নিয়মটা এখানে লেখা হবে।</p>
      )}
    </div>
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
  const [seenTask, setSeenTask] = useState(lastBot?.task.expected);
  // A new task hides the answer again.
  if (lastBot?.task.expected !== seenTask) {
    setSeenTask(lastBot?.task.expected);
    setShowAnswer(false);
  }
  const stageAt = STAGE_ORDER.indexOf(cls.stage);
  const task = lastBot?.task;

  const canHear = !props.muted && !props.micBlocked;
  const status: Record<Phase, string> = {
    idle: "",
    ended: "",
    connecting: "ক্লাসে ঢুকছি…",
    speaking: "ম্যাডাম বলছেন",
    thinking: "ম্যাডাম ভাবছেন…",
    listening: props.muted ? "মাইক বন্ধ আছে" : props.micBlocked ? "নিচে লিখে উত্তর দিন" : props.transcribing ? "আপনার কথা লেখা হচ্ছে…" : props.banglaTurn ? "বাংলায় জিজ্ঞেস করুন" : "এবার আপনি ইংরেজিতে বলুন",
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="overflow-hidden rounded-2xl border-[1.5px] border-edge" aria-label="ক্লাস চলছে">
        <div className="flex items-center justify-between gap-3 border-b-[1.5px] border-line bg-flag px-4 py-2 font-bold">
          <span className="min-w-0 truncate">{cls.title}</span>
          <span className="flex shrink-0 gap-3">
            {isCheck(cls) ? `${bn(answers)}টা উত্তর` : answers ? `${bn(correct)}/${bn(answers)} ঠিক` : null}
            <span className="tabular-nums">{formatTime(props.elapsed)}</span>
          </span>
        </div>
        {isCheck(cls) ? (
          <div className="space-y-3 border-b-[1.5px] border-line p-4">
            <div className="flex items-center gap-3 text-sm">
              <Bar value={answers / info.check.questions} label="কয়টা প্রশ্ন হলো" fill="bg-flag" className="h-3 flex-1" />
              প্রশ্ন {bn(Math.min(info.check.questions, answers + 1))}/{bn(info.check.questions)}
            </div>
            <p>যতটা পারেন লম্বা করে, নিজের মতো বলুন। মাঝখানে কিছু ঠিক করা হবে না, শেষে পুরো রিপোর্ট পাবেন।</p>
          </div>
        ) : (
          <>
            <ol className="flex border-b-[1.5px] border-line text-center text-sm font-bold" aria-label="ক্লাসের ধাপ">
              {STAGE_ORDER.map((s, i) => (
                <li key={s} aria-current={i === stageAt ? "step" : undefined} className={`flex-1 border-line pt-1 pb-1.5 not-first:border-l-[1.5px] ${i < stageAt ? "bg-soft" : i === stageAt ? "bg-flag" : "text-muted"}`}>
                  {STAGE_BN[s]}
                </li>
              ))}
            </ol>
            <Board text={cls.board} />
          </>
        )}

        <div className="flex items-start gap-3 px-4 py-4">
          <Avatar name={info.teacher.name} className="size-12 text-xl" />
          <div className="min-w-0 flex-1 space-y-1 pt-1.5" aria-live="polite">
            {phase === "connecting" || phase === "thinking" ? (
              <Dots />
            ) : (
              lastBot?.speech.map((p, i) => {
                const now = props.speakingPart === i;
                return p.lang === "en" ? (
                  <p key={i} className="flex items-center gap-1 text-xl font-bold">
                    <span className={now ? "hl" : ""}>{p.text}</span>
                    <button type="button" aria-label="আবার শুনুন" className="rounded-lg p-1.5 text-brand hover:bg-paper" onClick={() => speakLine(p.text, props.enVoice, props.rate, () => {})}>
                      <Icon name="speaker" />
                    </button>
                  </p>
                ) : (
                  <p key={i} className={now ? "bg-soft" : ""}>
                    {p.text}
                  </p>
                );
              })
            )}
          </div>
        </div>

        {judged ? (
          <div className="animate-rise px-4 pb-4">
            <p className={`flex items-center gap-2 text-lg font-bold ${judged.check === "correct" ? "text-good" : judged.check === "close" ? "" : "text-bad"}`}>
              <Icon name={judged.check === "correct" ? "check" : judged.check === "close" ? "repeat" : "close"} />
              {judged.check === "correct" ? "একদম ঠিক" : judged.check === "close" ? "প্রায় হয়েছে" : "আরেকটু ঠিক করতে হবে"}
            </p>
            <p className={judged.corrected ? "text-muted line-through decoration-bad decoration-2" : "text-muted"}>{judged.text}</p>
            {judged.corrected ? <p className="text-lg font-bold text-good">{judged.corrected}</p> : null}
            {judged.tip ? <p>{judged.tip}</p> : null}
          </div>
        ) : null}

        {task && task.kind !== "none" && phase !== "connecting" ? (
          <div className="border-t-[1.5px] border-line bg-soft px-4 pt-3 pb-4">
            <p className="flag">{TASK_BN[task.kind]}</p>
            <p className="mt-1.5 text-xl leading-snug font-bold">{task.promptBn}</p>
            {task.expected && task.kind !== "repeat" ? (
              showAnswer ? (
                <p className="mt-2 flex animate-rise items-center gap-1 text-lg font-bold text-good">
                  {task.expected}
                  <button type="button" aria-label="শুনুন" className="rounded-lg p-1.5 hover:bg-white" onClick={() => speakLine(task.expected, props.enVoice, props.rate, () => {})}>
                    <Icon name="speaker" />
                  </button>
                </p>
              ) : (
                <button type="button" className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-brand hover:underline" onClick={() => setShowAnswer(true)}>
                  <Icon name="eye" className="size-4" />
                  উত্তরটা দেখে নিই
                </button>
              )
            ) : null}
          </div>
        ) : task?.kind === "none" && phase === "listening" && !lastBot?.done ? (
          <p className="border-t-[1.5px] border-line bg-soft px-4 py-3">“OK” বা “yes” বললেই ম্যাডাম এগিয়ে যাবেন।</p>
        ) : null}

        <div className="border-t-[1.5px] border-line p-4 text-center">
          <p className="flex items-center justify-center gap-2.5 text-xl font-bold" aria-live="polite">
            {phase === "speaking" ? <Waves /> : phase === "listening" && canHear && !props.transcribing ? props.aiEar ? <MicLevel level={props.micLevel} /> : <Icon name="mic" className="animate-pulse" /> : null}
            {status[phase]}
          </p>
          {phase === "listening" && (props.heard || props.interim) ? (
            <p className="ruled mx-auto mt-2 max-w-xl px-4 text-xl font-bold">
              {props.heard} <span className="text-muted">{props.interim}</span>
            </p>
          ) : phase === "listening" && props.aiEar && canHear ? (
            <p className="text-sm text-muted">বলা শেষে একটু থামুন, নিজে থেকেই চলে যাবে।</p>
          ) : null}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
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
            {(phase === "listening" || phase === "speaking") && !props.micBlocked ? (
              <button type="button" className="btn-ghost" onClick={props.onBangla} aria-pressed={props.banglaTurn}>
                <Icon name="help" />
                {props.banglaTurn ? "ইংরেজিতে ফিরি" : "বাংলায় জিজ্ঞেস করি"}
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
              <>
                <button type="button" className="btn-ghost" onClick={props.onReplay}>
                  <Icon name="repeat" />
                  আবার শুনি
                </button>
                <button type="button" className="btn-ghost" onClick={props.onSlower}>
                  আরও ধীরে
                </button>
              </>
            ) : null}
            <button type="button" className="btn-bad" onClick={props.onEnd}>
              <Icon name="stop" />
              ক্লাস শেষ করি
            </button>
          </div>
          {phase === "listening" && !isCheck(cls) ? (
            <div className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-1">
              {QUICK.map(([label, text]) => (
                <button key={label} type="button" className="font-bold text-brand hover:underline" onClick={() => props.onSend(text)}>
                  {label}
                </button>
              ))}
            </div>
          ) : null}
          {!props.hasBanglaVoice && phase === "speaking" ? <p className="mt-2 text-sm text-muted">বাংলাটা ওপরে পড়ে নিন, ইংরেজিটা শোনানো হচ্ছে।</p> : null}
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
            aria-label="লিখে উত্তর দিন"
            placeholder={props.micBlocked ? "ইংরেজিতে লিখুন, প্রশ্ন থাকলে বাংলায়" : "মাইক না ধরলে এখানে লিখুন"}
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

      {props.error ? <Problem>{props.error}</Problem> : null}

      <Fold title={`পুরো ক্লাসের লেখা (${bn(cls.lines.length)})`}>
        <ul className="thin-scrollbar max-h-[45vh] space-y-3 overflow-y-auto">
          {cls.lines.map((l, i) =>
            l.role === "bot" ? (
              <li key={i} className="max-w-[85%] rounded-2xl rounded-tl-sm bg-paper px-4 py-2">
                {l.speech.map((p, k) => (
                  <span key={k} className={p.lang === "en" ? "font-bold" : ""}>
                    {p.text}{" "}
                  </span>
                ))}
              </li>
            ) : (
              <li key={i} className="ml-auto w-fit max-w-[85%] text-right">
                <p className="ml-auto w-fit rounded-2xl rounded-br-sm bg-ink px-4 pt-1.5 pb-2 text-left text-white">{l.text}</p>
                {l.corrected ? <p className="mt-0.5 font-bold text-good">{l.corrected}</p> : null}
              </li>
            )
          )}
        </ul>
      </Fold>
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
  const day = /^day-(\d+)$/.exec(cls.lesson)?.[1];
  const more = [
    { href: `/partner${day ? `?day=${day}` : chapter ? `?chapter=${chapter}` : ""}`, icon: "phone" as const, title: "এটাই পার্টনারের সাথে কথায় লাগান", body: "আজ যা শিখলেন, গল্পে ব্যবহার করুন।" },
    day
      ? { href: `/lesson/${day}`, icon: "book" as const, title: `পাঠ ${bn(Number(day))} খুলুন`, body: "শব্দ আর অনুশীলন শেষ করুন।" }
      : { href: `/grammar/${cls.lesson.replace(/^g-/, "")}`, icon: "blocks" as const, title: "এই নিয়মের পাঠ", body: "লেখায় আরেকবার দেখে নিজেকে যাচাই করুন।" },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <header>
        <h1 className="page-title">
          <span className="mark">{cls.done ? "ক্লাস শেষ" : "ক্লাস থামল"}</span>
        </h1>
        <p className="mt-3 text-lg">
          <b>{cls.title}</b>
          {cls.done ? "। দারুণ করেছেন।" : `। ক্লাসটা পুরো হতে অন্তত ${bn(info.doneAnswers)}টা উত্তর লাগে।`}
        </p>
      </header>
      <Figures
        label="ক্লাসের হিসাব"
        cols="grid-cols-2 sm:grid-cols-4"
        items={[
          { label: "মিনিট", value: bn(minutes) },
          { label: "উত্তর", value: bn(answers) },
          { label: "একবারেই ঠিক", value: `${bn(pct)}%` },
          { label: "XP", value: bn(cls.xp) },
        ]}
      />

      {cls.board ? (
        <section>
          <h2 className="mb-3 text-xl">আজকের বোর্ড</h2>
          <div className="overflow-hidden rounded-2xl">
            <Board text={cls.board} />
          </div>
        </section>
      ) : null}

      {fixes.length ? (
        <section>
          <h2 className="text-xl">{bn(fixes.length)}টা বাক্য ঠিক করে শিখলেন</h2>
          <Fixes items={fixes.map((l) => ({ said: l.text, better: l.corrected, tips: l.tip ? [l.tip] : [] }))} />
          {user ? (
            <p className="mt-3">
              সব জমা আছে{" "}
              <Link href="/mistakes" className="link font-bold">
                ভুলের খাতায়
              </Link>
              ।
            </p>
          ) : null}
        </section>
      ) : null}

      <HarvestCard
        cacheKey={`class-${cls.startedAt}`}
        lines={cls.lines.map((l) =>
          l.role === "user" ? { role: "user" as const, text: l.text, corrected: l.corrected ?? null } : { role: "bot" as const, text: l.text, board: l.board }
        )}
      />

      {cls.notes.length ? (
        <section>
          <h2 className="text-xl">ম্যাডাম যা খেয়াল করলেন</h2>
          <ul className="mt-2 border-t-[1.5px] border-line">
            {cls.notes.map((n) => (
              <li key={n} className="border-b-[1.5px] border-line py-1.5">
                {n}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-muted">পরের ক্লাসে এগুলো বেশি করাবেন।</p>
        </section>
      ) : null}

      <section>
        <h2 className="text-xl">এরপর</h2>
        <ul className="mt-2 border-t-[1.5px] border-line">
          {more.map((m) => (
            <li key={m.href} className="border-b-[1.5px] border-line last:border-transparent">
              <Link href={m.href} className="group flex items-center gap-3 px-1 py-3 transition-colors hover:bg-soft">
                <Icon name={m.icon} className="size-6 text-deep" />
                <span className="min-w-0 flex-1 leading-snug">
                  <b className="block">{m.title}</b>
                  <span className="text-sm">{m.body}</span>
                </span>
                <Icon name="right" className="text-muted transition group-hover:translate-x-1" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap gap-2.5">
        {onNext ? (
          <button type="button" className="btn-primary" onClick={onNext}>
            পরের ক্লাস
            <Icon name="arrow-right" />
          </button>
        ) : null}
        <button type="button" className="btn-ghost" onClick={onAgain}>
          আবার বা অন্য ক্লাস
        </button>
      </div>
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
  if (!r)
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <h1 className="page-title">
          <span className="mark">{answers < 4 ? "মাপা শেষ হয়নি" : cls.reportError ? "ফল আনা গেল না" : "ফল তৈরি হচ্ছে"}</span>
        </h1>
        {answers < 4 ? (
          <p>লেভেল বলতে অন্তত চারটা উত্তর লাগে। আরেকবার শুরু করুন, পাঁচ মিনিটের ব্যাপার।</p>
        ) : cls.reportError ? (
          <Problem>{cls.reportError}</Problem>
        ) : (
          <p className="flex items-center gap-3">
            <Dots /> ম্যাডাম আপনার সব উত্তর মিলিয়ে দেখছেন।
          </p>
        )}
        <div className="flex gap-2.5">
          {answers >= 4 && cls.reportError ? (
            <button type="button" className="btn-primary" onClick={onRetry}>
              আবার চেষ্টা করি
            </button>
          ) : null}
          <button type="button" className="btn-ghost" onClick={onAgain}>
            ফিরে যাই
          </button>
        </div>
      </div>
    );
  const at = LADDER.indexOf(r.level);
  return (
    <div className="mx-auto max-w-3xl space-y-10" data-l={[0, 1, 2, 4, 5, 6][at]}>
      <header>
        <p className="font-bold">মুখে বলার লেভেল</p>
        <h1 className="mt-1 text-7xl leading-none font-extrabold">
          <span className="hl hl-draw px-1">{r.level}</span>
        </h1>
        <p className="mt-3 text-xl font-bold">{LADDER_BN[r.level]}</p>
        <ol className="mt-5 flex max-w-lg gap-1.5" aria-label="লেভেলের সিঁড়ি">
          {LADDER.map((l, i) => (
            <li key={l} aria-current={i === at ? "step" : undefined} className="flex-1 text-center text-sm">
              <span className={`block h-3 rounded-sm border-[1.5px] border-edge ${i <= at ? "bg-flag" : "bg-white"}`} />
              <span className={i === at ? "font-bold" : "text-muted"}>{l}</span>
            </li>
          ))}
        </ol>
        <p className="mt-5 text-lg">{r.summary}</p>
        <p className="mt-1 text-sm text-muted">
          {bn(r.answers)}টা উত্তর, গড়ে {bn(r.avgWords)}টা শব্দ{cls.xp ? `, ${bn(cls.xp)} XP` : ""}
        </p>
      </header>

      <section>
        <h2 className="mb-3 text-xl">পাঁচের মধ্যে</h2>
        <Marks items={SKILLS.map(([k, label]) => ({ label, value: r.scores[k] }))} />
      </section>
      <TwoLists good={r.strengths} next={r.improve} />
      {r.fixes.length ? (
        <section>
          <h2 className="text-xl">আপনার বাক্য, আরও ভালো করে</h2>
          <Fixes items={r.fixes} />
        </section>
      ) : null}
      {r.next ? (
        <p className="rounded-2xl bg-soft p-5">
          <b className="block">পরের সপ্তাহে</b>
          {r.next}
        </p>
      ) : null}
      {r.plan?.length ? <WeeklyPlan items={r.plan} /> : null}

      <div className="flex flex-wrap gap-2.5">
        <Link href="/dashboard" className="btn-primary">
          আমার খাতায় দেখি
        </Link>
        <button type="button" className="btn-ghost" onClick={onAgain}>
          ক্লাসে ফিরি
        </button>
      </div>
    </div>
  );
}
