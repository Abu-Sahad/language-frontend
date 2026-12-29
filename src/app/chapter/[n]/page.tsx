import type { Metadata } from "next";
import Link from "next/link";
import { Frames } from "@/components/chapter/Frames";
import { LessonList, StartButton, WarmUpStrip } from "@/components/chapter/Opener";
import { Icon } from "@/components/Icon";
import { GUTTER, Ruled, Spread } from "@/components/lesson/Shell";
import { SpeakButton } from "@/components/SpeakButton";
import { bnNum as bn } from "@/lib/bn";
import { loadChapter } from "@/lib/chapter";

export async function generateMetadata({ params }: PageProps<"/chapter/[n]">): Promise<Metadata> {
  const c = await loadChapter((await params).n);
  return { title: `Chapter ${c.n}: ${c.titleBn}`, description: c.goalBn };
}

/** The first page of a chapter: what it is about, where to start, and all its lessons. */
export default async function ChapterPage({ params }: PageProps<"/chapter/[n]">) {
  const c = await loadChapter((await params).n);
  return (
    <article>
      <header className="relative overflow-hidden border-b-[1.5px] border-ink bg-flag">
        <span aria-hidden className="absolute top-[-0.22em] right-[0.04em] text-[15rem] leading-none font-extrabold text-white/55 select-none sm:text-[23rem]">
          {bn(c.n)}
        </span>
        <div className={`${GUTTER} relative pt-6 pb-7 sm:pt-9 sm:pb-9`}>
          <p className="font-bold">
            Chapter {c.n} · {c.levelCode} · {c.levelTitleBn}
          </p>
          <h1 className="mt-2 max-w-3xl text-[2.375rem] leading-[1.15] sm:text-[3.75rem]">{c.titleBn}</h1>
        </div>
      </header>
      <p className="border-b-[1.5px] border-ink pt-1.5 pb-2.5 text-[1.75rem] font-bold sm:text-[2.375rem]" lang="en">
        <Ruled>{c.title}</Ruled>
      </p>
      <WarmUpStrip key={c.n} c={c} />

      <Spread
        long
        left={
          <>
            <p className="text-xl leading-relaxed sm:text-[1.4375rem]">{c.sceneBn}</p>
            <div className="mt-7">
              <StartButton c={c} />
            </div>
            <h2 className="mt-10 text-xl sm:text-2xl">এই অধ্যায় শেষে</h2>
            <ul className="mt-3 space-y-2.5 text-lg">
              {c.canDo.map((x) => (
                <li key={x} className="flex items-start gap-3">
                  <span className="mt-1 grid size-6 shrink-0 place-items-center rounded-md bg-flag">
                    <Icon name="check" className="size-4" />
                  </span>
                  {x}
                </li>
              ))}
            </ul>
            <h2 className="mt-12 text-xl sm:text-2xl">একটা ছাঁচ, অনেক বাক্য</h2>
            <p className="mt-1 mb-5">নিচের শব্দে চাপ দিন, বাক্যে গিয়ে বসবে আর পড়ে শোনাবে। প্রতিটা একবার নিজে জোরে বলুন।</p>
            <Frames key={c.n} frames={c.frames} />
            <p className="mt-8 rounded-xl bg-soft px-5 py-4 text-lg">
              <b>মনে রাখার কৌশল:</b> {c.hookBn}
            </p>
          </>
        }
        right={
          <section>
            <h2 className="text-xl sm:text-2xl">এই অধ্যায়ে যা আছে</h2>
            <LessonList c={c} />
          </section>
        }
      />

      <section className={`${GUTTER} border-t-[1.5px] border-ink py-9 sm:py-11`}>
        <figure>
          <blockquote className="max-w-4xl text-[1.625rem] leading-snug font-bold sm:text-[2.125rem]" lang="en">
            {c.quote.en.split(" / ").map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </blockquote>
          <p className="mt-3 max-w-3xl text-lg">{c.quote.bn.replaceAll(" / ", " ")}</p>
          <figcaption className="mt-1 flex flex-wrap items-center gap-1 text-muted">
            {c.quote.by}, {c.quote.work}
            <SpeakButton text={c.quote.en.replaceAll(" / ", " ")} />
          </figcaption>
          <p className="mt-2 max-w-3xl text-muted">{c.quote.noteBn}</p>
        </figure>
        <details className="mt-8 text-sm text-muted">
          <summary className="w-fit font-bold hover:text-ink">বইয়ে মিলিয়ে পড়তে চাইলে</summary>
          <p className="mt-2 max-w-2xl">এই অধ্যায়ের বিষয় এসব বইয়ের যেখানে আছে। এখানকার লেখা আমাদের নিজের; বই থেকে নেওয়া শুধু কোন বিষয়ের পরে কোনটা, সেই ধারণা।</p>
          <ul className="mt-3 max-w-3xl space-y-2">
            {c.refs.map((r) => (
              <li key={r.id}>
                <b className="text-ink">{r.title}</b>, {r.by}
                {r.units ? `, ${r.units}` : ""}
                <span className="block">{r.whyBn}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3">
            <Link href="/books" className="link">
              শুরুর তিনটা বইয়ের কোন Unit কোন পাঠে
            </Link>
          </p>
        </details>
      </section>

      <nav className="grid grid-cols-2 border-t-[1.5px] border-ink" aria-label="অন্য অধ্যায়">
        {c.prev ? (
          <Link href={`/chapter/${c.prev.n}`} className={`${GUTTER} group flex items-center gap-3 border-r-[1.5px] border-ink py-5 transition hover:bg-soft`}>
            <Icon name="arrow-left" className="size-6 transition group-hover:-translate-x-1" />
            <span>
              <span className="block text-sm text-muted">Chapter {c.prev.n}</span>
              <span className="leading-snug font-bold">{c.prev.titleBn}</span>
            </span>
          </Link>
        ) : (
          <span className="border-r-[1.5px] border-ink" />
        )}
        {c.next ? (
          <Link href={`/chapter/${c.next.n}`} className={`${GUTTER} group flex items-center justify-end gap-3 py-5 text-right transition hover:bg-soft`}>
            <span>
              <span className="block text-sm text-muted">Chapter {c.next.n}</span>
              <span className="leading-snug font-bold">{c.next.titleBn}</span>
            </span>
            <Icon name="arrow-right" className="size-6 transition group-hover:translate-x-1" />
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </article>
  );
}
