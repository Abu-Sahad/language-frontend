// One place for how CEFR levels look and what they mean on library pages.

export const CEFR = ["A1", "A2", "B1", "B2", "C1"] as const;
export type Cefr = (typeof CEFR)[number];

export const LEVEL_CHIP: Record<Cefr, string> = {
  A1: "bg-good-soft text-good",
  A2: "bg-violet-soft text-violet",
  B1: "bg-brand-soft text-brand",
  B2: "bg-warn-soft text-warn",
  C1: "bg-bad-soft text-bad",
};

/** Heading and "who is this for" line for each level, tied to the course ladder. */
export const LEVEL_INFO: Record<Cefr, { head: string; who: string }> = {
  A1: { head: "শুরুর ধাপ", who: "লেভেল ১ · Day 1–15 চলাকালীন" },
  A2: { head: "পরের ধাপ", who: "লেভেল ২ · Day 16–30 চলাকালীন" },
  B1: { head: "আত্মবিশ্বাসী ইংরেজি", who: "লেভেল ৩–৪ · Day 31–45 আর তার পরে" },
  B2: { head: "দক্ষ ইংরেজি", who: "লেভেল ৫ · কোর্সের পরে" },
  C1: { head: "উন্নত ইংরেজি", who: "লেভেল ৬ · কোর্সের পরে" },
};

export const chipFor = (level: string | undefined) => LEVEL_CHIP[(level ?? "B1") as Cefr] ?? LEVEL_CHIP.B1;
