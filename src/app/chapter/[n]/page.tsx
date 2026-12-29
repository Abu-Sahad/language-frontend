import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ChapterFrames } from "@/components/ChapterFrames";
import { ChapterStatus, ChapterSteps } from "@/components/ChapterSteps";
import { ChapterWarmUp } from "@/components/ChapterWarmUp";
import { LessonQuiz } from "@/components/LessonQuiz";
import { SpeakButton } from "@/components/SpeakButton";
import { ApiError, getChapter } from "@/lib/api";
import type { ChapterDetail } from "@/lib/types";

const bn = (n: number) => n.toLocaleString("bn-BD");

const load = cache(async (param: string): Promise<ChapterDetail> => {
  const n = Number(param);
  if (!Number.isInteger(n) || n < 1) notFound();
  try {
    return await getChapter(n);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
});

export async function generateMetadata({ params }: PageProps<"/chapter/[n]">): Promise<Metadata> {
  const c = await load((await params).n);
  return { title: `অধ্যায় ${bn(c.n)}: ${c.titleBn}`, description: c.goalBn };
}

export default async function ChapterPage({ params }: PageProps<"/chapter/[n]">) {
  const c = await load((await params).n);
  const after = c.lastInLevel
    ? { href: `/levels/${c.level}`, label: `🏁 ${c.levelCode} লেভেল-আপ টেস্ট দিন` }
    : c.next
      ? { href: `/chapter/${c.next.n}`, label: `অধ্যায় ${bn(c.next.n)}: ${c.next.titleBn}` }
      : { href: "/levels", label: "সূচিপত্র" };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="hero">
        <nav className="relative text-sm text-white/70" aria-label="আপনি এখানে">
          <Link href="/levels" className="hover:text-white hover:underline">
            📖 সূচিপত্র
          </Link>{" "}
          ›{" "}
          <Link href={`/levels#level-${c.level}`} className="hover:text-white hover:underline">
            {c.levelCode} · {c.levelTitleBn}
          </Link>
        </nav>
        <div className="relative mt-5 flex items-start gap-4">
          <span aria-hidden className="hidden h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-4xl ring-1 ring-white/20 sm:flex">
            {c.icon}
          </span>
          <div>
            <p className="eyebrow">অধ্যায় {bn(c.n)}</p>
            <h1 className="page-title mt-1">{c.titleBn}</h1>
            <p className="mt-1 text-lg text-white/75">{c.title}</p>
          </div>
        </div>
        <p className="bn relative mt-5 max-w-3xl text-lg text-white/90">{c.sceneBn}</p>
        <ChapterStatus chapter={c} />
      </header>

      {c.warmUp ? <ChapterWarmUp key={c.n} n={c.n} warmUp={c.warmUp} /> : null}

      <section className="card" aria-labelledby="goal">
        <h2 id="goal" className="text-xl font-semibold">
          এই অধ্যায় শেষে পারবেন
        </h2>
        <p className="bn mt-1 text-muted">{c.goalBn}</p>
        <ul className="bn mt-3 space-y-1.5">
          {c.canDo.map((x) => (
            <li key={x} className="flex gap-2">
              <span aria-hidden className="text-good">
                ✓
              </span>
              {x}
            </li>
          ))}
        </ul>
      </section>

      <section className="card" aria-labelledby="patterns">
        <h2 id="patterns" className="text-xl font-semibold">
          বাক্যের ছাঁচ
        </h2>
        <p className="bn mt-1 text-muted">ছাঁচ একটা, বাক্য অনেক। নিচের শব্দে চাপ দিয়ে বদলান, শুনুন, তারপর জোরে বলুন।</p>
        <ChapterFrames frames={c.frames} />
        <p className="bn mt-5 rounded-xl bg-warn-soft p-3">
          <b>🧷 মনে রাখার কৌশল:</b> {c.hookBn}
        </p>
      </section>

      <section className="card" aria-labelledby="steps">
        <h2 id="steps" className="text-xl font-semibold">
          এই অধ্যায়ের পাঠ
        </h2>
        <p className="bn mt-1 text-muted">উপর থেকে নিচে করুন। শেষ হওয়া পাঠে নিজে থেকেই ✓ পড়বে।</p>
        <ChapterSteps steps={c.steps} />
      </section>

      <section className="card" aria-labelledby="speak">
        <h2 id="speak" className="text-xl font-semibold">
          এবার নিজে বলুন
        </h2>
        <p className="bn mt-1 text-muted">প্রশ্নটা শুনুন, দেওয়া শুরুটা ধরে জোরে উত্তর দিন। দুই-তিন বাক্যই যথেষ্ট।</p>
        <ol className="mt-3 divide-y divide-line">
          {c.talk.map(([en, bnText, starter]) => (
            <li key={en} className="flex items-start justify-between gap-3 py-3">
              <div>
                <p className="text-lg font-semibold">{en}</p>
                <p className="bn text-muted">{bnText}</p>
                <p className="mt-1 text-brand">{starter}</p>
              </div>
              <SpeakButton text={en} />
            </li>
          ))}
        </ol>
        <div className="mt-3 rounded-xl bg-paper p-4">
          <h3 className="font-semibold">লেখার কাজ</h3>
          <p className="mt-1">{c.write[0]}</p>
          <p className="bn text-muted">{c.write[1]}</p>
          <Link href="/journal" className="btn-ghost mt-3">
            ✍️ ডায়েরিতে লিখুন, ভুল ধরে দেবে
          </Link>
        </div>
      </section>

      <figure className="card border-violet/30 bg-violet-soft">
        <blockquote className="text-xl leading-relaxed font-semibold">
          {c.quote.en.split(" / ").map((line, i) => (
            <span key={i} className="block">
              {line}
            </span>
          ))}
        </blockquote>
        <p className="bn mt-2">{c.quote.bn.replaceAll(" / ", " ")}</p>
        <figcaption className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
          <span>
            {c.quote.by}, <cite>{c.quote.work}</cite>
          </span>
          <SpeakButton text={c.quote.en.replaceAll(" / ", " ")} />
        </figcaption>
        <p className="bn mt-3 border-t border-violet/20 pt-3 text-sm">{c.quote.noteBn}</p>
      </figure>

      <div id="test" className="scroll-mt-20">
        <LessonQuiz
          key={`chapter-${c.n}`}
          kind="chapter"
          slug={String(c.n)}
          questions={c.test.questions}
          passMark={c.test.pass}
          title={`🏁 অধ্যায়ের টেস্ট (${bn(c.test.questions.length)}টার মধ্যে ${bn(c.test.pass)}টা ঠিক হলে পাস)`}
          after={after}
        />
        <p className="bn mt-2 text-sm text-muted">আগে থেকেই জানেন? সরাসরি টেস্ট দিন; পাস করলে অধ্যায়টা শেষ ধরা হবে।</p>
      </div>

      <details className="card reveal group">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">
          বই থেকে আরও পড়তে চাইলে
          <span className="text-muted transition group-open:rotate-180" aria-hidden>
            ▾
          </span>
        </summary>
        <p className="bn mt-2 text-sm text-muted">এই অধ্যায়ের বিষয় এসব বইয়ের যেখানে আছে। এখানকার লেখা আমাদের নিজের; বই থেকে নেওয়া শুধু কোন বিষয়ের পরে কোনটা, সেই ধারণা।</p>
        <ul className="mt-3 divide-y divide-line">
          {c.refs.map((r) => (
            <li key={r.id} className="py-2">
              <p>
                <b>{r.title}</b>, {r.by}
                {r.units ? <span className="text-brand"> · {r.units}</span> : null}
              </p>
              <p className="bn text-sm text-muted">{r.whyBn}</p>
            </li>
          ))}
        </ul>
        <p className="bn mt-3">
          <Link href="/books" className="font-semibold text-brand underline">
            📗 বই ধরে পড়ুন
          </Link>
          : শুরুর তিনটা বইয়ের কোন Unit এখানে কোন পাঠে, এক পাতায়।
        </p>
      </details>

      <nav className="flex flex-wrap justify-between gap-3" aria-label="অন্য অধ্যায়">
        {c.prev ? (
          <Link href={`/chapter/${c.prev.n}`} className="btn-ghost">
            ← {bn(c.prev.n)}. {c.prev.titleBn}
          </Link>
        ) : (
          <span />
        )}
        {c.next ? (
          <Link href={`/chapter/${c.next.n}`} className="btn-ghost">
            {bn(c.next.n)}. {c.next.titleBn} →
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
}
