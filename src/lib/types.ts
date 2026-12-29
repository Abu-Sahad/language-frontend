export type Word = { en: string; bn: string; day?: number };
export type Example = { en: string; bn: string };

export type Phase = {
  id: number;
  title: string;
  titleBn: string;
  days: [number, number];
  goalBn: string;
};

/** A week of the plan, like a coursebook unit: a theme, a goal and the week's can-do list. */
export type WeekUnit = {
  n: number;
  days: [number, number];
  level: string;
  title: string;
  titleBn: string;
  goalBn: string;
  grammarBn: string;
  canDo: string[];
};

/** What a lesson day adds to its grammar and words: model dialogue, phrases, a second point, the typical mistake, a sound. */
export type DayLesson = {
  canDo: string;
  plus: { titleBn: string; formula: string; explainBn: string; examples: Example[] } | null;
  mistake: { wrong: string; right: string; whyBn: string };
  pron: { sound: string | null; tipBn: string; examples: string[] };
  phrases: Example[];
  dialogue: { titleBn: string; lines: { who: string; en: string; bn: string }[] };
};

/** A tense in the tense drill, with when it's learned. */
export type TenseInfo = { id: string; day: number; name: string; nameBn: string; formula: string; useBn: string; negBn: string; qBn: string };
export type TenseItem = {
  id: string;
  tense: string;
  /** What the learner sees: a Bangla sentence (say), an English sentence (forms), or nothing (ladder: the cue). */
  prompt?: string;
  hint?: string;
  task?: string;
  kind?: "neg" | "q";
  cueEn?: string;
  cueBn?: string;
  answers: string[];
  model: string;
  whyBn: string;
};
export type TenseDrill = {
  focus: string[];
  known: TenseInfo[];
  upcoming: TenseInfo[];
  say: TenseItem[];
  forms: TenseItem[];
  ladder: { start: string; startBn: string; steps: TenseItem[] } | null;
  open: { id: string; tense: string; promptBn: string; sample: string }[];
};
/** One answer to a question about the learner's own life, looked at by the AI. */
export type AnswerCheck = { correct: boolean; corrected: string; tipBn: string; better: string };
export type TenseCheck = { rightTense: boolean; correct: boolean; corrected: string; tipBn: string; ai: boolean };

export type TestInfo = {
  id: number;
  day: number;
  title: string;
  coversDays: [number, number];
};

export type DaySummary = {
  day: number;
  type: "lesson" | "review" | "final";
  title: string;
  titleBn: string;
  phase: number;
  week: number;
  canDo: string | null;
  testId: number | null;
};

export type Plan = { phases: Phase[]; weeks: WeekUnit[]; tests: TestInfo[]; days: DaySummary[] };

export type Verb = { n: number; present: string; past: string; bn: string; example: string; pastExample: string };

export type DayDetail = {
  day: number;
  /** The chapter this lesson belongs to. */
  chapter: number;
  type: "lesson" | "review" | "final";
  title: string;
  titleBn: string;
  testId?: number;
  grammar?: {
    formula: string;
    explainBn: string;
    examples: Example[];
  };
  words: Word[];
  extraBn?: string;
  verbs: [number, number] | null;
  verbsShowPast?: boolean;
  starter?: string;
  reviewDays?: [number, number];
  write: string;
  speak: string;
  phase: Phase;
  week: WeekUnit;
  lesson: DayLesson | null;
  tense: TenseDrill;
  verbList: Verb[];
  reviewWords: Word[];
  checklist: string[];
  extras: DayExtras | null;
  prev: number | null;
  next: number | null;
};

export type DayExercise =
  | { type: "choice"; q: string; options: string[]; answer: number; whyBn?: string; speak?: string; fromDay?: number }
  | { type: "order"; bn: string; words: string[]; answer: string; en: string }
  | { type: "type"; bn: string; accept: string[]; fromDay?: number };

export type DayMore = { kind: "sounds" | "words" | "chat"; slug: string; icon: string; label: string; labelBn: string; href: string; minutes: number };

export type DayExtras = {
  /** Example sentence for each of the day's words, keyed by the English word. */
  examples: Record<string, string>;
  exercises: DayExercise[];
  more: DayMore[];
};

export type DayStatus = "not_started" | "partial" | "done";

export type DayProgress = {
  tasks: boolean[];
  hours: number | null;
  note: string;
  status: DayStatus;
  updatedAt: string;
};

export type TestResult = {
  last: number;
  total: number;
  best: number;
  attempts: number;
  takenAt: string;
};

export type Stats = {
  /** This week's plan from the latest speaking level check. */
  plan?: { at: string; items: PlanItem[] } | null;
  /** Daily word task: words a day, and per plan day [learnt, target]. */
  wordGoal?: number;
  wordDays?: Record<string, [number, number]>;
  xp: number;
  level: number;
  levelXp: number;
  levelSize: number;
  streak: number;
  bestStreak: number;
  activeToday: boolean;
  daysDone: number;
  totalHours: number;
  wordsStarted: number;
  wordsLearned: number;
  wordsMastered: number;
  wordsDue: number;
  /** Missing in profiles cached by older versions. */
  today?: TodayActivity;
  /** Corrected messages not yet practised (missing in older cached profiles). */
  mistakesOpen?: number;
};

/** `mistakes`: own mistakes said right today. */
export type TodayActivity = { xp: number; reviews: number; talk: number; chat: number; journal: number; teacher?: number; mistakes?: number };

/** One piece of today's new lessons. A full lesson has its number in `lesson`. */
export type PathUnit = {
  id: string;
  kind: "basics" | "grammar" | "plan" | "words" | "phrases" | "sounds" | "reading" | "listening" | "conversation" | "chapter" | "level";
  slug: string;
  chapter: number;
  label: string;
  labelBn: string | null;
  href: string;
  minutes: number;
  lesson?: number;
  done: boolean;
};
/** Where the learner is in the course and what today holds (backend/src/path.js). */
export type Path = {
  /** null: the whole course is done. */
  level: number | null;
  /** null: only the level-up test is left. */
  chapter: number | null;
  today: PathUnit[];
  /** The full lesson (1–45) of today, or the next one on the way. */
  lesson: number;
  class: { id: string; label: string; labelBn: string | null; href: string; done: boolean } | null;
  /** `optional`: the first chapters, where a phone call can wait. */
  call: { href: string; labelBn: string | null; optional: boolean };
  /** The chapter's writing task. */
  write: string | null;
};

export type User = {
  id: string;
  name: string;
  createdAt: string;
  progress: Record<string, DayProgress>;
  tests: Record<string, TestResult>;
  stats: Stats;
  /** Placement test score (0–15), if taken. */
  placement: number | null;
  /** Roadmap level (0 Starter … 6 C1) from the latest smart level test, or null. */
  testLevel: number | null;
  /** Slugs of finished library lessons, by kind. */
  done: Record<DoneKind, string[]>;
  /** The chapter the learner began (or chose to go on) from. */
  startChapter: number;
  path: Path;
};

/**
 * `day`: the full lesson it's from (0: none), `from`: else the word list it's from (null: added by the learner).
 * `recall`: the memory model's chance (0–100) the learner still remembers it now; null before the first review.
 */
export type ReviewWord = { en: string; bn: string; example: string | null; day: number; from: string | null; box: number; recall?: number | null };
/** The learner's word memory, from the memory model (half-life regression). */
export type MemorySummary = {
  words: number;
  recallNow: number | null;
  recallInWeek: number | null;
  atRisk: number;
  /** How much longer than an average learner they keep words (1 = average). */
  factor: number;
  reviews: number;
  target: number;
};
export type DeckSummary = { boxes: number[]; upcoming: { date: string; n: number }[] };
export type ReviewAnswer = { en: string; box: number; dueOn: string; days: number; xp: number };

export type Badge = { id: string; icon: string; title: string; hint: string; earned: boolean };

export type Dashboard = {
  stats: Stats;
  activity: { date: string; xp: number }[];
  tests: { testId: number; score: number; total: number; takenAt: string }[];
  deck: DeckSummary;
  hardest: { en: string; bn: string; wrong: number; right: number }[];
  badges: Badge[];
  journal: { entries: number; words: number };
  libraryTotals: Record<"grammar" | "conversations" | "reading" | "listening" | "basics" | "sounds" | "wordPacks" | "phraseGroups" | "levels" | "chapters", number>;
  chat: ChatStats;
};

export type Sentence = { en: string; bn: string; day: number };

export type Overview = {
  days: number;
  lessons: number;
  words: number;
  verbs: number;
  sentences: number;
  tests: number;
  mistakes: number;
  phrases: number;
  grammar: number;
  conversations: number;
  reading: number;
  listening?: number;
  phrasebook: number;
  chatTopics: number;
  sounds: number;
  wordPacks: number;
  packWords: number;
  /** Every word of the vocabulary page. */
  vocabulary: number;
  levels: number;
};

export type Tips = {
  principles: { icon: string; title: string; en: string; bodyBn: string }[];
  mistakes: { wrong: string; right: string; whyBn: string }[];
  pronunciation: { sound: string; tipBn: string; examples: string[] }[];
  tenses: {
    name: string;
    nameBn: string;
    useBn: string;
    positive: string;
    negative: string;
    question: string;
    exampleBn: string;
  }[];
  situations: { icon: string; title: string; phrases: [string, string][] }[];
  faq: { q: string; a: string }[];
};

export type Question = {
  id: number;
  prompt: string;
  promptLang: "bn" | "en";
  askBn: string;
  options: string[];
  answer: number;
  speak: string;
};

export type Starter = {
  goldenRule: {
    bn: { sentence: string; pattern: string };
    en: { sentence: string; pattern: string };
    tipBn: string;
  };
  pronouns: {
    subject: string;
    subjectBn: string;
    object: string;
    objectBn: string;
    possessive: string;
    possessiveBn: string;
    own: string;
    example: string;
    exampleBn: string;
  }[];
  beHaveDo: {
    verb: string;
    present: string;
    past: string;
    meaningBn: string;
    examples: Example[];
  }[];
  questionWords: { word: string; bn: string; example: string; exampleBn: string }[];
  formulas: { id: number; formula: string; en: string; bn: string }[];
  verbs: Verb[];
  glueWords: { group: string; groupBn: string; items: [string, string][] }[];
  survivalPhrases: Example[];
};

export type Guide = {
  resources: { name: string; useBn: string; startDay: number }[];
  dailyChecklist: string[];
  reviewChecklist: string[];
};

export type QuizQuestion = { q: string; options: string[]; answer: number; whyBn?: string };

/** `day`: the lesson (পাঠ) that practises it, if any; `chapter`: the chapter it belongs to. */
export type GrammarSummary = { slug: string; title: string; titleBn: string; day: number | null; level?: string; area?: string; chapter?: number; summaryBn: string };
/**
 * One exercise of a lesson; `item`: its name in the practice bank, so that answers count for the grammar map.
 * `from`: the lesson it comes from, to look at again after a wrong answer.
 * `listen`: the voice reads `say` and nothing of it is written, except `show`.
 */
export type Exercise =
  | { type: "listen"; say: string; ask: string; show?: string; options: string[]; hints?: string[]; answer: number; whyBn?: string }
  | { type: "choice"; q: string; bn: string; options: string[]; answer: number; whyBn: string; item?: string; from?: { href: string; label: string } }
  | { type: "fix"; words: string[]; wrong: number; right: string; whyBn: string }
  | { type: "order"; bn: string; tiles: string[]; accept: string[]; sentence: string }
  | { type: "type"; bn: string; hint: string; accept: string[] };
/** A paragraph, examples ([English, Bangla]), a table, a tip or the place of the moving picture. */
export type LessonBlock = { p: string } | { examples: [string, string][] } | { table: { head: string[] | null; rows: string[][] } } | { note: string } | { scene: true };
/** A grammar lesson in full. *word* in a text is marked with the highlighter. */
export type Lesson = {
  intro: string;
  sections: { title: string; blocks: LessonBlock[] }[];
  mistakes: { wrong: string; right: string; whyBn: string }[];
  say: { taskBn: string; starters: string[] };
  exercises: Exercise[];
};
export type GrammarTopic = GrammarSummary & {
  lesson: Lesson | null;
  explainBn: string[];
  rules: [string, string][];
  examples: [string, string][];
  tipBn: string;
  quiz: QuizQuestion[];
  prev: GrammarSummary | null;
  next: GrammarSummary | null;
};

export type ConversationSummary = {
  slug: string;
  icon: string;
  title: string;
  titleBn: string;
  day: number | null;
  level?: string;
  lines: number;
};
export type Conversation = Omit<ConversationSummary, "lines"> & {
  roles: { A: string; B: string };
  lines: ["A" | "B", string, string][];
  prev: ConversationSummary | null;
  next: ConversationSummary | null;
};

export type StorySummary = {
  slug: string;
  icon: string;
  title: string;
  titleBn: string;
  level: string;
  day: number | null;
  words: number;
};
export type Story = Omit<StorySummary, "words"> & {
  sentences: [string, string][];
  questions: QuizQuestion[];
  prev: StorySummary | null;
  next: StorySummary | null;
};

export type Basics = {
  alphabet: { upper: string; lower: string; nameBn: string; soundBn: string; word: string; wordBn: string }[];
  phonics: { pattern: string; soundBn: string; examples: string[] }[];
  numbers: { n: string; en: string; bn: string }[];
  numberTipsBn: string[];
  ordinals: [string, string, string][];
  days: [string, string][];
  months: [string, string][];
  time: [string, string][];
  /** Each word with its Bangla and a sentence. */
  groups: { id: string; icon: string; title: string; introBn?: string; taskBn?: string; words: [string, string, string?][] }[];
  /** The words of each section one by one, for practice: a group's id, "numbers" or "time". */
  drills: Record<string, Word[]>;
};


export type PlacementQuestion = { section: "basics" | "phase1" | "phase2"; q: string; options: string[] };
export type PlacementResult = {
  score: number;
  total: number;
  correct: number[];
  chapter: number;
  basicsFirst: boolean;
  level: string;
  adviceBn: string;
};

export type WritingCheck = {
  feedback: { kind: "capital" | "punctuation" | "grammar"; tip: string; excerpt: string }[];
  words: number;
  sentences: number;
  uniqueWords: number;
  usedWords: string[];
};
export type JournalEntry = { id: number; prompt: string; text: string; words: number; createdAt: string };
export type WritingPrompt = { chapter: number; en: string; bn: string };
export type DoneKind = "wordday" | "grammar" | "reading" | "conversation" | "basics" | "sounds" | "words" | "phrases" | "level" | "exercise" | "talk" | "class" | "scenario" | "chapter" | "listening" | "speak";

// ---------- Pronunciation, word packs, level roadmap ----------

export type SoundSummary = { id: string; icon: string; title: string; titleBn: string; level: string };
export type SoundLesson = SoundSummary & {
  /** The drill's question, when it isn't "which word did you hear?". */
  askBn?: string;
  howBn: string[];
  /** Minimal pairs: [word, bn, word, bn]. */
  pairs?: [string, string, string, string][];
  /** [word to say, choices, right choice]. */
  drill?: [string, string[], number][];
  practice: [string, string][];
  prev: SoundSummary | null;
  next: SoundSummary | null;
};

export type WordPack = { id: string; level: string; icon: string; title: string; titleBn: string; words: { en: string; bn: string; example: string }[] };

export type LessonKind = "basics" | "grammar" | "reading" | "conversation" | "sounds" | "words" | "plan" | "listening" | "phrases";
/** A lesson: a numbered page of its chapter. `review`: a full lesson that brings back the ones before it. */
export type LevelStep = { kind: LessonKind; slug: string; label: string; labelBn: string; minutes: number; href: string; review?: boolean };
/** What a chapter has besides its lessons: a talk with the AI or a page to use. */
export type LiveLink = { kind: "chat" | "scenario" | "page"; slug?: string; label: string; labelBn: string; href: string };
export type ChapterSummary = { n: number; level: number; icon: string; title: string; titleBn: string; goalBn: string };
/** A chapter as the contents page and the progress code need it. */
export type ChapterOutline = ChapterSummary & { steps: LevelStep[] };
/** The course as every page has it (the chapter tabs, the progress): names only. */
export type CourseLevel = { id: number; code: string; titleBn: string; chapters: { n: number; level: number; title: string; titleBn: string; steps: LevelStep[] }[] };
export type CourseChapter = CourseLevel["chapters"][number];
/** `chapters`: the first and the last chapter that cites a syllabus book. */
export type Reference = { id: string; kind: "syllabus" | "further"; bd?: boolean; title: string; by: string; whyBn: string; chapters: [number, number] | null };
/** A starter book: which lessons here teach each unit ("1–2", "App. 4"). */
export type StarterBook = {
  id: string;
  title: string;
  by: string;
  whyBn: string;
  units: number;
  rows: { units: string; lessons: (LevelStep & { chapter: number })[] }[];
};
export type ChapterQuestion = QuizQuestion & { item?: string };
/** From earlier chapters: lines to say in English, and questions with the lesson each comes from. */
export type WarmUp = {
  say: { bn: string; en: string; chapter: number }[];
  questions: (ChapterQuestion & { from: { href: string; label: string } })[];
};
export type ChapterDetail = ChapterOutline & {
  live: LiveLink[];
  sceneBn: string;
  canDo: string[];
  /** Tap-to-build patterns: {0}, {1} in the text are filled from slots[0], slots[1] ([en, bn] pairs). */
  frames: { en: string; bn: string; slots: [string, string][][] }[];
  hookBn: string;
  /** [question, Bangla, how to start the answer]. */
  talk: [string, string, string][];
  write: [string, string];
  /** `source`: where the wording was checked, when not Project Gutenberg (not shown). */
  quote: { en: string; bn: string; by: string; work: string; noteBn: string; source?: string };
  levelCode: string;
  levelTitleBn: string;
  lastInLevel: boolean;
  refs: { id: string; title: string; by: string; bd: boolean; whyBn: string; units: string | null }[];
  /** null in chapter 1. */
  warmUp: WarmUp | null;
  test: { questions: ChapterQuestion[]; pass: number };
  prev: ChapterSummary | null;
  next: ChapterSummary | null;
};
export type Level = {
  id: number;
  code: string;
  icon: string;
  titleBn: string;
  goalBn: string;
  canDo: string[];
  chapters: ChapterOutline[];
  test: QuizQuestion[];
  passMark: number;
};

// ---------- Chat bot & phrasebook ----------

export type ChatTopic = {
  id: string;
  icon: string;
  title: string;
  titleBn: string;
  level: string;
  bot: string;
  roleBn: string;
  descBn: string;
  questions: number;
  aiOnly: boolean;
};

export type ChatMode = "guided" | "ai";
export type ChatState = { step: number; facts: Record<string, string>; answered: number; done?: boolean; scenario?: string };
export type ChatStats = { messages: number; topics: number };

export type ChatMessage = {
  role: "user" | "bot";
  text: string;
  bn?: string | null;
  feedback?: { tip: string; excerpt: string }[];
  tips?: string[];
  suggestions?: string[];
  lookup?: { en: string; bn: string }[];
  corrected?: string | null;
  source?: ChatMode;
  done?: boolean;
  state?: ChatState;
};

export type ChatReply = { bot: ChatMessage; state: ChatState; xp: number };

export type PhraseGroup = { id: string; icon: string; title: string; titleBn: string; phrases: [string, string][] };

// ---------- AI speaking partner ----------

export type Partner = { id: string; name: string; icon: string; voice: "female" | "male"; age: number; titleBn: string; bioBn: string };
/** Today's topic: a full lesson's (`day`), else a chapter's, with questions to talk about; free talk has neither. */
export type PartnerTheme = {
  day: number | null;
  chapter: number | null;
  title: string;
  titleBn: string;
  focus: string | null;
  words: string[];
  questions: Example[];
};
export type PartnerFact = { id?: number; partner: string; fact: string };
export type PartnerInfo = {
  ai: boolean;
  turns: number;
  doneTurns: number;
  partners: Partner[];
  theme: PartnerTheme;
  /** null for guests: their memory lives in the browser. */
  memory: PartnerFact[] | null;
  scenarios: Scenario[];
};
export type Scenario = { id: string; icon: string; titleBn: string; goalBn: string; starters: string[] };
export type ScenarioReport = {
  scenario: string;
  overall: number;
  scores: { task: number; grammar: number; vocabulary: number; fluency: number; manners: number };
  summary: string;
  strengths: string[];
  improve: string[];
  fixes: { said: string; better: string }[];
  phrases: { en: string; bn: string }[];
  answers: number;
};
export type HardSound = {
  sound: string;
  label: string;
  lesson: string | null;
  tries: number;
  misses: number;
  rate: number;
  words: string[];
  at: string;
  /** The pronunciation model's chance of saying it right on a typical word (0–100). */
  mastery?: number | null;
  everyone?: number | null;
  sure?: "low" | "medium" | "high";
  practice?: string[];
};
export type NewWord = { en: string; bn: string; why: string };
export type LevelUp = {
  level: string;
  target: string;
  corrected: string;
  evidence?: number;
  upgraded: string;
  mistakes: { from: string; to: string; why: string }[];
  changes: { from: string; to: string; why: string }[];
  newWords: NewWord[];
  praise: string;
};
export type PartnerLine = {
  role: "user" | "bot";
  text: string;
  bn?: string | null;
  corrected?: string | null;
  feedback?: { tip: string; excerpt: string }[];
  suggestions?: string[];
  wrapUp?: boolean;
};
export type PartnerReply = { bot: PartnerLine; remembered: string[]; xp: number };

/** One corrected message from the chat tutor or a speaking partner. */
export type Mistake = {
  id: number;
  topic: string;
  said: string;
  /** The whole message said right (null when only tips were given). */
  corrected: string | null;
  tips: { excerpt: string; tip: string }[];
  at: string;
  fixed: boolean;
  fixes: number;
  /** Fixed earlier and due for a spaced-repetition review now. */
  due?: boolean;
  /** When a fixed one comes back for review (null once learnt). */
  next?: string | null;
  /** Fixed on every review: learnt for good. */
  learnt?: boolean;
  /** The memory model's chance (0–100) it would still be said right now (fixed ones). */
  recall?: number | null;
  misses?: number;
  source: "chat" | "partner";
  where: { icon: string; label: string; href: string };
};
export type MistakeList = { items: Mistake[]; counts: { total: number; open: number; fixed: number; due?: number } };

// ---------- AI teacher ----------

export type TeacherStage = "warmup" | "teach" | "practice" | "talk" | "wrap";
export type TeacherLessonSummary = { id: string; title: string; titleBn: string; level: string; kind?: string; day?: number | null; slug?: string; chapter?: number };
export type TeacherInfo = {
  ai: boolean;
  teacher: { name: string; icon: string; voice: "female" | "male" };
  stages: { id: TeacherStage; turns: number }[];
  doneAnswers: number;
  days: (TeacherLessonSummary & { day: number; kind: string; chapter: number })[];
  grammar: (TeacherLessonSummary & { slug: string; chapter: number })[];
  /** What the teacher noticed the learner finds hard (null for guests). */
  notes: { id: number; note: string }[] | null;
  check: { id: string; title: string; titleBn: string; level: string; questions: number };
};
export type TeacherTask = { kind: "repeat" | "translate" | "answer" | "free" | "none"; promptBn: string; expected: string };
export type TeacherCheck = "correct" | "close" | "wrong" | "none";
export type TeacherBot = {
  speech: { lang: "bn" | "en"; text: string }[];
  text: string;
  board: string;
  task: TeacherTask;
  check: TeacherCheck;
  corrected: string | null;
  tip: string | null;
  stage: TeacherStage;
  done: boolean;
};
/** One line of a class: the learner's (with how the teacher judged it) or the teacher's. */
export type TeacherLine =
  | { role: "user"; text: string; check?: TeacherCheck; corrected?: string | null; tip?: string | null }
  | ({ role: "bot" } & TeacherBot);
export type TeacherReply = { bot: TeacherBot; xp: number; noted: string | null };

/** The examiner's report after a speaking level check. */
export type LevelReport = {
  level: "Pre-A1" | "A1" | "A2" | "B1" | "B2" | "C1";
  scores: { grammar: number; vocabulary: number; fluency: number; interaction: number };
  summary: string;
  strengths: string[];
  improve: string[];
  fixes: { said: string; better: string }[];
  next: string;
  answers: number;
  avgWords: number;
  /** This week's plan made from the report (missing in older checks). */
  plan?: PlanItem[];
};
export type PlanItem = { kind: "class" | "scenario" | "sound" | "shadow"; id: string; titleBn: string; whyBn: string; href: string };
export type SpeakingWeek = { from: string; to: string; answers: number; avgWords: number; judged?: number; clean: number };
export type SpeakingProgress = { weeks: SpeakingWeek[]; checks: { id: number; level: string; at: string; report: LevelReport }[] };

// ---------- Daily word task ----------

/** 0 new, 1 seen, 2 recognised, 3 recalled (learnt), 4 used in a sentence. */
export type WordStage = 0 | 1 | 2 | 3 | 4;
export type DayWord = {
  en: string;
  bn: string;
  example: string | null;
  source: "core" | "extra";
  day: number;
  pack?: string | null;
  stage: WordStage;
  /** Revision-deck box (0 = not in the deck yet). */
  box: number;
  /** Review days: answered right on this review. */
  checked?: boolean;
};
export type WordDayKind = "lesson" | "review" | "final";
export type WordDayTask = {
  day: number;
  kind: WordDayKind;
  title: string;
  titleBn: string;
  goal: number;
  covers: [number, number] | null;
  words: DayWord[];
  target: number;
  done: number;
};
export type WordDaysOverview = {
  goal: number;
  goals: number[];
  days: { day: number; kind: WordDayKind; titleBn: string; target: number; done: number }[];
  learnt: number;
};
export type WordProgress = { xp: number; learntNow: boolean; done: number; target: number; complete: boolean; stage: WordStage };
// ---------- The vocabulary page (backend/src/vocabulary.js) ----------

export type VocabWord = {
  en: string;
  bn: string;
  /** Index in Vocabulary.levels: 0 Starter … 5 C1. */
  level: number;
  topic: string;
  pos: string | null;
  day: number | null;
  past: string | null;
  example: string | null;
};
export type VocabTopic = { id: string; icon: string; titleBn: string; level: number; count: number };
export type VocabularyList = { levels: { code: string; count: number }[]; topics: VocabTopic[]; words: VocabWord[] };
/** learning = in the revision, strong = five times right, known = knew it before. */
export type WordStatus = "learning" | "strong" | "known";
/** Status, chance of remembering now (%), due today, times right, times wrong. */
export type WordState = [WordStatus, number | null, boolean, number, number];
export type VocabShelf = {
  ai: boolean;
  level: number;
  /** By lower-case word; a word not here is new. */
  words: Record<string, WordState>;
  due: number;
  size: { words: number; from: number; to: number; answers: number } | null;
  next: { en: string; chance: number }[];
};
export type VocabQuestion = {
  en: string;
  bn: string;
  /** What the voice reads. */
  say: string;
  example: string | null;
  kind: "mean" | "listen" | "gap" | "recall" | "check";
  level: number;
  gap: string | null;
  options?: { en: string; bn: string }[];
};
export type VocabAnswer = { xp: number; days: number | null; status: WordStatus | null; added: boolean };
type EnBn = { en: string; bn: string };
export type WordNote = { when: string; examples: EnBn[]; partners: EnBn[]; family: EnBn[]; trick: string };
export type WordStory = { title: string; lines: EnBn[]; questions: { q: string; options: string[]; answer: number }[]; used: string[]; missed: string[] };

export type WordUseCheck = { usedRight: boolean; correct: boolean; corrected: string; tipBn: string; betterBn: string; ai: boolean; xp: number };

// ---------- Speaking analysis (backend/src/speaking.js) ----------

export type SpeakingRange = 7 | 14 | 30 | 90 | "all";

/** 0–100 parts of the speaking score; a part is missing when there was no data for it. */
export type SpeakingScores = {
  grammar?: number;
  fluency?: number;
  complexity?: number;
  vocabulary?: number;
  pronunciation?: number;
  overall: number | null;
};

export type SpeakingDay = {
  date: string;
  turns: number;
  spoken: number;
  words: number;
  minutes: number;
  voiceWords: number;
  mlu: number | null;
  accuracy: number | null;
  errPer100: number | null;
  wpm: number | null;
  pausesPerMin: number | null;
  clarity: number | null;
  pron: number | null;
  scores: SpeakingScores;
  trend: number | null;
};

export type CefrGuess = { level: "Pre-A1" | "A1" | "A2" | "B1" | "B2" | "C1"; sure: "low" | "medium" | "high" } | null;

export type SpeakingStats = {
  range: { from: string; to: string; days: SpeakingRange };
  series: SpeakingDay[];
  totals: {
    turns: number;
    words: number;
    spoken: number;
    minutes: number;
    micUses: number;
    activeDays: number;
    accuracy: number | null;
    mlu: number | null;
    wpm: number | null;
    sources: Record<"partner" | "teacher" | "check" | "chat", number>;
  };
  score: number | null;
  level: CefrGuess;
  growth: {
    perWeek: number;
    fit: number;
    now: number;
    forecast: number;
    line: { date: string; value: number }[];
    components: Record<"grammar" | "fluency" | "complexity" | "vocabulary" | "pronunciation", number | null>;
  } | null;
  categories: { id: string; label: string; count: number; perTen: number; trend: "up" | "down" | "flat"; grammar: string }[];
  tenses: { id: string; name: string; nameBn: string; day: number; learned: boolean; count: number }[];
  checks: { level: string; at: string }[];
  reportDates: string[];
};

export type SpeakingMeasures = {
  turns: number;
  spoken: number;
  words: number;
  mlu: number | null;
  longest: number;
  judged: number;
  clean: number;
  accuracy: number | null;
  errors: number;
  errPer100: number | null;
  cats: Record<string, number>;
  tenses: Record<string, number>;
  guiraud: number | null;
  richPct: number | null;
  courseWords: string[];
  complexPct: number | null;
  overused: { word: string; count: number; try: string[] }[];
  voice: {
    events: number;
    minutes: number;
    words: number;
    wpm: number | null;
    pausesPerMin: number | null;
    longPauses: number;
    fillersPer100: number | null;
    clarity: number | null;
    pron: number | null;
    assessTries: number;
  };
};

export type PlanFocus = {
  id: string;
  label: string;
  whyBn: string;
  ruleBn: string;
  drills: { said: string; corrected: string }[];
  targetBn: string;
  links: { href: string; label: string }[];
};

export type SpeakingPlan = {
  forDate: string;
  focus: PlanFocus[];
  tenseChallenge: { id: string; name: string; nameBn: string; formula: string; useBn: string; textBn: string; href: string } | null;
  targets: { answers: number; accuracy: number | null; mlu: number | null; wpm: number | null };
  more: PlanFocus[];
};

export type SpeakingAi = {
  summaryBn: string;
  wrongBn: string[];
  tomorrowBn: string[];
  practice: { en: string; bn: string }[];
  at: string;
};

export type SpeakingReport =
  | { date: string; empty: true; isToday: boolean; nav: { prev: string | null; next: string | null } }
  | {
      date: string;
      empty: false;
      isToday: boolean;
      nav: { prev: string | null; next: string | null };
      m: SpeakingMeasures;
      s: SpeakingScores;
      level: CefrGuess;
      prev: { date: string; m: SpeakingMeasures; s: SpeakingScores } | null;
      avg7: { overall: number | null; accuracy: number | null; mlu: number | null; wpm: number | null; errPer100: number | null; turns: number | null } | null;
      sources: Record<"partner" | "teacher" | "check" | "chat", number>;
      mistakes: {
        id: string;
        label: string;
        ruleBn: string;
        grammar: string;
        count: number;
        examples: { said: string; corrected: string | null; tip: string; source: string; words: { said: string; fixed: string }[] }[];
      }[];
      fluency: {
        wpm: number | null;
        pausesPerMin: number | null;
        longPauses: number;
        fillersPer100: number | null;
        pausesAfter: { word: string; count: number }[];
        notes: string[];
      };
      pron: { score: number | null; clarity: number | null; tries: number; wrongWords: string[] };
      wins: string[];
      best: string[];
      tenses: { id: string; name: string; nameBn: string; count: number }[];
      plan: SpeakingPlan;
      ai: SpeakingAi | null;
      aiAvailable: boolean;
    };

export type SpeakingPlanToday = {
  from?: string;
  plan: SpeakingPlan | null;
  today?: { answers: number; accuracy: number | null; mlu: number | null; wpm: number | null; cats: Record<string, number> } | null;
};

// ---------- Adaptive level test (IRT) ----------

export type LevelTestAnswer = { id: string; choice: number };
export type LevelTestItem = { id: string; q: string; options: string[] };
export type LevelTestResult = {
  theta: number;
  se: number;
  level: number;
  code: string;
  titleBn: string;
  /** Chance (%) the learner is at this level. */
  sure: number;
  /** Where inside the level's band, 0–100. */
  within: number;
  chances: { id: number; code: string; chance: number }[];
  advice: { href: string; label: string; textBn: string };
  answered: number;
  correct: number;
  review: { q: string; options: string[]; answer: number; choice: number; correct: boolean; level: string }[];
};
export type LevelTestStep =
  | { done: false; item: LevelTestItem; n: number; max: number; certainty: number }
  | { done: true; result: LevelTestResult };
export type PastLevelTest = { theta: number; se: number; level: number; items: number; correct: number; at: string; code: string; titleBn: string };
export type LevelTestModel = {
  items: number;
  byLevel: { code: string; items: number }[];
  learned: number;
  answers: number;
  maxItems: number;
  minItems: number;
};

// ---------- Grammar skill model (knowledge tracing) ----------

export type SkillStatus = "strong" | "learning" | "weak" | "new";
export type Skill = {
  slug: string;
  title: string;
  titleBn: string;
  level: number;
  code: string;
  /** Chance (0–100) the learner knows this topic now. */
  mastery: number;
  /** Change over the last 14 days, in points. */
  trend: number;
  evidence: number;
  right: number;
  asked: number;
  askedRight: number;
  wrongRecent: number;
  speakWrong: number;
  example: { said: string; fixed: string } | null;
  lastAt: string | null;
  status: SkillStatus;
  statusBn: string;
  studied: boolean;
  items: number;
};
export type SkillRec = Skill & { kind: "practice" | "review" | "new"; whyBn: string };
export type SkillsOverview = {
  level: number;
  levelCode: string;
  skills: Skill[];
  recommend: SkillRec[];
  summary: Record<SkillStatus, number>;
};
export type PracticeItem = { id: string; skill: string; title: string; q: string; options: string[]; ai: boolean };
export type SmartSession = {
  items: PracticeItem[];
  focus: { slug: string; title: string; titleBn: string; mastery: number; code: string }[];
  ai: boolean;
};
export type PracticeResult = { correct: boolean; answer: number; whyBn: string; skill: string; before: number; after: number; xp: number };
export type SkillModel = {
  method: string;
  params: { learn: number; slip: number; halfLifeDays: number };
  answers: number;
  quality: { testAnswers: number; model: { logLoss: number; auc: number | null }; averageOnly: { logLoss: number } } | null;
  topics: number;
  questions: { quiz: number; book: number; ai: number };
  aiWriting: boolean;
  aiRetired: number;
};

// ---------- Speaking ML (speakingML.js) ----------

export type CefrCode = "Pre-A1" | "A1" | "A2" | "B1" | "B2" | "C1";
export type SpeakingMLBrief = {
  trained: boolean;
  at: string | null;
  labels: { checks: number; tests: number; learners: number; rows: number };
  quality: { n: number; model: MLScore; rule: MLScore } | null;
  learners: number;
  computing: boolean;
};
export type MLScore = { exact: number; within1: number; mae: number; logloss: number | null };
export type SpeakingMLFeature = {
  id: string;
  bn: string;
  unit: string;
  value: number | null;
  z: number | null;
  weight: number;
  lower: boolean;
  typicalNext: number | null;
  typicalFrom: "learners" | "model";
};
export type SpeakingML = {
  ready: boolean;
  need?: number;
  window: { from: string; to: string; turns: number; minutes: number };
  trajectory: { date: string; level: CefrCode; expected: number; turns: number }[];
  lastCheck: { level: CefrCode; at: string } | null;
  model: SpeakingMLBrief;
  level?: { code: CefrCode; index: number; expected: number; probs: { level: CefrCode; p: number }[]; sure: "low" | "medium" | "high"; sureBn: string };
  ruleLevel?: CefrCode | null;
  features?: SpeakingMLFeature[];
  next?: { level: CefrCode; plan: { id: string; bn: string; unit: string; from: number; to: number; lower: boolean }[] } | null;
  style?: {
    id: string;
    nameBn: string;
    descBn: string;
    tipBn: string;
    axes: { id: string; bn: string; value: number | null }[];
    size: number | null;
    peers: {
      group: "style" | "all";
      n: number;
      gainers: number;
      acts: { id: string; bn: string; unit: string; gainers: number; others: number; lift: number; you: number }[];
    } | null;
  } | null;
};
export type SpeakingModel = SpeakingMLBrief & {
  quality: { n: number; learners: number; model: MLScore; prior: MLScore; rule: MLScore; majority: MLScore } | null;
  weights: { id: string; bn: string; w: number; prior: number }[];
  thresholds: number[];
  styles: { id: string; nameBn: string; size: number }[];
};

// ---------- Listening (IRT ability per learner) ----------
export type ListenLevel = "A1" | "A2" | "B1" | "B2" | "C1";
export type ListeningSummary = {
  id: string;
  level: ListenLevel;
  icon: string;
  title: string;
  titleBn: string;
  kind: "dialogue" | "talk";
  lines: number;
  questions: number;
};
export type ListeningItem = {
  id: string;
  level: ListenLevel;
  icon: string;
  title: string;
  titleBn: string;
  kind: "dialogue" | "talk";
  speakers: Record<string, { name: string; pitch: number }>;
  lines: { who: string; en: string; bn: string }[];
  questions: { q: string; options: string[] }[];
};
export type ListeningAbility = {
  theta: number;
  sd: number;
  level: ListenLevel;
  comfort: { level: ListenLevel; p: number }[];
  answered: number;
  sure: "low" | "medium" | "high";
};
export type ListeningState = {
  ability: ListeningAbility;
  items: {
    id: string;
    level: ListenLevel;
    icon: string;
    title: string;
    titleBn: string;
    kind: "dialogue" | "talk";
    lines: number;
    predicted: number;
    done: boolean;
    score: number | null;
    of: number;
  }[];
  next: string | null;
};
export type ListeningResult = {
  attempt: number;
  results: { correct: boolean; answer: number; whyBn: string }[];
  right: number;
  before: ListeningAbility;
  after: ListeningAbility;
  xp: number;
};

// ---------- Engagement and today's ML plan ----------
export type StudyTime = { days: number; typical: string | null; suggested: string | null; share?: number; sure: "low" | "medium" | "high" };
export type Engagement = {
  studyTime: StudyTime;
  return: { pReturn: number; studiedToday: boolean; gap: number | null; risk: "low" | "medium" | "high" };
};
export type TodayTask = {
  id: string;
  icon: string;
  title: string;
  whyBn: string;
  href: string;
  minutes: number;
  done: boolean;
  progress: { now: number; goal: number };
};
export type TodayMLPlan = {
  budget: number;
  minutes: number;
  done: number;
  risk: "low" | "medium" | "high";
  gap: number | null;
  pReturn: number | null;
  studyTime: { typical: string | null; sure: "low" | "medium" | "high" } | null;
  tasks: TodayTask[];
  more: TodayTask[];
};
