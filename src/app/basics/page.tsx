import type { Metadata } from "next";
import Link from "next/link";
import { MarkDoneButton } from "@/components/LessonQuiz";
import { SpeakButton } from "@/components/SpeakButton";
import { WordDrill } from "@/components/WordDrill";
import { getBasics, getLevels } from "@/lib/api";

export const metadata: Metadata = { title: "শুরুর পাঠ — A থেকে Z" };

const toc = [
  ["alphabet", "A–Z বর্ণমালা"],
  ["phonics", "উচ্চারণের নিয়ম"],
  ["numbers", "সংখ্যা"],
  ["time", "দিন, মাস ও সময়"],
  ["words", "রোজকার শব্দ"],
] as const;

function Section({
  id,
  title,
  sub,
  doneSlug,
  children,
}: {
  id: string;
  title: string;
  sub: string;
  doneSlug?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-20">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">{title}</h2>
          <p className="bn text-muted">{sub}</p>
        </div>
        {doneSlug ? <MarkDoneButton kind="basics" slug={doneSlug} /> : null}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function WordGrid({ words }: { words: [string, string][] }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {words.map(([en, bn]) => (
        <div key={en} className="flex items-center justify-between rounded-xl border border-line bg-white px-3 py-2">
          <span>
            <span className="font-semibold">{en}</span>
            <span className="bn ml-2 text-muted">{bn}</span>
          </span>
          <SpeakButton text={en.replace(/\s*\(.*\)/, "")} />
        </div>
      ))}
    </div>
  );
}

export default async function BasicsPage() {
  const [b, levels] = await Promise.all([getBasics(), getLevels()]);
  const chapters = levels.flatMap((l) => l.chapters);
  /** The chapter after the last one that uses this page. */
  const next = (chapters.findLast((c) => c.steps.some((s) => s.kind === "basics"))?.n ?? 0) + 1;

  return (
    <div className="space-y-12">
      <header className="hero">
        <div className="relative max-w-3xl">
          <p className="chip bg-white/15 text-white">একদম শুরু</p>
          <h1 className="page-title mt-3">শুরুর পাঠ: A থেকে Z</h1>
          <p className="bn mt-3 text-lg text-white/85">
            ইংরেজি অক্ষর, উচ্চারণের নিয়ম, সংখ্যা, দিন-মাস আর রোজকার শব্দ। Starter লেভেলের অধ্যায়গুলোর ভিত্তি এগুলোই।
            প্রতিটা শব্দে 🔊 চাপ দিয়ে শুনুন, তারপর জোরে বলুন।
          </p>
          <nav className="mt-5 flex flex-wrap gap-2" aria-label="এই পাতায়">
            {toc.map(([id, label]) => (
              <a key={id} href={`#${id}`} className="chip bg-white text-brand hover:bg-brand-soft">
                {label}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <Section id="alphabet" title="A–Z বর্ণমালা" sub="২৬টা অক্ষর — বড় হাতের, ছোট হাতের, নাম আর ধ্বনি" doneSlug="alphabet">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {b.alphabet.map((l) => (
            <div key={l.upper} className="card relative p-4 text-center sm:p-4">
              <p className="text-4xl font-bold text-brand">
                {l.upper}
                <span className="ml-1 text-3xl text-muted">{l.lower}</span>
              </p>
              <p className="bn mt-1 text-sm">
                নাম: <strong>{l.nameBn}</strong>
              </p>
              <p className="bn text-xs text-muted">ধ্বনি: {l.soundBn}</p>
              <p className="mt-2 font-semibold">{l.word}</p>
              <p className="bn text-xs text-muted">{l.wordBn}</p>
              <SpeakButton text={`${l.upper}. ${l.word}`} className="absolute top-2 right-2" />
            </div>
          ))}
        </div>
        <p className="bn mt-4 rounded-xl bg-warn-soft p-3">
          💡 Vowel (স্বরবর্ণ) মাত্র ৫টা: <strong>A, E, I, O, U</strong>। বাকি ২১টা consonant। an/a বসানো, বানান — সব জায়গায় এই ভাগটা কাজে লাগে।
        </p>
      </Section>

      <Section id="phonics" title="উচ্চারণের নিয়ম (Phonics)" sub="কিছু অক্ষর একসাথে বসলে নতুন ধ্বনি তৈরি করে" doneSlug="phonics-rules">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {b.phonics.map((p) => (
            <div key={p.pattern} className="card p-4 sm:p-4">
              <p className="font-mono text-xl font-bold text-brand">{p.pattern}</p>
              <p className="bn text-sm">{p.soundBn}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {p.examples.map((e) => (
                  <span key={e} className="inline-flex items-center rounded-lg bg-paper pl-2 text-sm font-semibold">
                    {e}
                    <SpeakButton text={e} />
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section id="numbers" title="সংখ্যা" sub="দাম, সময়, ফোন নম্বর — সব জায়গায় লাগে">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {b.numbers.map((n) => (
            <div key={n.n} className="flex items-center justify-between rounded-xl border border-line bg-white px-3 py-2">
              <span>
                <span className="mr-2 text-lg font-bold text-brand">{n.n}</span>
                <span className="font-medium">{n.en}</span>
                <span className="bn block text-xs text-muted">{n.bn}</span>
              </span>
              <SpeakButton text={n.en.replace(/\s*\(.*\)/, "")} />
            </div>
          ))}
        </div>
        <ul className="bn mt-4 space-y-2">
          {b.numberTipsBn.map((t) => (
            <li key={t} className="rounded-xl bg-paper p-3">
              💡 {t}
            </li>
          ))}
        </ul>
        <h3 className="mt-6 text-lg font-semibold">ক্রমবাচক (১ম, ২য়…)</h3>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {b.ordinals.map(([n, en, bn]) => (
            <div key={n} className="flex items-center justify-between rounded-xl border border-line bg-white px-3 py-2">
              <span>
                <span className="font-bold text-brand">{n}</span> <span className="font-medium">{en}</span>
                <span className="bn block text-xs text-muted">{bn}</span>
              </span>
              <SpeakButton text={en} />
            </div>
          ))}
        </div>
        <div className="mt-6">
          <WordDrill kind="basics" slug="numbers" words={b.drills.numbers} />
        </div>
      </Section>

      <Section id="time" title="দিন, মাস ও সময়" sub="সপ্তাহের দিন, ১২ মাস আর সময় বলার নিয়ম">
        <div className="space-y-5">
          <div>
            <h3 className="mb-2 font-semibold">সপ্তাহের ৭ দিন</h3>
            <WordGrid words={b.days} />
          </div>
          <div>
            <h3 className="mb-2 font-semibold">১২ মাস</h3>
            <WordGrid words={b.months} />
          </div>
        </div>
        <div className="mt-4">
          <WordDrill kind="basics" slug="time" words={b.drills.time} />
        </div>
        <h3 className="mt-6 mb-2 font-semibold">সময় বলা</h3>
        <WordGrid words={b.time} />
      </Section>

      <section id="words" className="scroll-mt-20">
        <h2 className="text-2xl font-bold">রোজকার শব্দ</h2>
        <p className="bn text-muted">বিষয় অনুযায়ী সাজানো। প্রতিটা ভাগ শুনে জোরে বলুন, তারপর নিচের অনুশীলনে মনে করে বলুন।</p>
        <div className="mt-4 space-y-6">
          {b.groups.map((g) => (
            <div key={g.id} id={`w-${g.id}`} className="card scroll-mt-20 space-y-3">
              <h3 className="text-lg font-semibold">
                <span aria-hidden>{g.icon}</span> {g.title}
              </h3>
              <WordGrid words={g.words} />
              <WordDrill kind="basics" slug={g.id} words={b.drills[g.id]} />
            </div>
          ))}
        </div>
      </section>

      <div className="hero text-center">
        <h2 className="text-2xl font-bold">ভিত্তি তৈরি! এবার আসল যাত্রা শুরু</h2>
        <p className="bn mt-2 text-white/85">এরপর নিজের পরিচয় দেওয়া আর am / is / are দিয়ে প্রথম বাক্য।</p>
        <Link href={`/chapter/${next}`} className="btn-primary mt-4 bg-white text-brand hover:bg-brand-soft">
          অধ্যায় {next.toLocaleString("bn-BD")} খুলুন →
        </Link>
      </div>
    </div>
  );
}
