"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  chatHelp,
  clearChatHistory,
  getChatHistory,
  getChatTopics,
  saveWord,
  sendChat,
  type ChatHelp,
} from "@/lib/api";
import type { ChatMessage, ChatMode, ChatTopic } from "@/lib/types";
import { useLearner } from "./LearnerProvider";
import { speak, SpeakButton, stopSpeaking } from "./SpeakButton";
import { useStoredState } from "@/lib/useStoredState";
import { getRecognition, type Recognition } from "./SpeechCheck";
import { logBrowserSpeech, useListen } from "@/lib/listen";

const noop = () => () => {};
const bn = (n: number) => n.toLocaleString("bn-BD");
const GUEST_KEY = (topic: string) => `english45.chat.${topic}`;
const PREFS_KEY = "english45.chatPrefs";

type Prefs = { mode: ChatMode; showBn: boolean; autoSpeak: boolean };
function readPrefs(): Prefs {
  try {
    return {
      mode: "ai",
      showBn: true,
      autoSpeak: false,
      ...JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}"),
    };
  } catch {
    return { mode: "ai", showBn: true, autoSpeak: false };
  }
}

/** Topic list, or the chat room when ?topic= names one. */
export function ChatBot() {
  const params = useSearchParams();
  const topicId = params.get("topic");
  const scenario = params.get("scenario")?.slice(0, 150) || null;
  const [data, setData] = useState<{ ai: boolean; topics: ChatTopic[] } | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getChatTopics().then(setData, (e: Error) => setError(e.message));
  }, []);

  if (error) return <p className="card text-bad">{error}</p>;
  if (!data)
    return <div className="card h-96 animate-pulse" aria-busy="true" />;

  const topic = data.topics.find((t) => t.id === topicId);
  return topic ? (
    <ChatRoom key={topic.id + (scenario ?? "")} topic={topic} ai={data.ai} scenario={topic.aiOnly ? scenario : null} />
  ) : (
    <TopicPicker topics={data.topics} ai={data.ai} />
  );
}

// ---------- Topic picker ----------

const SCENARIOS: [string, string][] = [
  ["🏦", "Opening a bank account"],
  ["🏖️", "Asking my boss for a day off"],
  ["✈️", "At the airport immigration desk abroad"],
  ["🏨", "Booking a hotel room on the phone"],
  ["📱", "Calling customer care about a broken phone"],
  ["🧳", "Helping a foreign tourist find a place in Dhaka"],
  ["💼", "A job interview for a sales job"],
  ["🏠", "Talking to a landlord about renting a flat"],
  ["🍽️", "Ordering food and asking about the bill"],
  ["🎓", "Talking to a teacher about my child's results"],
];
const SCENARIO_BN: Record<string, string> = {
  "Opening a bank account": "ব্যাংকে অ্যাকাউন্ট খোলা",
  "Asking my boss for a day off": "বসের কাছে ছুটি চাওয়া",
  "At the airport immigration desk abroad": "বিদেশের এয়ারপোর্টে ইমিগ্রেশন",
  "Booking a hotel room on the phone": "ফোনে হোটেল বুকিং",
  "Calling customer care about a broken phone": "নষ্ট ফোন নিয়ে কাস্টমার কেয়ারে কল",
  "Helping a foreign tourist find a place in Dhaka": "বিদেশি পর্যটককে ঢাকায় পথ দেখানো",
  "A job interview for a sales job": "সেলসের চাকরির ইন্টারভিউ",
  "Talking to a landlord about renting a flat": "বাড়িওয়ালার সাথে বাসা ভাড়া",
  "Ordering food and asking about the bill": "খাবার অর্ডার আর বিল",
  "Talking to a teacher about my child's results": "শিক্ষকের সাথে সন্তানের রেজাল্ট নিয়ে কথা",
};
const LEVELS = ["সব", "A1", "A2", "B1"] as const;

function TopicPicker({ topics, ai }: { topics: ChatTopic[]; ai: boolean }) {
  const { user } = useLearner();
  const router = useRouter();
  const [level, setLevel] = useState<(typeof LEVELS)[number]>("সব");
  const [own, setOwn] = useState("");
  const guided = topics.filter((t) => !t.aiOnly);
  const shown = level === "সব" ? guided : guided.filter((t) => t.level.includes(level));
  const roleplay = (sc: string) => router.push(`/chat?topic=free&scenario=${encodeURIComponent(sc)}`);

  return (
    <div className="space-y-8">
      <header className="hero">
        <p className="eyebrow">💬 চ্যাটবট</p>
        <h1 className="page-title mt-2">বটের সাথে ইংরেজিতে কথা বলুন 💬</h1>
        <p className="bn mt-2 max-w-3xl text-lg text-white/85">
          লজ্জা নেই, ভয় নেই — যত খুশি ভুল করুন। বট উত্তর দেবে, ভুল হলে বাংলায় বুঝিয়ে দেবে। বটের যেকোনো শব্দে চাপ দিলে মানে দেখাবে, আর
          এক চাপে রিভিশনে সেভ করা যাবে।
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {ai ? (
            <Link href="/chat?topic=free" className="flex items-center gap-3 rounded-2xl bg-white p-4 text-ink shadow-sm transition hover:-translate-y-0.5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-violet-soft text-2xl">✨</span>
              <span>
                <span className="block font-bold">যেকোনো বিষয়ে আড্ডা (AI)</span>
                <span className="bn text-sm text-muted">যা খুশি জিজ্ঞেস করুন — grammar, শব্দ, গল্প</span>
              </span>
            </Link>
          ) : null}
          <Link href="/partner" className="flex items-center gap-3 rounded-2xl bg-white p-4 text-ink shadow-sm transition hover:-translate-y-0.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-good-soft text-2xl">📞</span>
            <span>
              <span className="block font-bold">মুখে কথা বলতে চান?</span>
              <span className="bn text-sm text-muted">AI স্পিকিং পার্টনারকে কল করুন</span>
            </span>
          </Link>
        </div>
        <p className="bn mt-4 text-sm text-white/85">
          {ai ? "✨ AI চালু আছে।" : "এখন গাইডেড মোড চলছে — ইন্টারনেট বা খরচ ছাড়াই।"}{" "}
          {user ? "প্রতিটা ইংরেজি উত্তরে +২ XP।" : "প্রোফাইল খুললে চ্যাট সেভ থাকবে আর XP পাবেন।"}
        </p>
      </header>

      {ai ? (
        <section aria-labelledby="roleplay" className="card border-violet/30">
          <h2 id="roleplay" className="text-2xl font-bold">🎭 বাস্তব পরিস্থিতি অনুশীলন</h2>
          <p className="bn mt-1 text-muted">
            যে পরিস্থিতিতে ইংরেজি বলতে ভয় লাগে, সেটা এখানে আগে অনুশীলন করে নিন। বট অন্য মানুষটির ভূমিকায় থাকবে।
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {SCENARIOS.map(([icon, sc]) => (
              <button
                key={sc}
                type="button"
                onClick={() => roleplay(sc)}
                className="bn rounded-full border border-violet/30 bg-violet-soft px-3 py-1.5 text-sm font-medium text-violet transition hover:border-violet hover:bg-white"
              >
                {icon} {SCENARIO_BN[sc]}
              </button>
            ))}
          </div>
          <form
            className="mt-4 flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              if (own.trim().length >= 3) roleplay(own.trim());
            }}
          >
            <input
              value={own}
              onChange={(e) => setOwn(e.target.value)}
              maxLength={150}
              aria-label="নিজের পরিস্থিতি"
              placeholder="নিজের পরিস্থিতি লিখুন (বাংলা বা ইংরেজি) — যেমন: অফিসে নতুন সহকর্মীর সাথে পরিচয়"
              className="bn min-w-0 flex-1 rounded-xl border border-line px-4 py-2.5 outline-none focus:border-violet"
            />
            <button type="submit" className="btn-primary" disabled={own.trim().length < 3}>
              🎬 শুরু করুন
            </button>
          </form>
        </section>
      ) : null}

      <section aria-labelledby="topics">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="topics" className="text-2xl font-bold">🧭 ধাপে ধাপে কথোপকথন</h2>
            <p className="bn text-muted">বট প্রশ্ন করবে, আপনি উত্তর দেবেন — নতুনদের জন্য সবচেয়ে সহজ।</p>
          </div>
          <div className="inline-flex rounded-xl border border-line bg-white p-1" role="group" aria-label="লেভেল">
            {LEVELS.map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLevel(l)}
                aria-pressed={level === l}
                className={`rounded-lg px-3 py-1 text-sm font-semibold ${level === l ? "bg-brand text-white" : "text-muted hover:text-ink"}`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((t, i) => (
            <Link
              key={t.id}
              href={`/chat?topic=${t.id}`}
              style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
              className="card reveal group flex animate-rise flex-col transition hover:-translate-y-0.5 hover:border-brand hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-paper text-2xl transition group-hover:scale-110" aria-hidden>
                  {t.icon}
                </span>
                <span className="chip bg-brand-soft text-brand">{t.level}</span>
              </div>
              <h3 className="mt-3 text-lg font-semibold group-hover:text-brand">{t.title}</h3>
              <p className="bn font-medium">{t.titleBn}</p>
              <p className="bn mt-1 flex-1 text-muted">{t.descBn}</p>
              <p className="mt-3 text-sm text-muted">
                🤖 {t.bot} · <span className="bn">{t.roleBn}</span> · {bn(t.questions)}টা প্রশ্ন
              </p>
            </Link>
          ))}
          {shown.length === 0 ? <p className="bn text-muted">এই লেভেলে কোনো বিষয় নেই।</p> : null}
        </div>
      </section>
    </div>
  );
}

// ---------- Chat room ----------

/** Common classroom phrases: they get help and teach useful English at once. */
const ASK_PHRASES = [
  "Sorry, can you say that again?",
  "Can you say it more simply?",
  "Can you give me an example?",
  "What does that mean?",
  "Let's talk about something else.",
];

function ChatRoom({ topic, ai, scenario }: { topic: ChatTopic; ai: boolean; scenario: string | null }) {
  const { user, loading, refresh } = useLearner();
  const router = useRouter();
  const [showReport, setShowReport] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>(readPrefs);
  const mode: ChatMode = topic.aiOnly
    ? "ai"
    : ai && prefs.mode === "ai"
      ? "ai"
      : "guided";
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  // Unsent text survives a reload (one draft per topic).
  const [input, setInput] = useStoredState<string>(`chat.draft.${topic.id}`, "", (v): v is string => typeof v === "string");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [xpFlash, setXpFlash] = useState(0);
  const [listening, setListening] = useState(false);
  // Voice conversation: the bot speaks, then the mic opens and the answer is sent by itself.
  const [talk, setTalk] = useState(false);
  const [phase, setPhase] = useState<
    "speaking" | "listening" | "thinking" | "idle"
  >("idle");
  const talkRef = useRef(false);
  const sendRef = useRef<(text: string) => Promise<void>>(async () => {});
  const micSupported = useSyncExternalStore(
    noop,
    () => getRecognition() !== null,
    () => false,
  );
  const scroller = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recRef = useRef<Recognition | null>(null);
  // Where the browser cannot listen (Firefox, in-app browsers) the AI does.
  const aiMic = useListen({ userId: user?.id, src: "chat" });
  const canMic = micSupported || aiMic.mode === "ai";
  const micOn = listening || aiMic.listening || aiMic.busy;

  const userId = user?.id;
  const owner = userId ?? "guest";

  function updatePrefs(p: Partial<Prefs>) {
    setPrefs((old) => {
      const next = { ...old, ...p };
      localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      return next;
    });
  }

  // Load the saved chat (server for profiles, this browser for guests) or start one.
  useEffect(() => {
    if (loading) return;
    let cancelled = false;
    (async () => {
      try {
        let saved: ChatMessage[] = [];
        if (scenario) {
          // A new role-play replaces the old free chat.
          if (userId) await clearChatHistory(userId, topic.id);
          else localStorage.removeItem(GUEST_KEY(topic.id));
          const r = await sendChat({ topic: topic.id, mode: "ai", userId, start: true, scenario });
          if (cancelled) return;
          setMessages([{ ...r.bot, role: "bot" }]);
          router.replace(`/chat?topic=${topic.id}`, { scroll: false });
          return;
        }
        if (userId) saved = (await getChatHistory(userId, topic.id)).messages;
        else
          saved = JSON.parse(
            localStorage.getItem(GUEST_KEY(topic.id)) ?? "[]",
          ) as ChatMessage[];
        if (cancelled) return;
        if (saved.length) setMessages(saved);
        else {
          const r = await sendChat({
            topic: topic.id,
            mode,
            userId,
            start: true,
          });
          if (!cancelled) setMessages([{ ...r.bot, role: "bot" }]);
        }
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      }
    })();
    return () => {
      cancelled = true;
    };
    // mode is read once to open the topic; switching it later must not reload the chat
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, owner, userId, topic.id]);

  // Guests keep their chat in this browser.
  useEffect(() => {
    if (!userId && !loading && messages.length) {
      localStorage.setItem(
        GUEST_KEY(topic.id),
        JSON.stringify(messages.slice(-60)),
      );
    }
  }, [messages, userId, loading, topic.id]);

  useEffect(() => {
    const el = scroller.current;
    if (el) requestAnimationFrame(() => (el.scrollTop = el.scrollHeight));
  }, [messages.length, busy]);

  useEffect(
    () => () => {
      talkRef.current = false;
      stopSpeaking();
      recRef.current?.stop();
    },
    [],
  );

  const lastBot = [...messages].reverse().find((m) => m.role === "bot");
  const activeScenario = messages.find((m) => m.state?.scenario)?.state?.scenario ?? null;
  // This chat's score: answers checked by the bot and how many needed fixing.
  const checked = messages.flatMap((m, i) => (m.role === "user" && messages[i + 1]?.role === "bot" ? [messages[i + 1]] : []));
  const fixedCount = checked.filter((b) => b.corrected || b.feedback?.length).length;
  let streak = 0;
  for (let i = checked.length - 1; i >= 0 && !(checked[i].corrected || checked[i].feedback?.length); i--) streak++;
  const report = messages.flatMap((m, i) => {
    const b = messages[i + 1];
    return m.role === "user" && b?.role === "bot" && (b.corrected || b.feedback?.length) ? [{ said: m.text, bot: b }] : [];
  });

  async function send(raw: string) {
    const text = raw.trim();
    if (!text || busy) return;
    recRef.current?.stop();
    setError(null);
    setInput("");
    const before = messages;
    setMessages([...before, { role: "user", text }]);
    setBusy(true);
    if (talkRef.current) setPhase("thinking");
    try {
      const r = await sendChat({
        topic: topic.id,
        mode,
        userId,
        text,
        state: lastBot?.state,
        history: before.slice(-16).map(({ role, text }) => ({ role, text })),
      });
      setMessages((m) => [...m, { ...r.bot, role: "bot" }]);
      if (talkRef.current) sayThenListen(r.bot.text);
      else if (prefs.autoSpeak) speak(r.bot.text);
      if (r.xp > 0) {
        setXpFlash((n) => n + r.xp);
        refresh();
      }
    } catch (e) {
      setMessages(before);
      setInput(text);
      setError((e as Error).message);
      if (talkRef.current) setPhase("idle");
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  async function restart() {
    if (!confirm("এই বিষয়ের পুরো চ্যাট মুছে নতুন করে শুরু করবেন?")) return;
    setError(null);
    try {
      if (userId) await clearChatHistory(userId, topic.id);
      else localStorage.removeItem(GUEST_KEY(topic.id));
      setMessages([]);
      const r = await sendChat({ topic: topic.id, mode, userId, start: true, scenario: activeScenario ?? undefined });
      setMessages([{ ...r.bot, role: "bot" }]);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  /**
   * Opens the mic. In voice conversation (`autoSend`) what was heard is sent
   * at once; otherwise it is put in the text box to check before sending.
   */
  function listen(autoSend = false) {
    const Ctor = getRecognition();
    if (!Ctor) {
      if (aiMic.mode !== "ai") return;
      if (aiMic.listening && !autoSend) return aiMic.stop();
      stopSpeaking();
      setError(null);
      if (autoSend) setPhase("listening");
      aiMic.start({
        onText: (heard) => {
          if (autoSend) void sendRef.current(heard);
          else setInput((v) => (v ? `${v} ${heard}` : heard));
        },
        onMiss: () => autoSend && setPhase("idle"),
      });
      return;
    }
    if (listening && !autoSend) {
      recRef.current?.stop();
      return;
    }
    stopSpeaking();
    recRef.current?.stop();
    const rec = new Ctor();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    let heardSomething = false;
    const startedAt = performance.now();
    rec.onresult = (e) => {
      const heard = e.results[0][0].transcript;
      heardSomething = true;
      logBrowserSpeech(user?.id, "chat", heard, Math.max(0, (performance.now() - startedAt) / 1000 - 1));
      if (autoSend) void sendRef.current(heard);
      else setInput((v) => (v ? `${v} ${heard}` : heard));
    };
    rec.onerror = (e) =>
      setError(
        e.error === "not-allowed"
          ? "মাইক্রোফোনের অনুমতি দিন (address bar-এর মাইক আইকনে চাপ দিন)।"
          : e.error === "no-speech"
            ? autoSend
              ? "কিছু শোনা যায়নি। নিচের বড় মাইক বোতামে চাপ দিয়ে আবার বলুন।"
              : "কিছু শোনা যায়নি — আবার চেষ্টা করুন।"
            : "শোনা গেল না। আবার চেষ্টা করুন।",
      );
    rec.onend = () => {
      setListening(false);
      // A newer mic session may already be running; only the current one resets the state.
      if (autoSend && !heardSomething && recRef.current === rec)
        setPhase("idle");
    };
    recRef.current = rec;
    setError(null);
    setListening(true);
    if (autoSend) setPhase("listening");
    rec.start();
  }

  function sayThenListen(text: string) {
    setPhase("speaking");
    speak(text, 0.85, () => {
      if (talkRef.current) listen(true);
    });
  }

  function startTalk() {
    talkRef.current = true;
    setTalk(true);
    if (lastBot && !lastBot.done) sayThenListen(lastBot.text);
    else listen(true);
  }

  function stopTalk() {
    talkRef.current = false;
    setTalk(false);
    setPhase("idle");
    stopSpeaking();
    recRef.current?.stop();
    aiMic.cancel();
  }

  // The mic callback outlives renders; it always sends with the latest `send`.
  useEffect(() => {
    sendRef.current = send;
  });

  return (
    <div className="mx-auto max-w-3xl">
      <div className="card flex h-[calc(100dvh-11rem)] min-h-[460px] flex-col overflow-hidden p-0 md:h-[calc(100dvh-9rem)]">
        {/* Header */}
        <div className="shrink-0 border-b border-line px-3 py-2.5 sm:px-4">
          <div className="flex items-center gap-2">
            <Link
              href="/chat"
              className="rounded-lg px-2 py-1 text-muted hover:bg-paper hover:text-ink"
              aria-label="সব বিষয়"
            >
              ←
            </Link>
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xl"
              aria-hidden
            >
              {topic.icon}
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="truncate font-semibold leading-tight">
                {activeScenario ? "Role-play" : topic.title}
              </h1>
              <p className="bn truncate text-xs text-muted">
                {activeScenario ? <>🎭 {SCENARIO_BN[activeScenario] ?? activeScenario}</> : <>🤖 {topic.bot} · {topic.roleBn}</>}
              </p>
            </div>
            {xpFlash > 0 ? (
              <span
                key={xpFlash}
                className="chip animate-pop bg-accent-soft text-accent"
                title="এই চ্যাট থেকে XP"
              >
                +{bn(xpFlash)} XP
              </span>
            ) : null}
            {checked.length ? (
              <button
                type="button"
                onClick={() => setShowReport((v) => !v)}
                aria-expanded={showReport}
                className={`chip transition ${showReport ? "bg-brand text-white" : "bg-good-soft text-good hover:brightness-95"}`}
                title="এই চ্যাটের ভুল আর সঠিক উত্তর"
              >
                {streak >= 2 ? `🔥 ${bn(streak)}` : "📋"} {bn(checked.length - fixedCount)}/{bn(checked.length)} ঠিক
              </button>
            ) : null}
            <button
              type="button"
              onClick={restart}
              className="rounded-lg px-2 py-1 text-sm text-muted hover:bg-paper hover:text-ink"
              title="নতুন করে শুরু"
            >
              ↺
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
            {ai && !topic.aiOnly ? (
              <div
                className="inline-flex rounded-lg border border-line p-0.5"
                role="group"
                aria-label="মোড"
              >
                {(["guided", "ai"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => updatePrefs({ mode: m })}
                    aria-pressed={mode === m}
                    className={`rounded-md px-2 py-1 font-medium ${mode === m ? "bg-brand text-white" : "text-muted hover:text-ink"}`}
                  >
                    {m === "guided" ? "🧭 গাইডেড" : "✨ AI"}
                  </button>
                ))}
              </div>
            ) : null}
            <Toggle
              on={prefs.showBn}
              onClick={() => updatePrefs({ showBn: !prefs.showBn })}
              label="বাংলা অর্থ"
            />
            <Toggle
              on={prefs.autoSpeak}
              onClick={() => updatePrefs({ autoSpeak: !prefs.autoSpeak })}
              label="🔊 নিজে পড়ে শোনাবে"
            />
            <details className="relative">
              <summary className="cursor-pointer list-none rounded-md border border-line px-2 py-1 font-medium text-muted hover:text-ink">
                ❓ সাহায্য
              </summary>
              <div className="bn absolute left-0 z-10 mt-1 w-72 space-y-1 rounded-xl border border-line bg-white p-3 text-sm shadow-lg">
                <p>
                  <b>what does happy mean?</b> — শব্দের মানে
                </p>
                <p>
                  <b>repeat</b> — প্রশ্নটা আবার, <b>skip</b> — বাদ দিন
                </p>
                <p>
                  <b>বাংলায় লিখুন</b> — ইংরেজি বাক্য দেখিয়ে দেবে
                </p>
                <p>
                  <b>bye</b> — শেষ করুন
                </p>
                <p className="text-muted">
                  নমুনা উত্তরে চাপ দিলে লেখার ঘরে বসে যাবে — একটু বদলে নিজের মতো
                  করে পাঠান।
                </p>
              </div>
            </details>
          </div>
        </div>

        {showReport ? (
          <div className="max-h-[45%] shrink-0 animate-rise overflow-y-auto border-b border-line bg-white px-4 py-3">
            <div className="flex items-center justify-between">
              <p className="font-bold">📋 এই চ্যাটের হিসাব</p>
              <button type="button" onClick={() => setShowReport(false)} className="text-muted hover:text-ink" aria-label="বন্ধ">
                ✕
              </button>
            </div>
            <p className="bn mt-1 text-sm text-muted">
              {bn(checked.length)}টা উত্তরের মধ্যে {bn(checked.length - fixedCount)}টা একদম ঠিক
              {streak >= 2 ? ` · এখন পরপর ${bn(streak)}টা ঠিক 🔥` : ""}।
            </p>
            {report.length ? (
              <ul className="mt-2 space-y-2">
                {report.map(({ said, bot }, i) => (
                  <li key={i} className="rounded-xl bg-paper p-2.5 text-sm">
                    <p className="text-muted line-through decoration-bad/50">{said}</p>
                    {bot.corrected ? (
                      <p className="flex items-center gap-1 font-semibold text-good">
                        ✓ {bot.corrected} <SpeakButton text={bot.corrected} />
                      </p>
                    ) : null}
                    {bot.feedback?.map((fb) => (
                      <p key={fb.excerpt + fb.tip} className="bn text-ink/80">
                        • {fb.tip}
                      </p>
                    ))}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="bn mt-2 text-sm text-good">এখনো কোনো ভুল নেই — চমৎকার! 👏</p>
            )}
            {report.length ? (
              <p className="bn mt-2 text-xs text-muted">
                সঠিক বাক্যগুলো 🔊 চেপে শুনুন আর জোরে ২–৩ বার বলুন।{" "}
                <Link href="/mistakes" className="font-semibold text-brand underline">
                  📕 ভুলের খাতায় সব জমা থাকে
                </Link>
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Messages */}
        <div
          ref={scroller}
          className="flex-1 space-y-4 overflow-y-auto bg-paper/60 px-3 py-4 sm:px-5"
          aria-live="polite"
        >
          {messages.map((m, i) =>
            m.role === "user" ? (
              <UserBubble key={i} message={m} reply={messages[i + 1]} checkedByAi={mode === "ai"} />
            ) : (
              <BotBubble
                key={i}
                message={m}
                icon={topic.icon}
                showBn={prefs.showBn}
                canAsk={ai}
                onAsk={(q) => {
                  setInput(q);
                  inputRef.current?.focus();
                }}
              />
            ),
          )}
          {busy ? (
            <div className="flex items-center gap-2">
              <span
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-lg"
                aria-hidden
              >
                {topic.icon}
              </span>
              <span className="rounded-2xl rounded-tl-sm border border-line bg-white px-4 py-3 text-muted">
                <span className="inline-flex gap-1" aria-label="লিখছে">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-muted" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-muted [animation-delay:150ms]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-muted [animation-delay:300ms]" />
                </span>
              </span>
            </div>
          ) : null}
          {!user && !loading && messages.length <= 1 ? (
            <p className="bn mx-auto max-w-md rounded-xl bg-white p-3 text-center text-sm text-muted">
              প্রোফাইল ছাড়া চ্যাট শুধু এই ব্রাউজারে থাকবে, XP যোগ হবে না।{" "}
              <Link href="/" className="font-semibold text-brand underline">
                প্রোফাইল খুলুন
              </Link>
            </p>
          ) : null}
        </div>

        {/* Suggestions + input */}
        <div className="shrink-0 border-t border-line bg-white px-3 py-2.5 sm:px-4">
          {lastBot?.done && !busy ? (
            <div className="mb-2 flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-primary"
                onClick={() => void send("again")}
              >
                🔁 আবার করি
              </button>
              <Link href="/chat" className="btn-ghost">
                অন্য বিষয় বেছে নিন
              </Link>
            </div>
          ) : lastBot?.suggestions?.length && !busy ? (
            <div className="mb-2">
              <p className="bn mb-1 text-xs text-muted">
                {talk
                  ? "💡 এভাবে বলতে পারেন (চাপ দিলে শুনিয়ে দেবে):"
                  : "💡 এভাবে বলতে পারেন (চাপ দিলে লেখার ঘরে বসবে):"}
              </p>
              <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
                {lastBot.suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      if (talk) {
                        // Hear it first; then the mic opens for the learner to say it.
                        recRef.current?.stop();
                        sayThenListen(s);
                        return;
                      }
                      setInput(s);
                      inputRef.current?.focus();
                    }}
                    className="shrink-0 rounded-full border border-brand/30 bg-brand-soft px-3 py-1.5 text-sm text-brand hover:border-brand"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          {mode === "ai" && !talk && !busy && !lastBot?.done ? (
            <details className="group mb-2">
              <summary className="bn cursor-pointer list-none text-xs font-medium text-muted hover:text-ink">
                🙋 বুঝতে পারছেন না? বটকে এভাবে বলুন <span className="group-open:hidden">▸</span>
                <span className="hidden group-open:inline">▾</span>
              </summary>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {ASK_PHRASES.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => void send(p)}
                    className="rounded-full border border-line bg-paper px-3 py-1 text-xs text-ink hover:border-brand hover:text-brand"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </details>
          ) : null}
          {error || aiMic.error ? (
            <p className="bn mb-2 rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad">
              {error ?? aiMic.error}
            </p>
          ) : null}
          {talk ? (
            <div className="flex items-center gap-3 rounded-2xl bg-violet-soft p-3">
              <button
                type="button"
                onClick={() => (phase === "idle" ? listen(true) : undefined)}
                disabled={phase !== "idle"}
                aria-label="বলুন"
                className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-3xl text-white shadow-md ${
                  phase === "listening"
                    ? "animate-pulse bg-bad"
                    : phase === "idle"
                      ? "bg-violet hover:bg-brand"
                      : "bg-violet/50"
                }`}
              >
                {phase === "speaking"
                  ? "🔊"
                  : phase === "thinking"
                    ? "💭"
                    : "🎙️"}
              </button>
              <p
                className="bn flex-1 font-medium text-violet"
                aria-live="polite"
              >
                {phase === "speaking"
                  ? "বট বলছে… শুনুন"
                  : phase === "listening"
                    ? "এবার আপনার পালা — ইংরেজিতে বলুন, শুনছি…"
                    : phase === "thinking"
                      ? "ভাবছে…"
                      : "বলতে মাইকে চাপ দিন"}
              </p>
              <button
                type="button"
                onClick={stopTalk}
                className="btn-ghost shrink-0 px-3 py-1.5 text-sm"
              >
                ⌨️ লিখে বলি
              </button>
            </div>
          ) : (
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void send(input);
              }}
            >
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={500}
                placeholder={aiMic.busy ? "AI লিখে নিচ্ছে…" : micOn ? "বলুন… শুনছি 🎙️" : "ইংরেজিতে লিখুন…"}
                aria-label="আপনার উত্তর"
                className="min-w-0 flex-1 rounded-xl border border-line px-4 py-2.5 text-base outline-none focus:border-brand"
                autoComplete="off"
                autoCapitalize="sentences"
              />
              {canMic ? (
                <button
                  type="button"
                  onClick={() => listen()}
                  aria-pressed={micOn}
                  title="মাইকে বলুন"
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-lg ${
                    micOn
                      ? "animate-pulse border-bad bg-bad-soft"
                      : "border-line hover:border-brand"
                  }`}
                >
                  🎙️
                </button>
              ) : null}
              <button
                type="submit"
                disabled={busy || !input.trim()}
                className="btn-primary h-11 shrink-0 px-4 disabled:opacity-50"
              >
                পাঠান
              </button>
            </form>
          )}
          {canMic && !talk ? (
            <button
              type="button"
              onClick={startTalk}
              className="bn mt-2 w-full rounded-xl border border-violet/30 bg-violet-soft py-2 text-sm font-semibold text-violet hover:border-violet"
            >
              🗣️ মুখে কথা বলুন — বট বলবে, তারপর আপনি বলবেন (টাইপ লাগবে না)
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Toggle({
  on,
  onClick,
  label,
}: {
  on: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`rounded-md border px-2 py-1 font-medium ${on ? "border-brand/40 bg-brand-soft text-brand" : "border-line text-muted hover:text-ink"}`}
    >
      {on ? "✓ " : ""}
      {label}
    </button>
  );
}

/** The learner's message, with the bot's corrections for it underneath. */
function UserBubble({
  message,
  reply,
  checkedByAi,
}: {
  message: ChatMessage;
  reply?: ChatMessage;
  checkedByAi: boolean;
}) {
  const fixes = reply?.role === "bot" ? (reply.feedback ?? []) : [];
  const corrected = reply?.role === "bot" ? reply.corrected : null;
  const allGood = reply?.role === "bot" && checkedByAi && reply.source === "ai" && !fixes.length && !corrected;
  return (
    <div className="flex animate-rise flex-col items-end gap-1.5">
      <p className="max-w-[85%] rounded-2xl rounded-tr-sm bg-gradient-to-br from-brand to-brand-dark px-4 py-2.5 text-lg text-white shadow-sm">
        {message.text}
      </p>
      {allGood ? <span className="bn chip animate-pop bg-good-soft text-xs text-good">✓ একদম ঠিক</span> : null}
      {fixes.length || corrected ? (
        <div className="max-w-[85%] rounded-xl border border-warn/30 bg-warn-soft px-3 py-2 text-sm">
          <p className="font-semibold text-warn">✏️ একটু ঠিক করে নিই</p>
          <ul className="bn mt-1 space-y-1">
            {fixes.map((fx) => (
              <li key={fx.excerpt + fx.tip}>
                <span className="font-mono text-bad line-through decoration-1">{fx.excerpt}</span> — {fx.tip}
              </li>
            ))}
          </ul>
          {corrected ? (
            <p className="mt-1.5 flex items-center gap-1">
              <span className="text-good">✓</span> <span className="font-semibold">{corrected}</span>
              <SpeakButton text={corrected} />
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

type HelpState = { kind: "word" | "simpler" | "explain"; key: string; data?: ChatHelp; error?: string; saved?: boolean };

function BotBubble({
  message,
  icon,
  showBn,
  canAsk,
  onAsk,
}: {
  message: ChatMessage;
  icon: string;
  showBn: boolean;
  canAsk: boolean;
  onAsk: (question: string) => void;
}) {
  const { user } = useLearner();
  const [help, setHelp] = useState<HelpState | null>(null);
  // Every English word of the bot's message can be tapped for its meaning.
  const parts = message.text.split(/([A-Za-z][A-Za-z']*)/);

  function open(kind: HelpState["kind"], text: string) {
    const key = kind + text;
    if (help?.key === key) return setHelp(null);
    setHelp({ kind, key });
    chatHelp(kind, text, message.text).then(
      (data) => setHelp((h) => (h?.key === key ? { ...h, data } : h)),
      (e: Error) => setHelp((h) => (h?.key === key ? { ...h, error: e.message } : h)),
    );
  }

  async function save() {
    if (!user || !help?.data) return;
    const en = help.data.en.toLowerCase();
    const bn = help.data.bn.split(/[(।.,;]/)[0].trim() || help.data.bn;
    try {
      await saveWord(user.id, en, bn);
      setHelp((h) => (h ? { ...h, saved: true } : h));
    } catch (e) {
      setHelp((h) => (h ? { ...h, error: (e as Error).message } : h));
    }
  }

  return (
    <div className="flex animate-rise items-start gap-2">
      <span className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-lg shadow-sm ring-2 ring-brand-soft" aria-hidden>
        {icon}
      </span>
      <div className="max-w-[85%] space-y-1.5">
        <div className="rounded-2xl rounded-tl-sm border border-line bg-white px-4 py-2.5 shadow-sm">
          <p className="text-lg leading-relaxed">
            {parts.map((p, i) =>
              /^[A-Za-z]/.test(p) ? (
                <button
                  key={i}
                  type="button"
                  onClick={() => open("word", p)}
                  className={`rounded decoration-brand/40 decoration-dotted underline-offset-4 hover:bg-brand-soft hover:underline ${help?.key === "word" + p ? "bg-brand-soft text-brand" : ""}`}
                >
                  {p}
                </button>
              ) : (
                <span key={i}>{p}</span>
              ),
            )}
          </p>
          {showBn && message.bn ? <p className="bn mt-0.5 text-muted">{message.bn}</p> : null}
          <div className="-ml-2 mt-1 flex flex-wrap items-center gap-x-1">
            <SpeakButton text={message.text} />
            <SpeakButton text={message.text} slow />
            {canAsk ? (
              <>
                <button
                  type="button"
                  onClick={() => open("simpler", message.text)}
                  className={`bn rounded-md px-2 py-1 text-xs font-medium hover:bg-paper ${help?.kind === "simpler" ? "text-brand" : "text-muted"}`}
                >
                  🪄 সহজ করে
                </button>
                <button
                  type="button"
                  onClick={() => open("explain", message.text)}
                  className={`bn rounded-md px-2 py-1 text-xs font-medium hover:bg-paper ${help?.kind === "explain" ? "text-brand" : "text-muted"}`}
                >
                  🇧🇩 বুঝিয়ে দাও
                </button>
              </>
            ) : null}
            {message.source === "ai" ? <span className="chip ml-1 bg-violet-soft text-xs text-violet">✨ AI</span> : null}
          </div>
        </div>

        {help ? (
          <div className="animate-pop rounded-xl border border-brand/20 bg-brand-soft/60 px-3 py-2 text-sm">
            {help.error ? (
              <p className="bn text-bad">{help.error}</p>
            ) : !help.data ? (
              <p className="bn animate-pulse text-muted">খুঁজছি…</p>
            ) : help.kind === "word" ? (
              <div className="space-y-1">
                <p className="flex flex-wrap items-center gap-1">
                  <span className="text-base font-bold">{help.data.en}</span>
                  <SpeakButton text={help.data.en} />
                  <span className="bn">— {help.data.bn}</span>
                </p>
                {help.data.example ? (
                  <p className="flex items-center gap-1 text-muted">
                    <span className="italic">{help.data.example}</span>
                    <SpeakButton text={help.data.example} />
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-2 pt-1">
                  {user ? (
                    <button type="button" onClick={() => void save()} disabled={help.saved} className="bn rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-brand shadow-sm disabled:text-good">
                      {help.saved ? "✓ রিভিশনে যোগ হয়েছে" : "📌 রিভিশনে সেভ করুন"}
                    </button>
                  ) : null}
                  {canAsk ? (
                    <button type="button" onClick={() => onAsk(`How do I use "${help.data!.en}" in a sentence?`)} className="bn rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-ink shadow-sm">
                      💬 বটকে জিজ্ঞেস করুন
                    </button>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="space-y-1">
                {help.kind === "simpler" ? (
                  <p className="flex items-center gap-1 text-base">
                    {help.data.en} <SpeakButton text={help.data.en} />
                  </p>
                ) : null}
                <p className="bn">{help.data.bn}</p>
                {help.data.example ? (
                  <p className="flex items-center gap-1 text-muted">
                    <span className="bn not-italic">উদাহরণ:</span> <span className="italic">{help.data.example}</span>
                    <SpeakButton text={help.data.example} />
                  </p>
                ) : null}
              </div>
            )}
          </div>
        ) : null}

        {message.lookup?.length ? (
          <ul className="divide-y divide-line rounded-xl border border-good/30 bg-good-soft">
            {message.lookup.map((l) => (
              <li key={l.en} className="flex items-center justify-between gap-2 px-3 py-1.5">
                <span>
                  <span className="font-semibold">{l.en}</span> <span className="bn text-sm text-muted">— {l.bn}</span>
                </span>
                <SpeakButton text={l.en} />
              </li>
            ))}
          </ul>
        ) : null}
        {(message.tips ?? []).map((t) => (
          <p key={t} className="bn rounded-xl bg-violet-soft px-3 py-2 text-sm text-violet">
            💡 {t}
          </p>
        ))}
      </div>
    </div>
  );
}
