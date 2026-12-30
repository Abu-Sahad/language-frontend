import type {
  SpeakingAi,
  SpeakingML,
  SpeakingModel,
  SpeakingPlanToday,
  SpeakingRange,
  SpeakingReport,
  SpeakingStats,
  TenseCheck,
  AnswerCheck,
  Basics,
  WordDaysOverview,
  WordDayTask,
  WordProgress,
  WordUseCheck,
  Level,
  ChapterDetail,
  Reference,
  StarterBook,
  SoundLesson,
  SoundSummary,
  WordPack,
  ChatMessage,
  ChatMode,
  ChatReply,
  ChatState,
  ChatStats,
  ChatTopic,
  MistakeList,
  TeacherInfo,
  LevelReport,
  SpeakingProgress,
  TeacherReply,
  TeacherTask,
  TeacherStage,
  PartnerInfo,
  PartnerReply,
  PhraseGroup,
  Conversation,
  ConversationSummary,
  DoneKind,
  GrammarSummary,
  GrammarTopic,
  JournalEntry,
  PlacementQuestion,
  PlacementResult,
  Story,
  StorySummary,
  WritingCheck,
  WritingPrompt,
  Dashboard,
  DayDetail,
  DeckSummary,
  Overview,
  ReviewAnswer,
  MemorySummary,
  ReviewWord,
  Sentence,
  Stats,
  Tips,
  DayProgress,
  Guide,
  Plan,
  Question,
  Starter,
  TestInfo,
  TestResult,
  User,
  Word,
  HardSound,
  LevelUp,
  NewWord,
  ScenarioReport,
  LevelTestAnswer,
  LevelTestModel,
  LevelTestStep,
  PastLevelTest,
  PracticeResult,
  SkillModel,
  SkillsOverview,
  SmartSession,
  Engagement,
  ListeningItem,
  ListeningResult,
  ListeningState,
  ListeningSummary,
  TodayMLPlan,
  VocabAnswer,
  VocabQuestion,
  VocabShelf,
  VocabularyList,
  WordNote,
  WordStory,
} from "./types";

/** Where the backend is. Only this site's own server calls it there. */
export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"
).replace(/\/$/, "");

/**
 * The browser asks this site itself, which passes `/api/…` on to the backend
 * (rewrites in next.config.ts). So it works from any address the site is opened
 * at, a phone on the same Wi-Fi included.
 */
const BASE = typeof window === "undefined" ? API_URL : "";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

/**
 * Calls the backend. A moment's trouble with the line or the server shouldn't
 * cost the learner their work, so a call that does no harm twice is made again:
 * reading, setting a value, and others marked `again`.
 */
async function call<T>(path: string, { again, ...init }: RequestInit & { again?: boolean }): Promise<T> {
  const safe = again ?? (!init.method || init.method === "GET" || init.method === "PUT");
  for (let tries = 1; ; tries++) {
    try {
      return await send<T>(path, init);
    } catch (e) {
      const passing = e instanceof ApiError && (e.status === 0 || e.status >= 500);
      if (!safe || !passing || tries === 3) throw e;
      await new Promise((r) => setTimeout(r, tries * 700));
    }
  }
}

/** On the server: chapters, lessons and lists, the same for every learner, kept a moment so that pages come quickly. */
const content = new Map<string, { body: Promise<unknown>; until: number }>();
const KEEP_MS = process.env.NODE_ENV === "production" ? 60_000 : 3_000;

function request<T>(path: string, options: RequestInit & { again?: boolean } = {}): Promise<T> {
  const shared = typeof window === "undefined" && !options.method && !path.startsWith("/api/users/");
  if (!shared) return call<T>(path, options);
  const kept = content.get(path);
  if (kept && kept.until > Date.now()) return kept.body as Promise<T>;
  const body = call<T>(path, options);
  content.set(path, { body, until: Date.now() + KEEP_MS });
  body.catch(() => content.delete(path));
  return body;
}

async function send<T>(path: string, init: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      cache: "no-store",
      ...init,
      headers: { "Content-Type": "application/json", ...init.headers },
    });
  } catch (e) {
    // fetch rejects with TypeError only for network failures; anything else
    // (e.g. Next.js's dynamic-rendering signal during build) must pass through.
    if (!(e instanceof TypeError)) throw e;
    throw new ApiError(
      0,
      "সার্ভার পর্যন্ত পৌঁছানো যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।"
    );
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, body.error ?? "সার্ভার উত্তর দিতে পারেনি। একটু পরে আবার চেষ্টা করুন।");
  }
  return body as T;
}

// Curriculum (read-only)
export const getPlan = () => request<Plan>("/api/plan");
export const getDay = (day: number) => request<DayDetail>(`/api/days/${day}`);
export const getStarter = () => request<Starter>("/api/starter");
export const getGuide = () => request<Guide>("/api/guide");
export const getWords = (upTo: number) =>
  request<{ upTo: number; words: Word[] }>(`/api/words?upTo=${upTo}`);
export const getTest = (id: number) =>
  request<{ test: TestInfo; questions: Question[] }>(`/api/tests/${id}`);

// Learner progress
export const createUser = (name: string) =>
  request<User>("/api/users", { method: "POST", body: JSON.stringify({ name }) });
export const getUser = (id: string) =>
  request<User>(`/api/users/${encodeURIComponent(id)}`);
/** Go on from this chapter; returns the new profile. */
export const setChapter = (id: string, n: number) =>
  request<User>(`/api/users/${encodeURIComponent(id)}/chapter`, { method: "PUT", body: JSON.stringify({ n }) });
export const saveDay = (
  id: string,
  day: number,
  data: { tasks: boolean[]; hours: number | null; note: string }
) =>
  request<DayProgress>(`/api/users/${encodeURIComponent(id)}/days/${day}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
export const saveTest = (id: string, testId: number, score: number, total: number) =>
  request<TestResult>(`/api/users/${encodeURIComponent(id)}/tests/${testId}`, {
    method: "POST",
    body: JSON.stringify({ score, total }),
  });

export const getTips = () => request<Tips>("/api/tips");
export const getOverview = () => request<Overview>("/api/overview");
export const getSentences = (upTo: number) =>
  request<{ upTo: number; sentences: Sentence[] }>(`/api/sentences?upTo=${upTo}`);

const userPath = (id: string) => `/api/users/${encodeURIComponent(id)}`;

export const deleteUser = (id: string) => request<void>(userPath(id), { method: "DELETE" });
export const getDashboard = (id: string) => request<Dashboard>(`${userPath(id)}/dashboard`);
export const getReview = (id: string) =>
  request<{ due: ReviewWord[]; deck: DeckSummary; stats: Stats; memory: MemorySummary }>(`${userPath(id)}/review`);
/** Puts all the words of a chapter in the learner's revision. */
export const addToDeck = (id: string, chapter: number) =>
  request<{ added: number; due: ReviewWord[]; deck: DeckSummary; memory: MemorySummary }>(`${userPath(id)}/deck`, {
    method: "POST",
    body: JSON.stringify({ chapter }),
  });
export const answerReview = (id: string, en: string, correct: boolean) =>
  request<ReviewAnswer>(`${userPath(id)}/review`, {
    method: "POST",
    body: JSON.stringify({ en, correct }),
  });
export const logPractice = (id: string, kind: "sentence" | "dictation" | "speech") =>
  request<{ xp: number }>(`${userPath(id)}/practice`, {
    method: "POST",
    body: JSON.stringify({ kind }),
  });

// Library
export const getBasics = () => request<Basics>("/api/basics");
export const getGrammarList = () => request<GrammarSummary[]>("/api/grammar");
export const getGrammar = (slug: string) => request<GrammarTopic>(`/api/grammar/${encodeURIComponent(slug)}`);
export const getConversations = () => request<ConversationSummary[]>("/api/conversations");
export const getConversation = (slug: string) =>
  request<Conversation>(`/api/conversations/${encodeURIComponent(slug)}`);
export const getStories = () => request<StorySummary[]>("/api/reading");
export const getStory = (slug: string) => request<Story>(`/api/reading/${encodeURIComponent(slug)}`);
export const getPlacement = () => request<PlacementQuestion[]>("/api/placement");
export const submitPlacement = (answers: number[], userId?: string) =>
  request<PlacementResult>("/api/placement", { method: "POST", body: JSON.stringify({ answers, userId }) });
export const getPrompts = () => request<WritingPrompt[]>("/api/writing/prompts");
export const checkWriting = (text: string) =>
  request<WritingCheck>("/api/writing/check", { method: "POST", body: JSON.stringify({ text }) });
export const getJournal = (id: string) =>
  request<{ entries: JournalEntry[]; stats: { entries: number; words: number } }>(`${userPath(id)}/journal`);
export const saveJournal = (id: string, prompt: string, text: string) =>
  request<{ id: number; xp: number; check: WritingCheck }>(`${userPath(id)}/journal`, {
    method: "POST",
    body: JSON.stringify({ prompt, text }),
  });
export const deleteJournal = (id: string, entryId: number) =>
  request<void>(`${userPath(id)}/journal/${entryId}`, { method: "DELETE" });
export const markDone = (id: string, kind: DoneKind, slug: string, score?: number, total?: number) =>
  request<{ xp: number }>(`${userPath(id)}/done`, {
    method: "POST",
    again: true, // the server counts a finished lesson once
    body: JSON.stringify({ kind, slug, score, total }),
  });

// Phrasebook & chat bot
export const getPhrases = () => request<PhraseGroup[]>("/api/phrases");
export const getSounds = () => request<SoundSummary[]>("/api/sounds");
export const getSound = (id: string) => request<SoundLesson>(`/api/sounds/${encodeURIComponent(id)}`);
export const getWordPacks = () => request<WordPack[]>("/api/wordpacks");
export const getLevels = () => request<Level[]>("/api/levels");
export const getChapter = (n: number) => request<ChapterDetail>(`/api/chapters/${n}`);
export const getReferences = () => request<Reference[]>("/api/references");
export const getStarterBooks = () => request<StarterBook[]>("/api/books");
export const getChatTopics = () => request<{ ai: boolean; topics: ChatTopic[] }>("/api/chat/topics");
export const getChatHistory = (id: string, topic: string) =>
  request<{ messages: ChatMessage[]; stats: ChatStats }>(`${userPath(id)}/chat?topic=${encodeURIComponent(topic)}`);
export const clearChatHistory = (id: string, topic: string) =>
  request<void>(`${userPath(id)}/chat?topic=${encodeURIComponent(topic)}`, { method: "DELETE" });
// Site search
export type SearchLesson = { kind: string; icon: string; title: string; titleBn: string; href: string };
export type SearchResult = {
  q: string;
  lessons: SearchLesson[];
  words: { en: string; bn: string; tags: string[]; day: number | null; past: string | null }[];
  phrases: { en: string; bn: string; group: string; href: string }[];
};
export const searchSite = (q: string, signal?: AbortSignal) =>
  request<SearchResult>(`/api/search?q=${encodeURIComponent(q)}`, { signal });

// AI speaking partner
/** `about`: the topic, a full lesson or a chapter; neither is free talk. */
export type TalkAbout = { day: number | null; chapter: number | null };
export const getPartners = (userId: string | null | undefined, about: TalkAbout) =>
  request<PartnerInfo>(`/api/partners?userId=${encodeURIComponent(userId ?? "")}&day=${about.day ?? ""}&chapter=${about.chapter ?? ""}`);
export const partnerTalk = (body: TalkAbout & {
  partner: string;
  level: number;
  turn: number;
  history: { role: "user" | "bot"; text: string }[];
  start?: boolean;
  text?: string;
  userId?: string;
  name?: string;
  memory?: string[];
}) => request<PartnerReply>("/api/partner/talk", { method: "POST", body: JSON.stringify(body) });
export const partnerEnd = (body: TalkAbout & { userId?: string; turns: number }) =>
  request<{ done: boolean; xp: number }>("/api/partner/end", { method: "POST", body: JSON.stringify(body) });
export const forgetPartnerFact = (id: string, factId: number) =>
  request<void>(`${userPath(id)}/partner-memory/${factId}`, { method: "DELETE" });
export const clearPartnerMemory = (id: string) => request<void>(`${userPath(id)}/partner-memory`, { method: "DELETE" });

export const sendChat = (body: {
  topic: string;
  mode: ChatMode;
  userId?: string;
  start?: boolean;
  text?: string;
  state?: ChatState;
  history?: { role: "user" | "bot"; text: string }[];
  scenario?: string;
}) => request<ChatReply>("/api/chat", { method: "POST", body: JSON.stringify(body) });

export type ChatHelp = { en: string; bn: string; example: string; source: "dictionary" | "ai" };
const helpCache = new Map<string, Promise<ChatHelp>>();
/** Meaning of a tapped word, a simpler version, or a Bangla explanation of a message (cached). */
export function chatHelp(ask: "word" | "simpler" | "explain", text: string, context?: string) {
  const key = `${ask}|${text.toLowerCase()}|${ask === "word" ? "" : context ?? ""}`;
  let p = helpCache.get(key);
  if (!p) {
    p = request<ChatHelp>("/api/chat/help", { method: "POST", body: JSON.stringify({ ask, text, context }) });
    p.catch(() => helpCache.delete(key));
    helpCache.set(key, p);
  }
  return p;
}
export const saveWord = (id: string, en: string, bn: string) =>
  request<{ ok: boolean }>(`${userPath(id)}/words`, { method: "POST", body: JSON.stringify({ en, bn }) });

// ---------- Mistakes notebook ----------

export const getMistakes = (id: string) => request<MistakeList>(`${userPath(id)}/mistakes`);

export const markMistake = (id: string, mistakeId: number, action: "fixed" | "missed" | "hide" | "reset") =>
  request<{ xp: number; days?: number | null; learnt?: boolean; next?: string | null }>(`${userPath(id)}/mistakes/${mistakeId}`, { method: "POST", body: JSON.stringify({ action }) });

// ---------- AI teacher ----------

export const getTeacherLessons = (userId?: string) =>
  request<TeacherInfo>(`/api/teacher/lessons${userId ? `?userId=${encodeURIComponent(userId)}` : ""}`);

export const teacherTalk = (body: {
  lesson: string;
  level: number;
  stage: TeacherStage;
  stageTurns: number;
  total: number;
  tries: number;
  task: TeacherTask | null;
  history: { role: "user" | "bot"; text: string }[];
  start?: boolean;
  text?: string;
  userId?: string;
  name?: string;
  notes?: string[];
}) => request<TeacherReply>("/api/teacher/talk", { method: "POST", body: JSON.stringify(body) });

export const teacherEnd = (body: { userId?: string; lesson: string; answers: number; correct: number; finished: boolean }) =>
  request<{ done: boolean; xp: number }>("/api/teacher/end", { method: "POST", body: JSON.stringify(body) });

export const forgetTeacherNote = (id: string, noteId: number) => request<void>(`${userPath(id)}/teacher-notes/${noteId}`, { method: "DELETE" });

export type AskAnswer = { answer: string; examples: { en: string; bn: string }[]; followUps: string[] };
export const askTeacher = (body: { question: string; page?: string; selection?: string; level?: number; history?: { role: "user" | "bot"; text: string }[] }) =>
  request<AskAnswer>("/api/teacher/ask", { method: "POST", body: JSON.stringify(body) });

export const teacherAssess = (body: { userId?: string; history: { role: "user" | "bot"; text: string }[] }) =>
  request<{ report: LevelReport; xp: number }>("/api/teacher/assess", { method: "POST", body: JSON.stringify(body) });
export const getSpeaking = (id: string) => request<SpeakingProgress>(`${userPath(id)}/speaking`);

// Speech with Whisper (AI listening and pronunciation scores)
export type Transcript = { text: string; words: { word: string; start: number; end: number }[]; duration: number; confidence: number };
export type WordMark = { word: string; status: "ok" | "close" | "missed" | "skipped"; heard: string | null };
export type SpeechAssessment = {
  target: string;
  heard: string;
  words: WordMark[];
  extra: string[];
  scores: { overall: number; accuracy: number; fluency: number; clarity: number };
  wpm: number;
  pauses: { after: string; seconds: number }[];
  seconds: number;
  tips: { sound: string; tip: string; words: string[] }[];
  verdict: "great" | "good" | "retry" | "silent";
};

let speechStatusCache: Promise<{ whisper: boolean }> | null = null;
/** Whether the server can listen with Whisper. Asked once per page load. */
export function speechStatus() {
  speechStatusCache ??= request<{ whisper: boolean }>("/api/speech/status").catch(() => {
    speechStatusCache = null;
    return { whisper: false };
  });
  return speechStatusCache;
}

const audioInit = (audio: Blob): RequestInit => ({
  method: "POST",
  body: audio,
  headers: { "Content-Type": audio.type || "audio/webm" },
});
/** Where a mic answer came from, for the speaking report. */
export type SpeechSrc = "partner" | "teacher" | "chat" | "drill" | "words" | "shadow" | "mistakes" | "ask" | "pron" | "check" | "other";
export const transcribeSpeech = (userId: string, audio: Blob, opts: { lang?: "en" | "bn"; hint?: string; src?: SpeechSrc } = {}) =>
  request<Transcript>(
    `/api/speech/transcribe?${new URLSearchParams({ userId, lang: opts.lang ?? "en", ...(opts.hint ? { hint: opts.hint.slice(0, 200) } : {}), ...(opts.src ? { src: opts.src } : {}) })}`,
    audioInit(audio)
  );
export const assessSpeech = (userId: string, audio: Blob, target: string) =>
  request<SpeechAssessment>(`/api/speech/assess?${new URLSearchParams({ userId, target })}`, audioInit(audio));
/** What the browser's recognizer heard (no audio), for the speaking report. */
export const logSpeechEvent = (body: { userId: string; src: SpeechSrc; text: string; seconds: number }) =>
  request<void>("/api/speech/event", { method: "POST", body: JSON.stringify(body) });

// Speaking analysis: statistics, the day's report and the next day's plan
export const getSpeakingStats = (id: string, days: SpeakingRange) => request<SpeakingStats>(`${userPath(id)}/speaking/stats?days=${days}`);
export const getSpeakingML = (id: string) => request<SpeakingML>(`${userPath(id)}/speaking/ml`);
export const getSpeakingModel = () => request<SpeakingModel>("/api/speaking/model");
export const getSpeakingReport = (id: string, date?: string) =>
  request<SpeakingReport>(`${userPath(id)}/speaking/report${date ? `?date=${encodeURIComponent(date)}` : ""}`);
export const makeSpeakingAi = (id: string, date: string) =>
  request<{ ai: SpeakingAi }>(`${userPath(id)}/speaking/report/ai`, { method: "POST", body: JSON.stringify({ date }) });
export const getSpeakingPlan = (id: string) => request<SpeakingPlanToday>(`${userPath(id)}/speaking/plan`);

// Hard sounds, role-play reports, words from practice, diary level-up, reminders
export const getHardSounds = (id: string) => request<{ sounds: HardSound[]; attempts: number }>(`${userPath(id)}/sounds`);
export const scenarioReport = (body: { scenario: string; history: { role: "user" | "bot"; text: string }[]; userId?: string }) =>
  request<{ report: ScenarioReport; xp: number }>("/api/partner/report", { method: "POST", body: JSON.stringify(body) });
export const harvestWords = (body: { userId?: string; lines: { role: "user" | "bot"; text: string; corrected?: string | null; board?: string }[] }) =>
  request<{ words: NewWord[]; added: number }>("/api/words/harvest", { method: "POST", body: JSON.stringify(body) });
export const saveWords = (id: string, words: { en: string; bn: string }[]) =>
  request<{ added: number }>(`${userPath(id)}/words/many`, { method: "POST", body: JSON.stringify({ words }) });
export const levelUpWriting = (text: string, level: number, userId?: string) =>
  request<LevelUp>("/api/journal/levelup", { method: "POST", body: JSON.stringify({ text, level, userId }) });
export const getPushKey = () => request<{ publicKey: string }>("/api/push/key");
export const getPushSubs = (id: string) => request<{ subs: { endpoint: string; remindAt: string }[] }>(`${userPath(id)}/push`);
export const savePush = (id: string, subscription: PushSubscriptionJSON, remindAt: string) =>
  request<{ ok: boolean }>(`${userPath(id)}/push`, { method: "POST", body: JSON.stringify({ subscription, remindAt }) });
export const testPush = (id: string, endpoint: string) =>
  request<{ ok: boolean }>(`${userPath(id)}/push/test`, { method: "POST", body: JSON.stringify({ endpoint }) });
export const deletePush = (id: string, endpoint: string) =>
  request<void>(`${userPath(id)}/push`, { method: "DELETE", body: JSON.stringify({ endpoint }) });

// Daily word task
export const getWordDays = (id: string) => request<WordDaysOverview>(`${userPath(id)}/word-days`);
export const getWordDay = (id: string, day: number) => request<WordDayTask>(`${userPath(id)}/word-days/${day}`);
export const saveWordStep = (id: string, day: number, body: { en: string; stage: number } | { en: string; check: true }) =>
  request<WordProgress>(`${userPath(id)}/word-days/${day}`, { method: "POST", body: JSON.stringify(body) });
export const setWordGoal = (id: string, goal: number) =>
  request<{ goal: number }>(`${userPath(id)}/word-goal`, { method: "PUT", body: JSON.stringify({ goal }) });
export const checkWordUse = (body: { userId: string; day: number; en: string; sentence: string }) =>
  request<WordUseCheck>("/api/words/use", { method: "POST", body: JSON.stringify(body) });

// The vocabulary page
/** Every word from zero to C1. The browser may keep it for a while: it is the same for everyone. */
export const getVocabulary = () => request<VocabularyList>("/api/vocabulary", { cache: "default" });
export const getShelf = (id: string) => request<VocabShelf>(`${userPath(id)}/vocabulary`);
export const markVocab = (id: string, words: string[], mark: "read" | "known" | null) =>
  request<{ marked: number }>(`${userPath(id)}/vocabulary/mark`, { method: "PUT", body: JSON.stringify({ words, mark }) });
export const getVocabPractice = (id: string, from: string, n = 10) =>
  request<{ from: string; items: VocabQuestion[] }>(`${userPath(id)}/vocabulary/practice?${new URLSearchParams({ from, n: String(n) })}`);
export const answerVocab = (id: string, body: { en: string; ok: boolean; kind: VocabQuestion["kind"]; picked?: string }) =>
  request<VocabAnswer>(`${userPath(id)}/vocabulary/answer`, { method: "POST", body: JSON.stringify(body) });
export const explainWord = (id: string, en: string) =>
  request<WordNote>(`${userPath(id)}/vocabulary/explain`, { method: "POST", body: JSON.stringify({ en }) });
export const makeWordStory = (id: string, words: string[]) =>
  request<WordStory>(`${userPath(id)}/vocabulary/story`, { method: "POST", body: JSON.stringify({ words }) });
export const checkWordSentence = (id: string, en: string, sentence: string) =>
  request<WordUseCheck>(`${userPath(id)}/vocabulary/sentence`, { method: "POST", body: JSON.stringify({ en, sentence }) });

export const checkAnswer = (body: { userId: string; question: string; text: string; level: number }) =>
  request<AnswerCheck>("/api/answer/check", { method: "POST", body: JSON.stringify(body) });
export const checkTense = (body: { userId: string; tense: string; prompt: string; sentence: string }) =>
  request<TenseCheck>("/api/tense/check", { method: "POST", body: JSON.stringify(body) });

// Adaptive level test (IRT)
export const levelTestNext = (answers: LevelTestAnswer[]) =>
  request<LevelTestStep>("/api/level-test/next", { method: "POST", body: JSON.stringify({ answers }) });
export const saveLevelTest = (userId: string, answers: LevelTestAnswer[]) =>
  request<{ saved: boolean }>("/api/level-test/save", { method: "POST", body: JSON.stringify({ userId, answers }) });
export const getLevelTests = (id: string) => request<{ tests: PastLevelTest[] }>(`${userPath(id)}/level-tests`);
export const getLevelTestModel = () => request<LevelTestModel>("/api/level-test/model");

// Grammar skill model and Smart Practice
export const getSkills = (id: string) => request<SkillsOverview>(`${userPath(id)}/skills`);
export const getSmartPractice = (id: string, skill?: string) =>
  request<SmartSession>(`${userPath(id)}/practice/smart${skill ? `?skill=${encodeURIComponent(skill)}` : ""}`);
export const answerPractice = (id: string, item: string, choice: number, source: "practice" | "quiz" = "practice") =>
  request<PracticeResult>(`${userPath(id)}/practice/answer`, { method: "POST", body: JSON.stringify({ item, choice, source }) });
export const reportPractice = (id: string, item: string) =>
  request<{ ok: boolean; removed: boolean }>(`${userPath(id)}/practice/report`, { method: "POST", body: JSON.stringify({ item }) });
export const getSkillModel = () => request<SkillModel>("/api/skills/model");

// Listening (IRT), engagement and today's ML plan
export const getListeningList = () => request<ListeningSummary[]>("/api/listening");
export const getListeningItem = (item: string) => request<ListeningItem>(`/api/listening/${encodeURIComponent(item)}`);
export const getListeningState = (id: string) => request<ListeningState>(`${userPath(id)}/listening`);
export const answerListening = (id: string, item: string, answers: number[], plays: number) =>
  request<ListeningResult>(`${userPath(id)}/listening/${encodeURIComponent(item)}/answer`, { method: "POST", body: JSON.stringify({ answers, plays }) });
export const getEngagement = (id: string) => request<Engagement>(`${userPath(id)}/engagement`);
export const getTodayPlan = (id: string) => request<TodayMLPlan>(`${userPath(id)}/today-plan`);
