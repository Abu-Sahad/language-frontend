import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Flashcards } from "@/components/Flashcards";
import { MarkDoneButton } from "@/components/LessonQuiz";
import { SpeakButton } from "@/components/SpeakButton";
import { getWordPacks } from "@/lib/api";
import { PageHeader } from "@/components/PageHeader";

async function load(id: string) {
  const packs = await getWordPacks();
  const i = packs.findIndex((p) => p.id === id);
  if (i < 0) notFound();
  return { pack: packs[i], prev: packs[i - 1] ?? null, next: packs[i + 1] ?? null };
}

export async function generateMetadata({ params }: PageProps<"/vocab/[id]">): Promise<Metadata> {
  const { pack } = await load((await params).id);
  return { title: `${pack.titleBn} — শব্দের প্যাক` };
}

export default async function VocabPackPage({ params }: PageProps<"/vocab/[id]">) {
  const { pack, prev, next } = await load((await params).id);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        path="/vocab"
        parent={{ href: "/vocab", label: "শব্দের প্যাক" }}
        icon={pack.icon}
        title={pack.titleBn}
        sub={<>{pack.title} · লেভেল {pack.level} · {pack.words.length} শব্দ</>}
      />

      <section className="card">
        <h2 className="text-xl font-semibold">১. শুনুন আর জোরে বলুন</h2>
        <ul className="mt-3 grid gap-x-6 sm:grid-cols-2">
          {pack.words.map((w) => (
            <li key={w.en} className="flex items-center justify-between gap-2 border-b border-line py-2">
              <span>
                <span className="block font-semibold">{w.en}</span>
                <span className="bn text-sm text-muted">{w.bn}</span>
              </span>
              <span className="flex">
                <SpeakButton text={w.en} />
                <SpeakButton text={w.en} slow />
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">২. Flashcard দিয়ে মুখস্থ করুন</h2>
        <Flashcards key={pack.id} words={pack.words} title={pack.titleBn} />
      </section>

      <section className="card flex flex-wrap items-center justify-between gap-3 bg-paper">
        <p className="bn">
          ৩. প্রতিটা শব্দ দিয়ে নিজের জীবনের একটা বাক্য বানিয়ে বলুন বা ডায়েরিতে লিখুন। সব শব্দ মনে থাকলে প্যাকটা শেষ হিসেবে চিহ্নিত করুন।
        </p>
        <MarkDoneButton kind="words" slug={pack.id} label="এই প্যাক শিখেছি ✓" />
      </section>

      <nav className="flex justify-between gap-3" aria-label="অন্য প্যাক">
        {prev ? (
          <Link href={`/vocab/${prev.id}`} className="btn-ghost">
            ← {prev.titleBn}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={`/vocab/${next.id}`} className="btn-primary">
            {next.titleBn} →
          </Link>
        ) : (
          <Link href="/levels" className="btn-primary">
            লেভেল রোডম্যাপ →
          </Link>
        )}
      </nav>
    </div>
  );
}
