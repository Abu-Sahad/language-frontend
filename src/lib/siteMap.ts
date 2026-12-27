// One map of the whole site, so the menu, footer, hub pages and guide all
// use the same names and the same places:
//
//   আজ          — home: today's session and plan
//   কোর্স পথ     — what to study, in order (levels, the 45 days, tests)
//   ৬টা দক্ষতা   — কথা বলা, শোনা, পড়া, লেখা, শব্দ, Grammar: each skill's
//                  lessons and practice tools together on one page
//   আমি          — your progress
//
// Keep a page in exactly one place, otherwise the learner sees it twice
// under two names and wonders which one is "right".

export type SiteLink = {
  href: string;
  icon: string;
  title: string;
  /** One line: what it is. */
  body: string;
  /** When to use it, in the learner's words. */
  when?: string;
};

export type Tone = "blue" | "orange" | "violet" | "green" | "pink" | "teal" | "navy";

export type AreaId = "course" | "speaking" | "listening" | "reading" | "writing" | "vocabulary" | "grammar" | "me";

export type Area = {
  id: AreaId;
  href: string;
  icon: string;
  label: string;
  /** One line shown under the name. */
  tagline: string;
  tone: Tone;
  /** Paths that belong here (for the active menu item). */
  paths: string[];
  /** Tools: things you do (talk, drill, revise). */
  tools: SiteLink[];
  /** Lessons: things you read, watch or look up. */
  lessons: SiteLink[];
  /** The one thing to do first on this skill's page. */
  start?: { href: string; label: string };
};

/** Tailwind classes per tone, so each skill is recognisable everywhere. */
export const TONE: Record<Tone, { text: string; soft: string; solid: string; border: string }> = {
  blue: { text: "text-brand", soft: "bg-brand-soft", solid: "bg-brand", border: "border-brand/40" },
  orange: { text: "text-accent", soft: "bg-accent-soft", solid: "bg-accent", border: "border-accent/40" },
  violet: { text: "text-violet", soft: "bg-violet-soft", solid: "bg-violet", border: "border-violet/40" },
  green: { text: "text-good", soft: "bg-good-soft", solid: "bg-good", border: "border-good/40" },
  pink: { text: "text-pink", soft: "bg-pink-soft", solid: "bg-pink", border: "border-pink/40" },
  teal: { text: "text-teal", soft: "bg-teal-soft", solid: "bg-teal", border: "border-teal/40" },
  navy: { text: "text-ink", soft: "bg-paper", solid: "bg-night", border: "border-ink/30" },
};

/** কোর্স পথ: the ordered path. */
export const COURSE: SiteLink[] = [
  { href: "/level-test", icon: "🎯", title: "লেভেল টেস্ট", body: "৫–৮ মিনিটে আপনার লেভেল আর কোথা থেকে শুরু করবেন।", when: "প্রথম দিন, একবার" },
  { href: "/basics", icon: "🔤", title: "শুরুর পাঠ (লেভেল ০)", body: "বর্ণমালা, উচ্চারণের নিয়ম, সংখ্যা, দিন-মাস।", when: "একদম নতুন হলে, Day 1-এর আগে" },
  { href: "/plan", icon: "🗓️", title: "৪৫ দিনের পাঠ", body: "রোজ একটা Day: শোনা, grammar, ১০টা শব্দ, বলা ও লেখা। প্রতি ৭ম দিন টেস্ট।", when: "রোজ একটা করে" },
  { href: "/levels", icon: "🗺️", title: "লেভেল রোডম্যাপ", body: "শূন্য থেকে C1 — পুরো পথ এক পাতায়, প্রতিটা লেভেল শেষে টেস্ট।", when: "কোথায় আছি দেখতে" },
  { href: "/certificate", icon: "🎓", title: "সার্টিফিকেট", body: "Day 45-এর Final Test-এ ৮০% পেলে আপনার নামে।", when: "Day 45-এর পরে" },
];

export const AREAS: Area[] = [
  {
    id: "course",
    href: "/levels",
    icon: "🗺️",
    label: "কোর্স পথ",
    tagline: "কী পড়বেন, কোন ক্রমে: লেভেল, ৪৫ দিনের পাঠ আর টেস্ট",
    tone: "navy",
    paths: ["/levels", "/plan", "/day", "/test", "/level-test", "/placement", "/basics", "/session", "/certificate"],
    tools: COURSE,
    lessons: [],
  },
  {
    id: "speaking",
    href: "/skill/speaking",
    icon: "🗣️",
    label: "কথা বলা",
    tagline: "মুখে বলার অভ্যাস: AI শিক্ষক, স্পিকিং পার্টনার আর উচ্চারণ",
    tone: "orange",
    paths: ["/skill/speaking", "/teacher", "/partner", "/speaking", "/sounds"],
    start: { href: "/partner", label: "পার্টনারের সাথে কথা বলুন" },
    tools: [
      { href: "/teacher", icon: "👩‍🏫", title: "AI শিক্ষকের ক্লাস", body: "বাংলায় বুঝিয়ে, বোর্ডে লিখে মুখে অনুশীলন করান; ভুল সাথে সাথে ঠিক করেন।", when: "নতুন grammar বুঝতে (রোজ Day-এর ক্লাস)" },
      { href: "/partner", icon: "📞", title: "স্পিকিং পার্টনার", body: "ফোন কলের মতো মুখে কথা — বন্ধুর মতো গল্প করে, আপনার কথা মনে রাখে।", when: "শেখা জিনিস আসল কথায় বলতে, ভয় কাটাতে" },
      { href: "/speaking", icon: "📈", title: "কথা বলার অগ্রগতি", body: "কতটা বলছেন, কোথায় উন্নতি হচ্ছে — চার্ট আর রিপোর্ট।", when: "সপ্তাহে একবার" },
    ],
    lessons: [{ href: "/sounds", icon: "🎙️", title: "উচ্চারণ", body: "V/B, S/SH, TH… শুনে বাছাই আর নিজে বলে যাচাই।", when: "কোনো শব্দ বলতে আটকালে" }],
  },
  {
    id: "listening",
    href: "/skill/listening",
    icon: "👂",
    label: "শোনা",
    tagline: "কান তৈরি: শুনে বোঝা, শুনে লেখা, বাস্তব কথোপকথন",
    tone: "violet",
    paths: ["/skill/listening", "/listening", "/conversations", "/practice/listen"],
    start: { href: "/listening", label: "একটা অংশ শুনুন" },
    tools: [{ href: "/practice/listen", icon: "🎧", title: "শুনে লেখো", body: "বাক্য শুনে টাইপ করুন, ধীরে আর স্বাভাবিক গতিতে।", when: "কেউ বললে বুঝতে না পারলে" }],
    lessons: [
      { href: "/listening", icon: "📻", title: "শুনে বোঝা", body: "কথোপকথন শুনে প্রশ্নের উত্তর, A1 থেকে C1।", when: "রোজ ১০ মিনিট" },
      { href: "/conversations", icon: "🎭", title: "কথোপকথন ও Role-play", body: "বাস্তব পরিস্থিতি শুনুন, তারপর নিজের অংশ বলুন।", when: "দোকান, অফিস, ফোনের আগে" },
    ],
  },
  {
    id: "reading",
    href: "/skill/reading",
    icon: "📖",
    label: "পড়া",
    tagline: "লেভেল অনুযায়ী ছোট গল্প, প্রতিটা বাক্যের বাংলাসহ",
    tone: "green",
    paths: ["/skill/reading", "/reading"],
    start: { href: "/reading", label: "একটা গল্প পড়ুন" },
    tools: [],
    lessons: [{ href: "/reading", icon: "📚", title: "ছোট গল্প", body: "সহজ থেকে কঠিন; শুনুন, পড়ুন, শেষে ছোট প্রশ্ন।", when: "রাতে ১৫ মিনিট" }],
  },
  {
    id: "writing",
    href: "/skill/writing",
    icon: "✍️",
    label: "লেখা",
    tagline: "লিখে অনুশীলন: চ্যাট, ডায়েরি, বাক্য সাজানো আর ভুলের খাতা",
    tone: "pink",
    paths: ["/skill/writing", "/chat", "/journal", "/mistakes", "/practice/sentence"],
    start: { href: "/journal", label: "আজকের ডায়েরি লিখুন" },
    tools: [
      { href: "/chat", icon: "💬", title: "চ্যাটবট", body: "লিখে ইংরেজিতে চ্যাট; ভুল ধরে বাংলায় বুঝিয়ে দেয়।", when: "মাইক ছাড়া অনুশীলন করতে" },
      { href: "/journal", icon: "📔", title: "ইংরেজি ডায়েরি", body: "রোজ ৩–৫ লাইন লিখুন; AI ভুল ধরে দেয়।", when: "দিনের শেষে" },
      { href: "/practice/sentence", icon: "🧱", title: "বাক্য সাজাও", body: "এলোমেলো শব্দ সাজিয়ে সঠিক বাক্য।", when: "বাক্য বানাতে আটকে গেলে" },
      { href: "/mistakes", icon: "📕", title: "ভুলের খাতা", body: "চ্যাট, কল আর ক্লাসের সব ভুল নিজে থেকে জমা হয়; ঠিক করে বলুন।", when: "সপ্তাহে ২–৩ বার" },
    ],
    lessons: [],
  },
  {
    id: "vocabulary",
    href: "/skill/vocabulary",
    icon: "🔤",
    label: "শব্দ",
    tagline: "নতুন শব্দ শেখা, পুরনো ধরে রাখা, দরকারি বাক্য",
    tone: "teal",
    paths: ["/skill/vocabulary", "/daily-words", "/review", "/vocab", "/words", "/phrases", "/starter", "/practice/words"],
    start: { href: "/daily-words", label: "আজকের ১০টা শব্দ" },
    tools: [
      { href: "/daily-words", icon: "🆕", title: "আজকের শব্দ", body: "Day-এর ১০টা নতুন শব্দ ৪ ধাপে: দেখুন → চিনুন → মনে করে বলুন → বাক্যে।", when: "রোজ, নতুন শব্দ শিখতে" },
      { href: "/review", icon: "🔁", title: "রিভিশন", body: "ভুলে যাওয়ার ঠিক আগে পুরনো শব্দ ফিরে আসে।", when: "রোজ শুরুতে, ৫ মিনিট" },
      { href: "/practice/words", icon: "🃏", title: "শব্দ কার্ড", body: "শেখা শব্দ থেকে এলোমেলো ২০টা, বাংলা দেখে ইংরেজি।", when: "হাতে ৫ মিনিট থাকলে" },
    ],
    lessons: [
      { href: "/vocab", icon: "🗂️", title: "শব্দের প্যাক", body: "বিষয় অনুযায়ী শব্দ, A1 থেকে C1।" },
      { href: "/phrases", icon: "🗨️", title: "দরকারি বাক্য", body: "দোকান, ডাক্তার, অফিস, ফোন — রেডিমেড বাক্য।" },
      { href: "/starter", icon: "🧰", title: "Starter Kit", body: "১০০টা জরুরি verb, pronoun, প্রশ্নের শব্দ, formula।" },
      { href: "/words", icon: "📒", title: "ডিকশনারি", body: "সাইটের সব শব্দ; ইংরেজি বা বাংলায় খুঁজুন।" },
    ],
  },
  {
    id: "grammar",
    href: "/skill/grammar",
    icon: "🧠",
    label: "Grammar",
    tagline: "প্রতিটা নিয়ম বাংলায়, আর আপনার দুর্বল জায়গার অনুশীলন",
    tone: "blue",
    paths: ["/skill/grammar", "/grammar", "/smart-practice", "/skills", "/learn"],
    start: { href: "/smart-practice", label: "দুর্বল জায়গা অনুশীলন" },
    tools: [
      { href: "/smart-practice", icon: "🎯", title: "স্মার্ট অনুশীলন", body: "আপনার দুর্বল grammar থেকে বেছে ১০টা প্রশ্ন।", when: "কোন নিয়মে কাঁচা, তা ঠিক করতে" },
      { href: "/skills", icon: "🧩", title: "দক্ষতার মানচিত্র", body: "প্রতিটা grammar টপিকে আপনি কতটা পারেন।", when: "সপ্তাহে একবার" },
    ],
    lessons: [
      { href: "/grammar", icon: "📘", title: "Grammar লাইব্রেরি", body: "প্রতিটা নিয়ম বাংলায়, উদাহরণ আর ছোট যাচাই।" },
      { href: "/learn", icon: "⚠️", title: "সাধারণ ভুল ও Tense চার্ট", body: "বাঙালিদের সাধারণ ভুল, এক পাতায় tense, শেখার টিপস।" },
    ],
  },
  {
    id: "me",
    href: "/dashboard",
    icon: "👤",
    label: "আমার অগ্রগতি",
    tagline: "Streak, XP, টেস্টের ফল আর অগ্রগতি",
    tone: "navy",
    paths: ["/dashboard"],
    tools: [],
    lessons: [],
  },
];

export const SKILLS = AREAS.filter((a) => a.id !== "course" && a.id !== "me");
export const areaById = (id: AreaId) => AREAS.find((a) => a.id === id)!;

/** Which area a page belongs to. */
export function areaFor(pathname: string): Area | undefined {
  return AREAS.find((a) => a.paths.some((p) => pathname === p || pathname.startsWith(`${p}/`)));
}

/** Every page of an area, tools first. */
export const linksOf = (a: Area): SiteLink[] => [...a.tools, ...a.lessons];

/** Which of the area's links is the current page. */
export function activeLink(a: Area, pathname: string): string | null {
  const match = linksOf(a).find((l) => pathname === l.href || pathname.startsWith(`${l.href}/`));
  if (match) return match.href;
  if (pathname.startsWith("/day") || pathname.startsWith("/test") || pathname === "/session") return "/plan";
  if (pathname === "/placement") return "/level-test";
  return null;
}

/** The daily session, as the guide describes it (mirrors lib/session.ts). */
export const DAILY_SESSION = [
  { icon: "🔁", title: "রিভিশন", minutes: 5, body: "আগের শব্দ যেগুলো আজ দেখার কথা।", href: "/review" },
  { icon: "🆕", title: "আজকের শব্দ", minutes: 10, body: "Day-এর ১০টা নতুন শব্দ, ৪ ধাপে।", href: "/daily-words" },
  { icon: "👩‍🏫", title: "শিক্ষকের ক্লাস", minutes: 15, body: "আজকের grammar বাংলায় বুঝে মুখে অনুশীলন।", href: "/teacher" },
  { icon: "📖", title: "Day-এর পাঠ", minutes: 20, body: "শোনা, exercise, tense, বলা ও লেখা; শেষে চেকলিস্ট।", href: "/plan" },
  { icon: "📞", title: "পার্টনারের সাথে কথা", minutes: 7, body: "আজ যা শিখলেন, আসল কথায় ব্যবহার।", href: "/partner" },
] as const;

export const SESSION_MINUTES = DAILY_SESSION.reduce((m, s) => m + s.minutes, 0);
