import type { Metadata } from "next";
import Link from "next/link";
import { bnNum } from "@/lib/bn";
import { DoneCheck, DoneCount } from "@/components/LessonQuiz";
import { LevelJump } from "@/components/LevelGroups";
import { getWordPacks } from "@/lib/api";
import { LEVEL_CHIP } from "@/lib/cefr";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "শব্দের প্যাক — বিষয় অনুযায়ী শব্দ" };

const LEVELS = [
  ["A1", "শুরুর শব্দ", "পরিবার, শরীর, রং, ফল-সবজি, প্রাণী, রোজকার কাজ"],
  ["A2", "পরের ধাপ", "স্বাস্থ্য, ভ্রমণ, শহর, উৎসব, ফোন ও ইন্টারনেট"],
  ["B1", "আত্মবিশ্বাসী ইংরেজি", "অফিস, ব্যবসা, খবর, মতামত, আইন-আদালত"],
  ["B2", "দক্ষ ইংরেজি", "phrasal verb, collocation, ক্যারিয়ার, বিজ্ঞান"],
  ["C1", "উন্নত ইংরেজি", "একাডেমিক শব্দ, idiom, বিতর্ক, সূক্ষ্ম অর্থের বিশেষণ"],
] as const;

export default async function VocabPage() {
  const packs = await getWordPacks();
  const total = packs.reduce((n, p) => n + p.words.length, 0);

  return (
    <div className="space-y-8">
      <PageHeader
        path="/vocab"
        title="শব্দের প্যাক"
        aside={<DoneCount kind="words" total={packs.length} />}
        intro={<>বিষয় অনুযায়ী সাজানো {bnNum(packs.length)}টা প্যাকে {bnNum(total)}টা শব্দ, সহজ থেকে কঠিন। প্রতিটা প্যাকে শব্দ আর উদাহরণ শুনুন, তারপর বাংলা দেখে ইংরেজিটা মনে করে বলুন। দিনে একটা প্যাক যথেষ্ট।</>}
      />

      <LevelJump id="pk" counts={Object.fromEntries(LEVELS.map(([l]) => [l, packs.filter((p) => p.level === l).length]))} />

      {LEVELS.map(([level, head, sub]) => (
        <section key={level} id={`pk-${level}`} className="scroll-mt-28">
          <h2 className="text-2xl font-bold">
            <span className={`chip mr-2 align-middle ${LEVEL_CHIP[level]}`}>{level}</span>
            {head}
          </h2>
          <p className="bn text-muted">{sub}</p>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {packs
              .filter((p) => p.level === level)
              .map((p) => (
                <li key={p.id}>
                  <Link href={`/vocab/${p.id}`} className="card reveal group flex h-full flex-col transition hover:border-brand">
                    <span className="flex items-start justify-between gap-2">
                      <span className="text-3xl" aria-hidden>
                        {p.icon}
                      </span>
                      <DoneCheck kind="words" slug={p.id} />
                    </span>
                    <span className="bn mt-2 text-lg font-semibold group-hover:text-brand">{p.titleBn}</span>
                    <span className="text-sm text-muted">{p.title}</span>
                    <span className="mt-auto pt-2 text-xs text-muted">
                      {bnNum(p.words.length)} শব্দ · {p.words.slice(0, 3).map((w) => w.en).join(", ")}…
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
