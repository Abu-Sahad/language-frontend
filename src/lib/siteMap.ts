// One map of the whole site, so the menu, footer, hub pages and guide all
// use the same names and the same places:
//
//   আজ            — home: today's steps
//   অধ্যায়         — the course: chapter 1, 2, 3 … as tabs, every lesson inside one
//   শব্দভান্ডার      — every word, to mark, practise and revise
//   কথা বলুন       — the AI teacher and the speaking partners
//   অনুশীলন        — practice of each skill, whatever the chapter
//   আমার খাতা      — the learner's own progress
//
// Keep a page in exactly one place, otherwise the learner sees it twice
// under two names and wonders which one is "right".

import type { IconName } from "@/components/Icon";

export type SiteLink = {
  href: string;
  icon: IconName;
  title: string;
  /** One line: what it is. */
  body: string;
  /** When to use it, in the learner's words. */
  when?: string;
};

export type AreaId = "course" | "speaking" | "listening" | "reading" | "writing" | "vocabulary" | "grammar" | "me";

export type Area = {
  id: AreaId;
  href: string;
  icon: IconName;
  label: string;
  /** One line shown under the name. */
  tagline: string;
  /** Its colour: one of the flag colours of globals.css (data-l). */
  l: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** Paths that belong here (for the active menu item). */
  paths: string[];
  /** Tools: things you do (talk, drill, revise). */
  tools: SiteLink[];
  /** Lists: every lesson of this kind, in the order of the chapters. */
  lessons: SiteLink[];
  /** The one thing to do first on this skill's page. */
  start?: { href: string; label: string };
};

/** The pages around the chapters. */
export const COURSE: SiteLink[] = [
  { href: "/levels", icon: "chapters", title: "সূচিপত্র", body: "শূন্য থেকে C1: সব অধ্যায় ক্রম ধরে, প্রতিটার শেষে টেস্ট।", when: "পরের অধ্যায় খুলতে" },
  { href: "/level-test", icon: "target", title: "লেভেল টেস্ট", body: "৫–৮ মিনিটে আপনার লেভেল আর কোন অধ্যায় থেকে শুরু করবেন।", when: "প্রথম দিন, একবার" },
  { href: "/books", icon: "book", title: "বই ধরে পড়ুন", body: "Essential Grammar in Use আর আরও দুটো শুরুর বইয়ের কোন Unit এখানে কোন পাঠে।", when: "হাতে বই নিয়ে পড়লে" },
  { href: "/certificate", icon: "trophy", title: "সার্টিফিকেট", body: "Chapter 31-এর Final Test-এ ৮০% পেলে আপনার নামে।", when: "B1− লেভেলের শেষে" },
];

export const AREAS: Area[] = [
  {
    id: "course",
    href: "/levels",
    icon: "chapters",
    label: "অধ্যায়",
    tagline: "কী পড়বেন, কোন ক্রমে: অধ্যায়, পাঠ আর টেস্ট",
    l: 0,
    paths: ["/levels", "/chapter", "/lesson", "/test", "/level-test", "/placement", "/basics", "/books", "/session", "/certificate"],
    tools: COURSE,
    lessons: [],
  },
  {
    id: "speaking",
    href: "/skill/speaking",
    icon: "talk",
    label: "কথা বলা",
    tagline: "মুখে বলার অভ্যাস: AI শিক্ষক, স্পিকিং পার্টনার আর উচ্চারণ",
    l: 1,
    paths: ["/skill/speaking", "/teacher", "/partner", "/speaking", "/sounds"],
    start: { href: "/partner", label: "পার্টনারের সাথে কথা বলুন" },
    tools: [
      { href: "/teacher", icon: "board", title: "শিক্ষকের ক্লাস", body: "AI শিক্ষক বাংলায় বুঝিয়ে, বোর্ডে লিখে মুখে অনুশীলন করান; ভুল সাথে সাথে ঠিক করেন।", when: "নতুন grammar মুখে আনতে" },
      { href: "/partner", icon: "phone", title: "স্পিকিং পার্টনার", body: "ফোন কলের মতো মুখে কথা। বন্ধুর মতো গল্প করে, আপনার কথা মনে রাখে।", when: "শেখা জিনিস আসল কথায় বলতে, ভয় কাটাতে" },
      { href: "/speaking", icon: "chart", title: "কথা বলার অগ্রগতি", body: "কতটা বলছেন, কোথায় উন্নতি হচ্ছে: চার্ট আর রিপোর্ট।", when: "সপ্তাহে একবার" },
    ],
    lessons: [{ href: "/sounds", icon: "mic", title: "উচ্চারণ", body: "V/B, S/SH, TH… শুনে বাছাই আর নিজে বলে যাচাই।", when: "কোনো শব্দ বলতে আটকালে" }],
  },
  {
    id: "listening",
    href: "/skill/listening",
    icon: "headphones",
    label: "শোনা",
    tagline: "কান তৈরি: শুনে বোঝা, শুনে লেখা, বাস্তব কথোপকথন",
    l: 3,
    paths: ["/skill/listening", "/listening", "/conversations", "/practice/listen"],
    start: { href: "/listening", label: "একটা অংশ শুনুন" },
    tools: [{ href: "/practice/listen", icon: "keyboard", title: "শুনে লেখো", body: "বাক্য শুনে টাইপ করুন, ধীরে আর স্বাভাবিক গতিতে।", when: "কেউ বললে বুঝতে না পারলে" }],
    lessons: [
      { href: "/listening", icon: "headphones", title: "শুনে বোঝা", body: "কথোপকথন শুনে প্রশ্নের উত্তর, A1 থেকে C1।", when: "রোজ ১০ মিনিট" },
      { href: "/conversations", icon: "users", title: "কথোপকথন", body: "বাস্তব পরিস্থিতি শুনুন, তারপর নিজের অংশ বলুন।", when: "দোকান, অফিস, ফোনের আগে" },
    ],
  },
  {
    id: "reading",
    href: "/skill/reading",
    icon: "book",
    label: "পড়া",
    tagline: "লেভেল অনুযায়ী ছোট গল্প, প্রতিটা বাক্যের বাংলাসহ",
    l: 6,
    paths: ["/skill/reading", "/reading"],
    start: { href: "/reading", label: "একটা গল্প পড়ুন" },
    tools: [],
    lessons: [{ href: "/reading", icon: "book", title: "ছোট গল্প", body: "সহজ থেকে কঠিন; শুনুন, পড়ুন, শেষে ছোট প্রশ্ন।", when: "রাতে ১৫ মিনিট" }],
  },
  {
    id: "writing",
    href: "/skill/writing",
    icon: "pencil",
    label: "লেখা",
    tagline: "লিখে অনুশীলন: চ্যাট, ডায়েরি, বাক্য সাজানো আর ভুলের খাতা",
    l: 2,
    paths: ["/skill/writing", "/chat", "/journal", "/mistakes", "/practice/sentence"],
    start: { href: "/journal", label: "আজকের ডায়েরি লিখুন" },
    tools: [
      { href: "/chat", icon: "chat", title: "চ্যাট", body: "লিখে ইংরেজিতে চ্যাট; ভুল ধরে বাংলায় বুঝিয়ে দেয়।", when: "মাইক ছাড়া অনুশীলন করতে" },
      { href: "/journal", icon: "pencil", title: "ইংরেজি ডায়েরি", body: "রোজ ৩–৫ লাইন লিখুন; AI ভুল ধরে দেয়।", when: "দিনের শেষে" },
      { href: "/practice/sentence", icon: "blocks", title: "বাক্য সাজাও", body: "এলোমেলো শব্দ সাজিয়ে সঠিক বাক্য।", when: "বাক্য বানাতে আটকে গেলে" },
      { href: "/mistakes", icon: "notebook", title: "ভুলের খাতা", body: "চ্যাট, কল আর ক্লাসের সব ভুল নিজে থেকে জমা হয়; ঠিক করে বলুন।", when: "সপ্তাহে ২–৩ বার" },
    ],
    lessons: [],
  },
  {
    id: "vocabulary",
    href: "/skill/vocabulary",
    icon: "words",
    label: "শব্দ",
    tagline: "নতুন শব্দ শেখা, পুরনো ধরে রাখা, দরকারি বাক্য",
    l: 5,
    paths: ["/skill/vocabulary", "/daily-words", "/review", "/vocab", "/words", "/phrases", "/starter", "/practice/words"],
    start: { href: "/words", label: "শব্দভান্ডার খুলুন" },
    tools: [
      { href: "/words", icon: "words", title: "শব্দভান্ডার", body: "শূন্য থেকে C1: সব শব্দ লেভেল ধরে। পড়ে দাগ দিন, অনুশীলন করুন, রিভিশন করুন।", when: "নতুন শব্দ শিখতে বা কোনো শব্দ খুঁজতে" },
      { href: "/review", icon: "repeat", title: "রিভিশন", body: "ভুলে যাওয়ার ঠিক আগে পুরনো শব্দ ফিরে আসে।", when: "রোজ শুরুতে, ৫ মিনিট" },
      { href: "/daily-words", icon: "star", title: "আজকের শব্দ", body: "আজকের পাঠের নতুন শব্দ চার ধাপে: দেখুন, চিনুন, মনে করে বলুন, বাক্যে বসান।", when: "রোজ, নতুন শব্দ শিখতে" },
      { href: "/practice/words", icon: "cards", title: "শব্দ কার্ড", body: "শেখা শব্দ থেকে এলোমেলো ২০টা, বাংলা দেখে ইংরেজি।", when: "হাতে ৫ মিনিট থাকলে" },
    ],
    lessons: [
      { href: "/vocab", icon: "cards", title: "শব্দের প্যাক", body: "বিষয় অনুযায়ী শব্দ, শুরু থেকে C1।" },
      { href: "/phrases", icon: "phrase", title: "দরকারি বাক্য", body: "দোকান, ডাক্তার, অফিস, ফোন: মুখস্থ রাখার মতো বাক্য।" },
      { href: "/starter", icon: "star", title: "জরুরি ১০০ verb", body: "সবচেয়ে বেশি লাগে এমন verb, pronoun, প্রশ্নের শব্দ আর formula।" },
    ],
  },
  {
    id: "grammar",
    href: "/skill/grammar",
    icon: "pencil",
    label: "Grammar",
    tagline: "প্রতিটা নিয়ম বাংলায়, আর আপনার দুর্বল জায়গার অনুশীলন",
    l: 4,
    paths: ["/skill/grammar", "/grammar", "/smart-practice", "/skills", "/learn"],
    start: { href: "/smart-practice", label: "দুর্বল জায়গা অনুশীলন" },
    tools: [
      { href: "/smart-practice", icon: "target", title: "স্মার্ট অনুশীলন", body: "আপনার দুর্বল grammar থেকে বেছে ১০টা প্রশ্ন।", when: "কোন নিয়মে কাঁচা, তা ঠিক করতে" },
      { href: "/skills", icon: "map", title: "দক্ষতার মানচিত্র", body: "প্রতিটা grammar টপিকে আপনি কতটা পারেন।", when: "সপ্তাহে একবার" },
    ],
    lessons: [
      { href: "/grammar", icon: "book", title: "সব নিয়ম", body: "প্রতিটা নিয়ম কোন অধ্যায়ের কোন পাঠে, এক তালিকায়।" },
      { href: "/learn", icon: "alert", title: "সাধারণ ভুল ও Tense চার্ট", body: "বাঙালিদের সাধারণ ভুল, এক পাতায় tense, শেখার টিপস।" },
    ],
  },
  {
    id: "me",
    href: "/dashboard",
    icon: "notebook",
    label: "আমার খাতা",
    tagline: "Streak, XP, টেস্টের ফল আর অগ্রগতি",
    l: 0,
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
  if (pathname === "/placement") return "/level-test";
  return null;
}

/** The main menu: the same places on every size of screen (phones leave out the fourth). */
export const MENU: { href: string; label: string; short: string; icon: IconName; phone: boolean; on: (path: string, area?: AreaId) => boolean }[] = [
  { href: "/", label: "আজ", short: "আজ", icon: "home", phone: true, on: (p) => p === "/" || p === "/session" },
  { href: "/levels", label: "অধ্যায়", short: "অধ্যায়", icon: "chapters", phone: true, on: (p, a) => a === "course" && p !== "/session" },
  { href: "/words", label: "শব্দভান্ডার", short: "শব্দ", icon: "words", phone: true, on: (p) => p === "/words" || p === "/review" },
  { href: "/skill/speaking", label: "কথা বলুন", short: "কথা", icon: "talk", phone: false, on: (_p, a) => a === "speaking" },
  {
    href: "/skill",
    label: "অনুশীলন",
    short: "অনুশীলন",
    icon: "pencil",
    phone: true,
    on: (p, a) => p === "/skill" || (!!a && !["course", "me", "speaking"].includes(a) && p !== "/words" && p !== "/review"),
  },
  { href: "/dashboard", label: "আমার খাতা", short: "খাতা", icon: "notebook", phone: true, on: (_p, a) => a === "me" },
];

/** The daily session, as the guide describes it (mirrors lib/session.ts). */
export const DAILY_SESSION: { icon: IconName; title: string; minutes: number; body: string; href: string }[] = [
  { icon: "repeat", title: "রিভিশন", minutes: 5, body: "আগের শব্দ যেগুলো আজ দেখার কথা।", href: "/review" },
  { icon: "chapters", title: "অধ্যায়ের নতুন পাঠ", minutes: 30, body: "মিলিয়ে কয়েকটা: একটা নিয়ম, কিছু শব্দ, আর শোনা, গল্প বা উচ্চারণ।", href: "/levels" },
  { icon: "board", title: "শিক্ষকের ক্লাস", minutes: 15, body: "আজকের grammar বাংলায় বুঝে মুখে অনুশীলন।", href: "/teacher" },
  { icon: "phone", title: "পার্টনারের সাথে কথা", minutes: 7, body: "আজ যা শিখলেন, আসল কথায় ব্যবহার।", href: "/partner" },
];

export const SESSION_MINUTES = DAILY_SESSION.reduce((m, s) => m + s.minutes, 0);
