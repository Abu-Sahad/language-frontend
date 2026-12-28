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

/** Heading of each level's section. */
export const LEVEL_HEAD: Record<Cefr, string> = {
  A1: "শুরুর ধাপ",
  A2: "পরের ধাপ",
  B1: "আত্মবিশ্বাসী ইংরেজি",
  B2: "দক্ষ ইংরেজি",
  C1: "উন্নত ইংরেজি",
};

export const chipFor = (level: string | undefined) => LEVEL_CHIP[(level ?? "B1") as Cefr] ?? LEVEL_CHIP.B1;
