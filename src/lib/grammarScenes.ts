// Moving pictures for grammar topics: a time line for tenses, a ball and a box
// for prepositions, and word tiles that change places when a sentence turns
// into a question, a passive or reported speech.

/** On the time line 0 is the past, 50 is now, 100 the future. */
export type TimeMark = { at: number; to?: number; kind: "dot" | "span" | "repeat" | "arrow"; label: string; soft?: boolean };
export type TimeScene = { en: string; bn: string; noteBn: string; marks: TimeMark[] };

/** One tile; the same id before and after is the same word moving. */
export type Tile = { id: string; text: string; tone?: "subject" | "verb" | "helper" | "new" };
export type MoveScene = { from: Tile[]; to: Tile[]; fromBn: string; toBn: string; noteBn: string };

export type PlaceId = "in" | "on" | "under" | "next to" | "behind" | "in front of" | "between" | "above" | "into" | "out of" | "through" | "over" | "along" | "towards";
export type PlaceScene = { word: PlaceId; en: string; bn: string };

export type GrammarScenes = { kind: "time"; items: TimeScene[] } | { kind: "move"; items: MoveScene[] } | { kind: "place"; items: PlaceScene[] };

const s = (id: string, text: string): Tile => ({ id, text, tone: "subject" });
const v = (id: string, text: string): Tile => ({ id, text, tone: "verb" });
const h = (id: string, text: string): Tile => ({ id, text, tone: "helper" });
const n = (id: string, text: string): Tile => ({ id, text, tone: "new" });
const t = (id: string, text: string): Tile => ({ id, text });

export const grammarScenes: Record<string, GrammarScenes> = {
  "present-simple": {
    kind: "time",
    items: [
      { en: "I drink tea every morning.", bn: "আমি রোজ সকালে চা খাই।", noteBn: "বারবার হয় এমন অভ্যাস: আগেও, এখনো, সামনেও।", marks: [{ at: 12, to: 88, kind: "repeat", label: "রোজ সকালে" }] },
      { en: "She works in a bank.", bn: "সে ব্যাংকে চাকরি করে।", noteBn: "সাধারণভাবে সত্যি; ঠিক এই মুহূর্তে কাজ করছে কি না, সেটা কথা না।", marks: [{ at: 15, to: 85, kind: "span", label: "সাধারণভাবে সত্যি", soft: true }] },
    ],
  },
  "present-continuous": {
    kind: "time",
    items: [
      { en: "I am cooking now.", bn: "আমি এখন রান্না করছি।", noteBn: "কাজটা শুরু হয়ে গেছে, শেষ হয়নি: “এখন” তার মাঝখানে।", marks: [{ at: 40, to: 60, kind: "span", label: "রান্না চলছে" }] },
      { en: "We are staying in Sylhet this week.", bn: "এই সপ্তাহে আমরা সিলেটে আছি।", noteBn: "এই মুহূর্ত না হলেও এখনকার কিছুদিনের কথা।", marks: [{ at: 32, to: 68, kind: "span", label: "এই সপ্তাহ", soft: true }] },
    ],
  },
  "past-simple": {
    kind: "time",
    items: [
      { en: "I called him yesterday.", bn: "আমি গতকাল তাকে ফোন করেছিলাম।", noteBn: "অতীতের একটা সময়ে হয়ে শেষ। এখনের সাথে যোগ নেই।", marks: [{ at: 25, kind: "dot", label: "গতকাল" }] },
      { en: "I got up, washed and left.", bn: "উঠলাম, হাতমুখ ধুলাম, বেরিয়ে গেলাম।", noteBn: "একটার পর একটা কাজ: সব past simple।", marks: [{ at: 14, kind: "dot", label: "got up" }, { at: 26, kind: "dot", label: "washed" }, { at: 38, kind: "dot", label: "left" }] },
    ],
  },
  "past-continuous": {
    kind: "time",
    items: [
      { en: "I was sleeping when you called.", bn: "তুমি যখন ফোন করলে, আমি ঘুমাচ্ছিলাম।", noteBn: "লম্বা কাজটা চলছিল (was sleeping), তার মাঝখানে ছোট একটা ঘটনা (called)।", marks: [{ at: 10, to: 42, kind: "span", label: "was sleeping" }, { at: 27, kind: "dot", label: "called" }] },
    ],
  },
  "used-to": {
    kind: "time",
    items: [{ en: "I used to live in Khulna.", bn: "আমি আগে খুলনায় থাকতাম।", noteBn: "আগে ছিল, এখন আর নেই।", marks: [{ at: 8, to: 38, kind: "span", label: "খুলনায় থাকতাম" }] }],
  },
  "present-perfect": {
    kind: "time",
    items: [
      { en: "I have lost my key.", bn: "আমি চাবি হারিয়ে ফেলেছি।", noteBn: "হারিয়েছে আগে, কিন্তু ফলটা এখন: ঘরে ঢুকতে পারছি না।", marks: [{ at: 28, kind: "dot", label: "হারালাম" }, { at: 30, to: 50, kind: "arrow", label: "ফল এখন" }] },
      { en: "I have worked here for three years.", bn: "আমি তিন বছর ধরে এখানে কাজ করছি।", noteBn: "তিন বছর আগে শুরু, এখনো চলছে।", marks: [{ at: 18, to: 50, kind: "span", label: "তিন বছর" }] },
      { en: "She has been to Cox's Bazar twice.", bn: "সে দুবার কক্সবাজার গেছে।", noteBn: "জীবনের অভিজ্ঞতা; কবে, সেটা বলা হয়নি।", marks: [{ at: 15, kind: "dot", label: "?" }, { at: 35, kind: "dot", label: "?" }] },
    ],
  },
  "present-perfect-continuous": {
    kind: "time",
    items: [{ en: "It has been raining since morning.", bn: "সকাল থেকে বৃষ্টি হচ্ছে।", noteBn: "সকালে শুরু, একটানা চলে এসে এখনো চলছে।", marks: [{ at: 20, to: 50, kind: "span", label: "বৃষ্টি" }, { at: 20, kind: "dot", label: "সকাল" }] }],
  },
  "past-perfect": {
    kind: "time",
    items: [
      { en: "The train had left before I arrived.", bn: "আমি পৌঁছানোর আগেই ট্রেন ছেড়ে গিয়েছিল।", noteBn: "দুটোই অতীত। যেটা আগে, সেটা had + V3।", marks: [{ at: 15, kind: "dot", label: "১. had left" }, { at: 36, kind: "dot", label: "২. arrived" }] },
    ],
  },
  future: {
    kind: "time",
    items: [
      { en: "I am going to buy a laptop.", bn: "আমি একটা ল্যাপটপ কিনব (ঠিক করে রেখেছি)।", noteBn: "সিদ্ধান্ত আগেই নেওয়া: be going to।", marks: [{ at: 30, kind: "dot", label: "সিদ্ধান্ত", soft: true }, { at: 32, to: 78, kind: "arrow", label: "" }, { at: 80, kind: "dot", label: "কিনব" }] },
      { en: "The phone is ringing. I'll get it.", bn: "ফোন বাজছে। আমি ধরছি।", noteBn: "সিদ্ধান্ত এই মুহূর্তে নেওয়া: will।", marks: [{ at: 50, kind: "dot", label: "এখনই ঠিক করলাম" }, { at: 52, to: 66, kind: "arrow", label: "" }] },
    ],
  },
  "arrangements-shall": {
    kind: "time",
    items: [{ en: "I am meeting Rafi on Friday.", bn: "শুক্রবার রাফির সাথে আমার দেখা হচ্ছে।", noteBn: "সময় আর লোক দুটোই ঠিক করা: ভবিষ্যৎ, তবু present continuous।", marks: [{ at: 78, kind: "dot", label: "শুক্রবার" }] }],
  },
  "future-continuous-perfect": {
    kind: "time",
    items: [
      { en: "This time tomorrow I will be flying to Dubai.", bn: "কাল এই সময়ে আমি দুবাইয়ের বিমানে থাকব।", noteBn: "ভবিষ্যতের ওই মুহূর্তে কাজটা চলতে থাকবে।", marks: [{ at: 66, to: 90, kind: "span", label: "will be flying" }, { at: 78, kind: "dot", label: "কাল এই সময়" }] },
      { en: "I will have finished by six.", bn: "ছয়টার মধ্যে আমার শেষ হয়ে যাবে।", noteBn: "ওই সময়ের আগেই কাজ শেষ।", marks: [{ at: 68, kind: "dot", label: "শেষ" }, { at: 86, kind: "dot", label: "ছয়টা", soft: true }] },
    ],
  },

  "sentence-structure": {
    kind: "move",
    items: [
      { fromBn: "বাংলার ক্রম: কর্তা, কর্ম, ক্রিয়া", from: [s("s", "আমি"), t("o", "ভাত"), v("v", "খাই")], toBn: "ইংরেজির ক্রম: কর্তা, ক্রিয়া, কর্ম", to: [s("s", "I"), v("v", "eat"), t("o", "rice")], noteBn: "ক্রিয়াটা শেষ থেকে মাঝখানে চলে আসে।" },
      { fromBn: "বাংলা", from: [s("s", "রিমা"), t("o", "ইংরেজি"), v("v", "শেখে")], toBn: "ইংরেজি", to: [s("s", "Rima"), v("v", "learns"), t("o", "English")], noteBn: "আগে কে, তারপর কী করে, তারপর কী।" },
    ],
  },
  "word-order": {
    kind: "move",
    items: [{ fromBn: "বাংলার ক্রম", from: [s("s", "আমি"), t("time", "রোজ"), t("place", "অফিসে"), v("v", "যাই")], toBn: "ইংরেজির ক্রম: কে, কী করে, কোথায়, কখন", to: [s("s", "I"), v("v", "go"), t("place", "to the office"), t("time", "every day")], noteBn: "জায়গা আগে, সময় শেষে।" }],
  },
  questions: {
    kind: "move",
    items: [
      { fromBn: "সাধারণ বাক্য", from: [s("s", "You"), h("b", "are"), t("o", "ready")], toBn: "প্রশ্ন", to: [h("b", "Are"), s("s", "you"), t("o", "ready?")], noteBn: "be verb নিজেই সামনে চলে আসে।" },
      { fromBn: "সাধারণ বাক্য", from: [s("s", "She"), v("v", "lives"), t("o", "in Dhaka")], toBn: "প্রশ্ন", to: [n("d", "Does"), s("s", "she"), v("v", "live"), t("o", "in Dhaka?")], noteBn: "Does সামনে বসে lives-এর s-টা নিয়ে নেয়।" },
    ],
  },
  "embedded-questions": {
    kind: "move",
    items: [{ fromBn: "সোজা প্রশ্ন", from: [t("w", "Where"), h("b", "is"), s("s", "the bank"), t("q", "?")], toBn: "ভদ্র প্রশ্ন", to: [n("c", "Could you tell me"), t("w", "where"), s("s", "the bank"), h("b", "is"), t("q", "?")], noteBn: "ভেতরের অংশে ক্রম আবার সাধারণ বাক্যের মতো: the bank is।" }],
  },
  "passive-voice": {
    kind: "move",
    items: [{ fromBn: "Active: কে করে", from: [s("a", "Karim"), v("v", "repairs"), t("o", "phones")], toBn: "Passive: কী হয়", to: [t("o", "Phones"), n("b", "are"), v("v", "repaired"), t("by", "by"), s("a", "Karim")], noteBn: "কর্ম সামনে আসে, তারপর be + V3।" }],
  },
  "reported-speech": {
    kind: "move",
    items: [{ fromBn: "রিমার নিজের কথা", from: [s("s", "“I"), h("b", "am"), t("o", "tired.”")], toBn: "রিমা কী বলেছিল", to: [n("r", "Rima said"), s("s", "she"), h("b", "was"), t("o", "tired.")], noteBn: "I হয় she, am এক ধাপ পেছনে গিয়ে was।" }],
  },
  causatives: {
    kind: "move",
    items: [{ fromBn: "নিজে করেছি", from: [s("s", "I"), v("v", "cut"), t("o", "my hair")], toBn: "অন্যকে দিয়ে করিয়েছি", to: [s("s", "I"), n("h", "had"), t("o", "my hair"), v("v", "cut")], noteBn: "had + জিনিস + V3: ক্রিয়াটা শেষে চলে যায়।" }],
  },
  inversion: {
    kind: "move",
    items: [{ fromBn: "সাধারণ বাক্য", from: [s("s", "I"), h("h", "have"), t("n", "never"), v("v", "seen"), t("o", "such a crowd.")], toBn: "জোর দিয়ে", to: [t("n", "Never"), h("h", "have"), s("s", "I"), v("v", "seen"), t("o", "such a crowd.")], noteBn: "Never সামনে এলে বাক্য প্রশ্নের মতো উল্টে যায়।" }],
  },
  "cleft-sentences": {
    kind: "move",
    items: [{ fromBn: "সাধারণ বাক্য", from: [s("s", "Rafi"), v("v", "broke"), t("o", "the glass.")], toBn: "রাফির ওপর জোর", to: [n("i", "It was"), s("s", "Rafi"), n("w", "who"), v("v", "broke"), t("o", "the glass.")], noteBn: "It was … who দিয়ে একজনকে আলোর নিচে আনা।" }],
  },

  prepositions: {
    kind: "place",
    items: [
      { word: "in", en: "The ball is in the box.", bn: "বলটা বাক্সের ভেতরে।" },
      { word: "on", en: "The ball is on the box.", bn: "বলটা বাক্সের উপরে (গায়ে লেগে)।" },
      { word: "under", en: "The ball is under the box.", bn: "বলটা বাক্সের নিচে।" },
      { word: "above", en: "The ball is above the box.", bn: "বলটা বাক্সের উপরে (শূন্যে)।" },
      { word: "next to", en: "The ball is next to the box.", bn: "বলটা বাক্সের পাশে।" },
      { word: "between", en: "The ball is between the boxes.", bn: "বলটা দুই বাক্সের মাঝখানে।" },
      { word: "behind", en: "The ball is behind the box.", bn: "বলটা বাক্সের পেছনে।" },
      { word: "in front of", en: "The ball is in front of the box.", bn: "বলটা বাক্সের সামনে।" },
    ],
  },
  "movement-prepositions": {
    kind: "place",
    items: [
      { word: "into", en: "The ball goes into the box.", bn: "বলটা বাক্সের ভেতরে ঢুকছে।" },
      { word: "out of", en: "The ball comes out of the box.", bn: "বলটা বাক্স থেকে বেরোচ্ছে।" },
      { word: "through", en: "The ball goes through the box.", bn: "বলটা বাক্সের ভেতর দিয়ে চলে যাচ্ছে।" },
      { word: "over", en: "The ball jumps over the box.", bn: "বলটা বাক্সের উপর দিয়ে লাফিয়ে যাচ্ছে।" },
      { word: "along", en: "The ball rolls along the road.", bn: "বলটা রাস্তা ধরে গড়াচ্ছে।" },
      { word: "towards", en: "The ball moves towards the box.", bn: "বলটা বাক্সের দিকে যাচ্ছে।" },
    ],
  },
};
