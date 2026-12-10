// One map of the whole site, so the menu, footer, hub pages and guide all
// use the same names and the same four places:
//
//   কোর্স      — what to study, in order (levels, the 45 days, tests)
//   অনুশীলন    — tools that make you use what you learned (talk, revise, drill)
//   লাইব্রেরি  — every lesson by topic, to read or look up any time
//   আমি        — your progress
//
// Keep a page in exactly one section, otherwise the learner sees it twice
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

export type SiteGroup = { title: string; sub?: string; links: SiteLink[] };

export type SiteSection = {
  id: "course" | "practice" | "library" | "me";
  href: string;
  icon: string;
  label: string;
  /** One line shown under the section name. */
  tagline: string;
  /** Paths that belong to this section (for the active menu item). */
  paths: string[];
};

export const SECTIONS: SiteSection[] = [
  {
    id: "course",
    href: "/levels",
    icon: "🪜",
    label: "কোর্স",
    tagline: "কী পড়বেন, কোন ক্রমে: লেভেল, ৪৫ দিনের পাঠ আর টেস্ট",
    paths: ["/levels", "/plan", "/day", "/test", "/level-test", "/placement", "/basics", "/session", "/certificate"],
  },
  {
    id: "practice",
    href: "/practice",
    icon: "🎯",
    label: "অনুশীলন",
    tagline: "যা শিখলেন তা ব্যবহার করুন: কথা বলা, রিভিশন, খেলা",
    paths: ["/practice", "/teacher", "/partner", "/chat", "/review", "/daily-words", "/smart-practice", "/skills", "/journal", "/mistakes", "/speaking"],
  },
  {
    id: "library",
    href: "/library",
    icon: "📚",
    label: "লাইব্রেরি",
    tagline: "সব পাঠ বিষয় অনুযায়ী: grammar, শব্দ, উচ্চারণ, গল্প",
    paths: ["/library", "/grammar", "/words", "/vocab", "/sounds", "/phrases", "/conversations", "/reading", "/listening", "/learn", "/starter"],
  },
  {
    id: "me",
    href: "/dashboard",
    icon: "👤",
    label: "আমি",
    tagline: "Streak, XP, টেস্টের ফল আর অগ্রগতি",
    paths: ["/dashboard"],
  },
];

export const sectionFor = (pathname: string) =>
  SECTIONS.find((s) => s.paths.some((p) => pathname === p || pathname.startsWith(`${p}/`) || pathname.startsWith(`${p}?`)));

/** কোর্স: the ordered path. */
export const COURSE: SiteLink[] = [
  { href: "/level-test", icon: "🎯", title: "লেভেল টেস্ট", body: "৫–৮ মিনিটে আপনার লেভেল আর কোথা থেকে শুরু করবেন।", when: "প্রথম দিন, একবার" },
  { href: "/basics", icon: "🔤", title: "শুরুর পাঠ (লেভেল ০)", body: "বর্ণমালা, উচ্চারণের নিয়ম, সংখ্যা, দিন-মাস।", when: "একদম নতুন হলে, Day 1-এর আগে" },
  { href: "/plan", icon: "🗓️", title: "৪৫ দিনের পাঠ (লেভেল ১–৩)", body: "রোজ একটা Day: শোনা, grammar, ১০টা শব্দ, বলা ও লেখা। প্রতি ৭ম দিন টেস্ট।", when: "রোজ একটা করে" },
  { href: "/levels", icon: "🪜", title: "লেভেল রোডম্যাপ (০ → C1)", body: "পুরো পথ এক পাতায়, প্রতিটা লেভেল শেষে লেভেল-আপ টেস্ট।", when: "কোথায় আছি দেখতে" },
  { href: "/certificate", icon: "🎓", title: "সার্টিফিকেট", body: "Day 45-এর Final Test-এ ৮০% পেলে আপনার নামে।", when: "Day 45-এর পরে" },
];

/** অনুশীলন: tools, grouped by what the learner wants to get better at. */
export const PRACTICE: SiteGroup[] = [
  {
    title: "🗣️ কথা বলা",
    sub: "তিনটা AI, তিন কাজে",
    links: [
      { href: "/teacher", icon: "👩‍🏫", title: "AI শিক্ষকের ক্লাস", body: "বাংলায় বুঝিয়ে, বোর্ডে লিখে মুখে অনুশীলন করান; ভুল সাথে সাথে ঠিক করেন।", when: "নতুন grammar বুঝতে (রোজ Day-এর ক্লাস)" },
      { href: "/partner", icon: "📞", title: "স্পিকিং পার্টনার", body: "ফোন কলের মতো মুখে কথা — বন্ধুর মতো গল্প করে, আপনার কথা মনে রাখে।", when: "শেখা জিনিস আসল কথায় বলতে, বলার ভয় কাটাতে" },
      { href: "/chat", icon: "💬", title: "চ্যাটবট", body: "লিখে ইংরেজিতে চ্যাট; ভুল ধরে বাংলায় বুঝিয়ে দেয়।", when: "মাইক ছাড়া, লিখে অনুশীলন করতে" },
    ],
  },
  {
    title: "📚 শব্দ",
    sub: "নতুন শেখা, পুরনো ধরে রাখা",
    links: [
      { href: "/daily-words", icon: "🆕", title: "আজকের শব্দ", body: "Day-এর ১০টা নতুন শব্দ ৪ ধাপে: দেখুন → চিনুন → মনে করে বলুন → বাক্যে।", when: "রোজ, নতুন শব্দ শিখতে" },
      { href: "/review", icon: "🔁", title: "রিভিশন", body: "ভুলে যাওয়ার ঠিক আগে পুরনো শব্দ ফিরে আসে।", when: "রোজ শুরুতে, ৫ মিনিট" },
      { href: "/practice?mode=words", icon: "🃏", title: "শব্দ কার্ড", body: "শেখা শব্দ থেকে এলোমেলো ২০টা, বাংলা দেখে ইংরেজি।", when: "হাতে ৫ মিনিট থাকলে" },
    ],
  },
  {
    title: "🧠 Grammar ও বাক্য",
    links: [
      { href: "/smart-practice", icon: "🎯", title: "স্মার্ট অনুশীলন", body: "আপনার দুর্বল grammar থেকে বেছে ১০টা প্রশ্ন।", when: "কোন নিয়মে কাঁচা, তা ঠিক করতে" },
      { href: "/skills", icon: "🧩", title: "দক্ষতার মানচিত্র", body: "প্রতিটা grammar টপিকে আপনি কতটা পারেন।", when: "সপ্তাহে একবার দেখুন" },
      { href: "/practice?mode=sentence", icon: "🧱", title: "বাক্য সাজাও", body: "এলোমেলো শব্দ সাজিয়ে সঠিক বাক্য।", when: "বাক্য বানাতে আটকে গেলে" },
    ],
  },
  {
    title: "👂 শোনা ও ✍️ লেখা",
    links: [
      { href: "/practice?mode=listen", icon: "🎧", title: "শুনে লেখো", body: "বাক্য শুনে টাইপ করুন, ধীরে আর স্বাভাবিক গতিতে।", when: "কেউ বললে বুঝতে না পারলে" },
      { href: "/journal", icon: "✍️", title: "ইংরেজি ডায়েরি", body: "রোজ ৩–৫ লাইন লিখুন; AI ভুল ধরে দেয়।", when: "দিনের শেষে, বোনাস" },
      { href: "/mistakes", icon: "📕", title: "ভুলের খাতা", body: "চ্যাট, কল আর ক্লাসের সব ভুল নিজে থেকে জমা হয়; ঠিক করে বলুন।", when: "সপ্তাহে ২–৩ বার" },
    ],
  },
];

/** লাইব্রেরি: lessons by topic. */
export const LIBRARY: SiteGroup[] = [
  {
    title: "🧠 Grammar ও নিয়ম",
    links: [
      { href: "/grammar", icon: "🧠", title: "Grammar লাইব্রেরি", body: "প্রতিটা নিয়ম বাংলায়, উদাহরণ আর ছোট যাচাই।" },
      { href: "/learn", icon: "⚠️", title: "সাধারণ ভুল ও Tense চার্ট", body: "বাঙালিদের সাধারণ ভুল, এক পাতায় tense, শেখার টিপস।" },
      { href: "/starter", icon: "🧰", title: "Starter Kit", body: "১০০টা জরুরি verb, pronoun, প্রশ্নের শব্দ, formula।" },
    ],
  },
  {
    title: "🗂️ শব্দ ও বাক্য",
    links: [
      { href: "/vocab", icon: "🗂️", title: "শব্দের প্যাক", body: "বিষয় অনুযায়ী শব্দ, A1 থেকে C1।" },
      { href: "/phrases", icon: "🗣️", title: "দরকারি বাক্য", body: "দোকান, ডাক্তার, অফিস, ফোন — রেডিমেড বাক্য।" },
      { href: "/words", icon: "📖", title: "শব্দভান্ডার (ডিকশনারি)", body: "সাইটের সব শব্দ; ইংরেজি বা বাংলায় খুঁজুন।" },
    ],
  },
  {
    title: "🎧 শোনা, পড়া ও উচ্চারণ",
    links: [
      { href: "/listening", icon: "🎧", title: "শুনে বোঝা", body: "কথোপকথন শুনে প্রশ্নের উত্তর, A1 থেকে C1।" },
      { href: "/conversations", icon: "🎭", title: "কথোপকথন ও Role-play", body: "বাস্তব পরিস্থিতি শুনুন, তারপর নিজের অংশ বলুন।" },
      { href: "/reading", icon: "📖", title: "ছোট গল্প", body: "সহজ থেকে কঠিন, প্রতিটা বাক্যের বাংলাসহ।" },
      { href: "/sounds", icon: "🎙️", title: "উচ্চারণ", body: "V/B, S/SH, TH… শুনে বাছাই আর নিজে বলে যাচাই।" },
    ],
  },
];

/** The daily session, as the guide describes it (mirrors lib/session.ts). */
export const DAILY_SESSION = [
  { icon: "🔁", title: "রিভিশন", minutes: 5, body: "আগের শব্দ যেগুলো আজ দেখার কথা।", href: "/review" },
  { icon: "🆕", title: "আজকের শব্দ", minutes: 10, body: "Day-এর ১০টা নতুন শব্দ, ৪ ধাপে।", href: "/daily-words" },
  { icon: "👩‍🏫", title: "শিক্ষকের ক্লাস", minutes: 15, body: "আজকের grammar বাংলায় বুঝে মুখে অনুশীলন।", href: "/teacher" },
  { icon: "📖", title: "Day-এর পাঠ", minutes: 20, body: "শোনা, exercise, tense, বলা ও লেখা; শেষে চেকলিস্ট।", href: "/plan" },
  { icon: "📞", title: "পার্টনারের সাথে কথা", minutes: 7, body: "আজ যা শিখলেন, আসল কথায় ব্যবহার।", href: "/partner" },
] as const;

export const SESSION_MINUTES = DAILY_SESSION.reduce((m, s) => m + s.minutes, 0);

/** Pages that aren't in a section's link list but belong to it, with a one-line explanation. */
const EXTRA_PAGES: Record<string, { section: SiteSection["id"]; like?: string; title: string; body: string }> = {
  "/day": { section: "course", like: "/plan", title: "Day-এর পাঠ", body: "উপর থেকে নিচে ধাপগুলো ক্রম ধরে করুন; শেষে চেকলিস্টে টিক দিলে Day শেষ।" },
  "/test": { section: "course", like: "/plan", title: "সাপ্তাহিক টেস্ট", body: "২০টা প্রশ্ন। ৮০% বা বেশি হলে পরের সপ্তাহে যান, কম হলে দুর্বল Day-গুলো আবার দেখুন।" },
  "/session": { section: "course", title: "আজকের সেশন", body: "রোজকার কাজগুলো একটার পর একটা খোলে; একটা শেষ হলে পরেরটায় যান।" },
  "/placement": { section: "course", like: "/level-test", title: "ছোট প্ল্যান টেস্ট", body: "শুধু বলে ৪৫ দিনের কোন Day থেকে শুরু করবেন। পুরো লেভেল জানতে মূল লেভেল টেস্ট দিন।" },
  "/speaking": { section: "practice", like: "/partner", title: "কথা বলার অগ্রগতি", body: "পার্টনার আর ক্লাসে আপনি কতটা বলছেন, কোথায় উন্নতি হচ্ছে।" },
  "/dashboard": { section: "me", title: "আমার অগ্রগতি", body: "Streak, XP, শেষ করা Day আর টেস্টের ফল এক জায়গায়।" },
};

export type PageInfo = { section: SiteSection; links: SiteLink[]; active: string | null; title: string | null; body: string | null; when?: string };

const linksOf = (id: SiteSection["id"]): SiteLink[] =>
  id === "course" ? COURSE : id === "practice" ? PRACTICE.flatMap((g) => g.links) : id === "library" ? LIBRARY.flatMap((g) => g.links) : [];

/** Which section and page the learner is on, and what that page is for. */
export function pageInfo(pathname: string, mode: string | null): PageInfo | null {
  const section = sectionFor(pathname);
  if (!section) return null;
  const links = linksOf(section.id);
  const extraKey = Object.keys(EXTRA_PAGES).find((k) => pathname === k || pathname.startsWith(`${k}/`));
  const extra = extraKey ? EXTRA_PAGES[extraKey] : null;
  const match = links.find((l) => {
    const [path, query] = l.href.split("?");
    if (query) return pathname === path && query === `mode=${mode}`;
    return pathname === path || pathname.startsWith(`${path}/`);
  });
  if (match) return { section, links, active: match.href, title: match.title, body: match.body, when: match.when };
  if (extra) return { section, links, active: extra.like ?? null, title: extra.title, body: extra.body };
  return { section, links, active: null, title: null, body: null };
}
