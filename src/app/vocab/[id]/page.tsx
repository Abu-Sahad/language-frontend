import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { WordDrill } from "@/components/WordDrill";
import { WordLine } from "@/components/WordLine";
import { getWordPacks } from "@/lib/api";
import { bnNum } from "@/lib/bn";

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
        sub={<>{pack.title} · লেভেল {pack.level} · {bnNum(pack.words.length)}টা শব্দ</>}
      />

      <section className="card">
        <h2 className="text-xl font-semibold">১. শুনুন আর জোরে বলুন</h2>
        <ul className="mt-3 grid gap-x-6 sm:grid-cols-2">
          {pack.words.map((w) => (
            <li key={w.en} className="border-b border-line py-1.5">
              <WordLine say={w.en} example={w.example}>
                <span className="font-semibold">{w.en}</span> <span className="bn text-muted">{w.bn}</span>
              </WordLine>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">২. মনে করে বলুন</h2>
        <WordDrill key={pack.id} kind="words" slug={pack.id} words={pack.words} />
      </section>

      <section className="card flex flex-wrap items-center justify-between gap-3 bg-paper">
        <p className="bn">
          <b>৩. নিজের কথায় বসান।</b> পাঁচটা শব্দ বেছে নিজের জীবনের পাঁচটা বাক্য বানান। ডায়েরিতে লিখলে AI ভুল ধরে দেবে।
        </p>
        <Link href="/journal" className="btn-ghost">
          ✍️ ডায়েরিতে লিখুন
        </Link>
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
            সূচিপত্র →
          </Link>
        )}
      </nav>
    </div>
  );
}
