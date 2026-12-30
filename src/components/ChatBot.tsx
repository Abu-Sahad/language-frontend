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
import { bnNum as bn } from "@/lib/bn";
import { logBrowserSpeech, useListen } from "@/lib/listen";
import type { ChatMessage, ChatMode, ChatTopic } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { Choices, Switch } from "./Controls";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";
import { PageHeader } from "./PageHeader";
import { speak, SpeakButton, stopSpeaking } from "./SpeakButton";
import { getRecognition, type Recognition } from "./SpeechCheck";
import { Avatar, Dots, Fixes, Problem } from "./talk/parts";

const noop = () => () => {};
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

  if (error) return <Problem>{error}</Problem>;
  if (!data)
    return <div className="h-96 animate-pulse rounded-2xl bg-paper" aria-busy="true" />;

  const topic = data.topics.find((t) => t.id === topicId);
  return topic ? (
    <ChatRoom key={topic.id + (scenario ?? "")} topic={topic} ai={data.ai} scenario={topic.aiOnly ? scenario : null} />
  ) : (
    <TopicPicker topics={data.topics} ai={data.ai} />
  );
}

// ---------- Topic picker ----------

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
    <div>
      <PageHeader
        path="/chat"
        title="চ্যাট"
        intro={
          <p>
            লিখে ইংরেজিতে কথা বলুন। ভুল হলে বাংলায় বুঝিয়ে দেওয়া হবে, আর যেকোনো ইংরেজি শব্দে চাপ দিলে তার মানে দেখাবে।{" "}
            {user ? "প্রতিটা ইংরেজি উত্তরে ২ XP।" : "নাম দিলে চ্যাট জমা থাকবে আর XP পাবেন।"}
          </p>
        }
      >
        {ai ? (
          <Link href="/chat?topic=free" className="btn-primary mt-5 px-5 py-3 text-lg">
            <Icon name="chat" />
            যা খুশি নিয়ে গল্প শুরু করি
          </Link>
        ) : null}
      </PageHeader>

      <div className="grid gap-x-14 gap-y-12 lg:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="topics">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="topics" className="text-2xl">
                বিষয় ধরে, ধাপে ধাপে
              </h2>
              <p>প্রশ্ন আসবে, আপনি উত্তর দেবেন। নতুনদের জন্য এটাই সহজ।</p>
            </div>
            <Choices label="লেভেল" value={level} options={LEVELS.map((l) => ({ id: l, label: l }))} onChange={setLevel} />
          </div>
          <ul className="mt-4 border-t-[1.5px] border-line">
            {shown.map((t) => (
              <li key={t.id} className="border-b-[1.5px] border-line last:border-transparent">
                <Link href={`/chat?topic=${t.id}`} className="group flex items-center gap-4 px-1 py-3.5 transition-colors hover:bg-soft">
                  <Avatar name={t.bot} className="size-11 text-lg" />
                  <span className="min-w-0 flex-1 leading-snug">
                    <span className="flex flex-wrap items-center gap-x-2.5">
                      <b className="text-lg">{t.titleBn}</b>
                      <span className="text-sm text-muted">
                        {t.level}, {bn(t.questions)}টা প্রশ্ন
                      </span>
                    </span>
                    <span className="block">{t.descBn}</span>
                    <span className="block text-sm text-muted">
                      {t.bot}, {t.roleBn}
                    </span>
                  </span>
                  <Icon name="right" className="text-muted transition group-hover:translate-x-1" />
                </Link>
              </li>
            ))}
          </ul>
          {shown.length === 0 ? <p className="mt-3">এই লেভেলে এখনো কোনো বিষয় নেই।</p> : null}
        </section>

        <div className="space-y-12">
          {ai ? (
            <section aria-labelledby="roleplay">
              <h2 id="roleplay" className="text-2xl">
                আসল পরিস্থিতির মহড়া
              </h2>
              <p>যেখানে ইংরেজি বলতে ভয় লাগে, সেটা এখানে আগে একবার করে নিন। অন্য মানুষটা হবে AI।</p>
              <ul className="mt-4 border-t-[1.5px] border-line">
                {Object.entries(SCENARIO_BN).map(([sc, label]) => (
                  <li key={sc} className="border-b-[1.5px] border-line last:border-transparent">
                    <button type="button" onClick={() => roleplay(sc)} className="group flex w-full items-center justify-between gap-3 px-1 py-2 text-left font-bold transition-colors hover:bg-soft">
                      {label}
                      <Icon name="right" className="size-4 text-muted transition group-hover:translate-x-1" />
                    </button>
                  </li>
                ))}
              </ul>
              <form
                className="mt-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (own.trim().length >= 3) roleplay(own.trim());
                }}
              >
                <label className="font-bold" htmlFor="own-scene">
                  অথবা নিজের পরিস্থিতি লিখুন
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input id="own-scene" value={own} onChange={(e) => setOwn(e.target.value)} maxLength={150} placeholder="যেমন: অফিসে নতুন সহকর্মীর সাথে পরিচয়" className="field min-w-0 flex-1" />
                  <button type="submit" className="btn-primary" disabled={own.trim().length < 3}>
                    শুরু
                  </button>
                </div>
              </form>
            </section>
          ) : null}
          <p>
            মুখে কথা বলতে চান?{" "}
            <Link href="/partner" className="link font-bold">
              পার্টনারকে কল করুন
            </Link>
          </p>
        </div>
      </div>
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
  const [panel, setPanel] = useState<"report" | "settings" | null>(null);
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
          ? "মাইকের অনুমতি দিন: ওপরে ঠিকানার ঘরের মাইক চিহ্নে চাপ দিন।"
          : e.error === "no-speech"
            ? autoSend
              ? "কিছু শোনা যায়নি। বড় মাইকে চাপ দিয়ে আবার বলুন।"
              : "কিছু শোনা যায়নি। আবার বলুন।"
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

  const talkText = {
    speaking: "শুনুন, বলা হচ্ছে…",
    listening: "এবার আপনি ইংরেজিতে বলুন, শুনছি…",
    thinking: "ভাবছে…",
    idle: "বলতে মাইকে চাপ দিন",
  }[phase];

  return (
    <div className="mx-auto -my-3 max-w-3xl">
      <div className="flex h-[calc(100dvh-13rem)] min-h-[460px] flex-col overflow-hidden rounded-2xl border-[1.5px] border-edge bg-white lg:h-[calc(100dvh-10.5rem)]">
        <div className="flex shrink-0 items-center gap-2.5 border-b-[1.5px] border-line bg-flag px-3 py-2.5">
          <Link href="/chat" className="-ml-1 rounded-lg p-1.5 hover:bg-white/50" aria-label="সব বিষয়">
            <Icon name="arrow-left" />
          </Link>
          <Avatar name={topic.bot} className="size-10 !bg-white text-lg" />
          <div className="min-w-0 flex-1 leading-snug">
            <h1 className="truncate text-lg">{activeScenario ? (SCENARIO_BN[activeScenario] ?? activeScenario) : topic.titleBn}</h1>
            <p className="truncate text-sm">
              {activeScenario ? "মহড়া" : `${topic.bot}, ${topic.roleBn}`}
              {xpFlash > 0 ? <b key={xpFlash} className="ml-2 inline-block animate-pop">+{bn(xpFlash)} XP</b> : null}
            </p>
          </div>
          {checked.length ? (
            <button
              type="button"
              onClick={() => setPanel(panel === "report" ? null : "report")}
              aria-expanded={panel === "report"}
              className={`rounded-lg border-[1.5px] border-edge px-2.5 pb-0.5 text-sm font-bold ${panel === "report" ? "bg-ink text-white" : "bg-white"}`}
              title="এই চ্যাটের ভুল আর ঠিক উত্তর"
            >
              {bn(checked.length - fixedCount)}/{bn(checked.length)} ঠিক
            </button>
          ) : null}
          <button type="button" onClick={() => setPanel(panel === "settings" ? null : "settings")} aria-expanded={panel === "settings"} aria-label="সেটিংস আর সাহায্য" className={`rounded-lg p-1.5 ${panel === "settings" ? "bg-ink text-white" : "hover:bg-white/50"}`}>
            <Icon name="sliders" />
          </button>
        </div>

        {panel === "settings" ? (
          <div className="max-h-[60%] shrink-0 animate-rise space-y-4 overflow-y-auto border-b-[1.5px] border-line p-4">
            {ai && !topic.aiOnly ? (
              <Choices
                label="কে উত্তর দেবে"
                value={mode}
                options={[
                  { id: "ai", label: "AI, খোলা গল্প" },
                  { id: "guided", label: "ধাপে ধাপে প্রশ্ন" },
                ]}
                onChange={(m) => updatePrefs({ mode: m })}
              />
            ) : null}
            <div className="flex flex-wrap gap-x-6 gap-y-3">
              <Switch on={prefs.showBn} onChange={(showBn) => updatePrefs({ showBn })}>
                বাংলা মানে দেখাও
              </Switch>
              <Switch on={prefs.autoSpeak} onChange={(autoSpeak) => updatePrefs({ autoSpeak })}>
                উত্তর পড়ে শোনাও
              </Switch>
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              {[
                ["what does happy mean?", "শব্দের মানে"],
                ["repeat", "প্রশ্নটা আবার"],
                ["skip", "এই প্রশ্ন বাদ"],
                ["বাংলায় লিখুন", "ইংরেজি বাক্যটা দেখিয়ে দেবে"],
                ["bye", "চ্যাট শেষ"],
              ].map(([a, b]) => (
                <div key={a} className="contents">
                  <dt className="font-bold">{a}</dt>
                  <dd>{b}</dd>
                </div>
              ))}
            </dl>
            <button type="button" onClick={() => void restart()} className="inline-flex items-center gap-1.5 text-sm font-bold text-bad hover:underline">
              <Icon name="trash" className="size-4" />
              মুছে নতুন করে শুরু করি
            </button>
          </div>
        ) : panel === "report" ? (
          <div className="max-h-[60%] shrink-0 animate-rise overflow-y-auto border-b-[1.5px] border-line p-4">
            <p className="font-bold">
              {bn(checked.length)}টা উত্তরের {bn(checked.length - fixedCount)}টা একদম ঠিক{streak >= 2 ? `, এখন পরপর ${bn(streak)}টা` : ""}
            </p>
            {report.length ? (
              <>
                <Fixes items={report.map(({ said, bot }) => ({ said, better: bot.corrected, tips: bot.feedback?.map((f) => f.tip) }))} />
                <p className="mt-3 text-sm">
                  ঠিক বাক্যগুলো শুনে দুই তিনবার জোরে বলুন। সব জমা থাকে{" "}
                  <Link href="/mistakes" className="link font-bold">
                    ভুলের খাতায়
                  </Link>
                  ।
                </p>
              </>
            ) : (
              <p className="mt-1 text-good">এখনো একটাও ভুল নেই।</p>
            )}
          </div>
        ) : null}

        <div ref={scroller} className="thin-scrollbar flex-1 space-y-5 overflow-y-auto px-3 py-5 sm:px-5" aria-live="polite">
          {messages.map((m, i) =>
            m.role === "user" ? (
              <UserBubble key={i} message={m} reply={messages[i + 1]} checkedByAi={mode === "ai"} />
            ) : (
              <BotBubble
                key={i}
                message={m}
                name={topic.bot}
                showBn={prefs.showBn}
                canAsk={ai}
                onAsk={(q) => {
                  setInput(q);
                  inputRef.current?.focus();
                }}
              />
            )
          )}
          {busy ? (
            <div className="flex items-center gap-3">
              <Avatar name={topic.bot} className="size-9" />
              <Dots />
            </div>
          ) : null}
          {!user && !loading && messages.length <= 1 ? (
            <p className="text-center text-sm text-muted">
              নাম না দিলে চ্যাট শুধু এই ব্রাউজারে থাকবে।{" "}
              <Link href="/#start" className="link">
                নাম দিই
              </Link>
            </p>
          ) : null}
        </div>

        <div className="shrink-0 space-y-2.5 border-t-[1.5px] border-line p-3">
          {lastBot?.done && !busy ? (
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-primary" onClick={() => void send("again")}>
                আবার করি
              </button>
              <Link href="/chat" className="btn-ghost">
                অন্য বিষয়
              </Link>
            </div>
          ) : !busy && (lastBot?.suggestions?.length || (mode === "ai" && !talk)) ? (
            <div className="-mx-3 flex gap-1.5 overflow-x-auto px-3 no-scrollbar" aria-label={talk ? "শুনে নিয়ে বলুন" : "এভাবে বলতে পারেন"}>
              {(lastBot?.suggestions ?? []).map((s) => (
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
                  className="shrink-0 rounded-lg bg-soft px-3 pt-0.5 pb-1 font-bold hover:bg-flag"
                >
                  {s}
                </button>
              ))}
              {mode === "ai" && !talk
                ? ASK_PHRASES.map((p) => (
                    <button key={p} type="button" onClick={() => void send(p)} className="shrink-0 rounded-lg border-[1.5px] border-line px-3 pb-0.5 text-muted hover:border-ink hover:text-ink">
                      {p}
                    </button>
                  ))
                : null}
            </div>
          ) : null}
          {error || aiMic.error ? <Problem>{error ?? aiMic.error}</Problem> : null}
          {talk ? (
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => (phase === "idle" ? listen(true) : undefined)}
                disabled={phase !== "idle"}
                aria-label="বলুন"
                className={`grid size-16 shrink-0 place-items-center rounded-full border-[1.5px] border-edge ${phase === "listening" ? "animate-pulse bg-flag" : phase === "idle" ? "bg-ink text-white" : "bg-white"}`}
              >
                {phase === "thinking" ? <Dots /> : <Icon name={phase === "speaking" ? "speaker" : "mic"} className="size-7" />}
              </button>
              <p className="flex-1 text-lg font-bold" aria-live="polite">
                {talkText}
              </p>
              <button type="button" onClick={stopTalk} className="btn-ghost shrink-0">
                <Icon name="keyboard" />
                লিখি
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
                placeholder={aiMic.busy ? "লেখা হচ্ছে…" : micOn ? "বলুন, শুনছি…" : "ইংরেজিতে লিখুন"}
                aria-label="আপনার উত্তর"
                className="field min-w-0 flex-1 text-lg"
                autoComplete="off"
                autoCapitalize="sentences"
              />
              {canMic ? (
                <button type="button" onClick={() => listen()} aria-pressed={micOn} aria-label="মাইকে বলে লিখুন" title="মাইকে বলে লিখুন" className={`btn-ghost px-3 ${micOn ? "animate-pulse !bg-flag" : ""}`}>
                  <Icon name="mic" />
                </button>
              ) : null}
              <button type="submit" disabled={busy || !input.trim()} className="btn-primary px-3 sm:px-4" aria-label="পাঠান">
                <Icon name="send" />
                <span className="max-sm:hidden">পাঠান</span>
              </button>
            </form>
          )}
          {canMic && !talk ? (
            <button type="button" onClick={startTalk} className="flex w-full items-center justify-center gap-2 text-sm font-bold text-brand hover:underline">
              <Icon name="talk" className="size-4" />
              না লিখে মুখে কথা বলি
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** The learner's message, with the corrections for it underneath. */
function UserBubble({ message, reply, checkedByAi }: { message: ChatMessage; reply?: ChatMessage; checkedByAi: boolean }) {
  const fixes = reply?.role === "bot" ? (reply.feedback ?? []) : [];
  const corrected = reply?.role === "bot" ? reply.corrected : null;
  const allGood = reply?.role === "bot" && checkedByAi && reply.source === "ai" && !fixes.length && !corrected;
  return (
    <div className="flex animate-rise flex-col items-end gap-1.5">
      <p className="max-w-[85%] rounded-2xl rounded-br-sm bg-ink px-4 pt-1.5 pb-2 text-lg text-white">{message.text}</p>
      {allGood ? (
        <span className="inline-flex animate-pop items-center gap-1 text-sm font-bold text-good">
          <Icon name="check" className="size-4" />
          একদম ঠিক
        </span>
      ) : null}
      {fixes.length || corrected ? (
        <div className="max-w-[85%] space-y-1 text-right">
          {corrected ? (
            <p className="font-bold text-good">
              {corrected} <SpeakButton text={corrected} className="align-middle" />
            </p>
          ) : null}
          {fixes.map((fx) => (
            <p key={fx.excerpt + fx.tip} className="text-sm">
              <span className="text-bad line-through">{fx.excerpt}</span> {fx.tip}
            </p>
          ))}
        </div>
      ) : null}
    </div>
  );
}

type HelpState = { kind: "word" | "simpler" | "explain"; key: string; data?: ChatHelp; error?: string; saved?: boolean };

function BotBubble({ message, name, showBn, canAsk, onAsk }: { message: ChatMessage; name: string; showBn: boolean; canAsk: boolean; onAsk: (question: string) => void }) {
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

  const quick = "text-sm font-bold hover:underline";
  return (
    <div className="flex animate-rise items-start gap-2.5">
      <Avatar name={name} className="size-9" />
      <div className="max-w-[85%] min-w-0 space-y-2">
        <div className="rounded-2xl rounded-tl-sm bg-paper px-4 pt-2 pb-2.5">
          <p className="text-lg">
            {parts.map((p, i) =>
              /^[A-Za-z]/.test(p) ? (
                <button key={i} type="button" onClick={() => open("word", p)} className={`rounded-sm hover:bg-flag ${help?.key === "word" + p ? "bg-flag" : ""}`}>
                  {p}
                </button>
              ) : (
                <span key={i}>{p}</span>
              )
            )}
          </p>
          {showBn && message.bn ? <p className="text-muted">{message.bn}</p> : null}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 text-muted">
          <SpeakButton text={message.text} className="-my-1 -ml-1" />
          <SpeakButton text={message.text} slow className="-my-1" />
          {canAsk ? (
            <>
              <button type="button" onClick={() => open("simpler", message.text)} className={`${quick} ${help?.kind === "simpler" ? "text-ink" : ""}`}>
                সহজ করে
              </button>
              <button type="button" onClick={() => open("explain", message.text)} className={`${quick} ${help?.kind === "explain" ? "text-ink" : ""}`}>
                বুঝিয়ে দিন
              </button>
            </>
          ) : null}
        </div>

        {help ? (
          <div className="animate-pop rounded-xl bg-soft px-4 py-2.5">
            {help.error ? (
              <p className="text-bad">{help.error}</p>
            ) : !help.data ? (
              <Dots />
            ) : (
              <>
                {help.kind === "explain" ? null : (
                  <p className="flex items-center gap-1 text-lg font-bold">
                    {help.data.en} <SpeakButton text={help.data.en} />
                  </p>
                )}
                <p>{help.data.bn}</p>
                {help.data.example ? (
                  <p className="text-sm">
                    {help.data.example} <SpeakButton text={help.data.example} className="align-middle" />
                  </p>
                ) : null}
                {help.kind === "word" ? (
                  <div className="mt-1.5 flex flex-wrap gap-x-4">
                    {user ? (
                      <button type="button" onClick={() => void save()} disabled={help.saved} className={`${quick} inline-flex items-center gap-1 text-brand disabled:text-good`}>
                        <Icon name={help.saved ? "check" : "bookmark"} className="size-4" />
                        {help.saved ? "রিভিশনে আছে" : "রিভিশনে রাখি"}
                      </button>
                    ) : null}
                    {canAsk ? (
                      <button type="button" onClick={() => onAsk(`How do I use "${help.data!.en}" in a sentence?`)} className={`${quick} text-brand`}>
                        বাক্যে কীভাবে বসে?
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </>
            )}
          </div>
        ) : null}

        {message.lookup?.length ? (
          <ul className="border-t-[1.5px] border-line">
            {message.lookup.map((l) => (
              <li key={l.en} className="flex items-center justify-between gap-2 border-b-[1.5px] border-line py-1">
                <span>
                  <b>{l.en}</b> <span className="text-muted">{l.bn}</span>
                </span>
                <SpeakButton text={l.en} />
              </li>
            ))}
          </ul>
        ) : null}
        {(message.tips ?? []).map((t) => (
          <p key={t} className="flex gap-2 text-sm">
            <Icon name="bulb" className="mt-0.5 text-deep" />
            {t}
          </p>
        ))}
      </div>
    </div>
  );
}
