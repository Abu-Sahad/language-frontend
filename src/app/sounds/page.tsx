import type { Metadata } from "next";
import Link from "next/link";
import { bnNum } from "@/lib/bn";
import { HardSoundsCard } from "@/components/HardSounds";
import { DoneCheck, DoneCount } from "@/components/LessonQuiz";
import { getSounds } from "@/lib/api";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "উচ্চারণ অনুশীলন" };

const LEVELS = [
  ["A1", "প্রথমে এগুলো", "যে শব্দগুলো গুলিয়ে গেলে মানুষ ভুল বোঝে"],
  ["A2", "তারপর", "TH, ছোট-লম্বা স্বর, -ed আর -s"],
  ["B1", "শেষে", "জোর আর নীরব অক্ষর — স্বাভাবিক শোনানোর জন্য"],
] as const;

export default async function SoundsPage() {
  const sounds = await getSounds();

  return (
    <div className="space-y-8">
      <PageHeader
        path="/sounds"
        title="উচ্চারণ অনুশীলন"
        aside={<DoneCount kind="sounds" total={sounds.length} />}
        intro={<>বাংলাভাষীদের জন্য সবচেয়ে কঠিন {bnNum(sounds.length)}টা ধ্বনি। প্রতিটা পাঠে মুখ কীভাবে নাড়াবেন তা বাংলায় বোঝানো আছে, তারপর শুনে বাছাইয়ের খেলা, শেষে নিজে বলে যাচাই। দিনে একটা পাঠ, ১০ মিনিট।</>}
      />
      <HardSoundsCard />

      {LEVELS.map(([level, head, sub]) => (
        <section key={level}>
          <h2 className="text-2xl font-bold">
            <span className="chip mr-2 bg-brand-soft align-middle text-brand">{level}</span>
            {head}
          </h2>
          <p className="bn text-muted">{sub}</p>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sounds
              .filter((s) => s.level === level)
              .map((s) => (
                <li key={s.id}>
                  <Link href={`/sounds/${s.id}`} className="card reveal group flex h-full items-start gap-4 transition hover:border-brand">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-paper text-2xl" aria-hidden>
                      {s.icon}
                    </span>
                    <span className="flex-1">
                      <span className="flex items-start justify-between gap-2">
                        <span className="text-lg font-semibold group-hover:text-brand">{s.title}</span>
                        <DoneCheck kind="sounds" slug={s.id} />
                      </span>
                      <span className="bn block text-muted">{s.titleBn}</span>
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
