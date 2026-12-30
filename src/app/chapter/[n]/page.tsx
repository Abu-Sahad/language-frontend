import type { Metadata } from "next";
import Link from "next/link";
import { Frames } from "@/components/chapter/Frames";
import { LessonRoad, StartButton, WarmUpStrip } from "@/components/chapter/Opener";
import { Icon } from "@/components/Icon";
import { Hero } from "@/components/journey/Hero";
import { GUTTER, Ruled, Spread } from "@/components/lesson/Shell";
import { SpeakButton } from "@/components/SpeakButton";
import { loadChapter } from "@/lib/chapter";
import type { ChapterDetail } from "@/lib/types";

export async function generateMetadata({ params }: PageProps<"/chapter/[n]">): Promise<Metadata> {
  const c = await loadChapter((await params).n);
  return { title: `Chapter ${c.n}: ${c.titleBn}`, description: c.goalBn };
}

/** A few lines by a great writer, with what they mean and why they are here. */
function Quote({ q }: { q: ChapterDetail["quote"] }) {
  return (
    <figure>
      <blockquote className="max-w-4xl text-[1.5rem] leading-snug font-bold sm:text-[1.75rem]" lang="en">
        {q.en.split(" / ").map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </blockquote>
      <p className="mt-3 max-w-3xl text-lg">{q.bn.replaceAll(" / ", " ")}</p>
      <figcaption className="mt-1 flex flex-wrap items-center gap-1 text-muted">
        {q.by}, {q.work}
        <SpeakButton text={q.en.replaceAll(" / ", " ")} />
      </figcaption>
      <p className="mt-2 max-w-3xl text-muted">{q.noteBn}</p>
    </figure>
  );
}

/** The first page of a chapter: what it is about, where to start, and all its lessons. */
export default async function ChapterPage({ params }: PageProps<"/chapter/[n]">) {
  const c = await loadChapter((await params).n);
  return (
    <article>
      <Hero n={c.n} level={c.level}>
        <p className="font-bold">
          Chapter {c.n} · {c.levelCode} · {c.levelTitleBn}
        </p>
        <h1 className="mt-2 max-w-3xl text-[2.375rem] leading-[1.15] sm:text-[3.75rem]">{c.titleBn}</h1>
      </Hero>
      <p className="border-b-[1.5px] border-line pt-1.5 pb-2.5 text-[1.75rem] font-bold sm:text-[2.375rem]" lang="en">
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
            <ul className="stagger mt-3 space-y-2.5 text-lg">
              {c.canDo.map((x) => (
                <li key={x} className="flex items-start gap-3">
                  <span className="mt-1 grid size-6 shrink-0 place-items-center rounded-md bg-flag">
                    <Icon name="check" className="size-4" />
                  </span>
                  {x}
                </li>
              ))}
            </ul>
            <p className="mt-8 rounded-xl border-l-[6px] border-flag bg-soft px-5 py-4 text-lg">
              <b>মনে রাখার কৌশল:</b> {c.hookBn}
            </p>
            {/* Beside the road on a wide page; after it on a narrow one, where the road should come first. */}
            <div className="mt-10 border-t-[1.5px] border-line pt-8 max-xl:hidden">
              <Quote q={c.quote} />
            </div>
          </>
        }
        right={
          <section>
            <h2 className="text-xl sm:text-2xl">এই অধ্যায়ের পথ</h2>
            <LessonRoad c={c} />
          </section>
        }
      />

      <section className={`${GUTTER} border-t-[1.5px] border-line py-9 sm:py-11`} aria-labelledby="frames">
        <h2 id="frames" className="text-xl sm:text-2xl">
          একটা ছাঁচ, অনেক বাক্য
        </h2>
        <p className="mt-1 mb-6">নিচের শব্দে চাপ দিন, বাক্যে গিয়ে বসবে আর পড়ে শোনাবে। প্রতিটা একবার নিজে জোরে বলুন।</p>
        <Frames key={c.n} frames={c.frames} className="grid gap-x-10 gap-y-8 xl:grid-cols-2" />
      </section>

      <section className={`${GUTTER} border-t-[1.5px] border-line py-9 sm:py-11`}>
        <div className="mb-8 xl:hidden">
          <Quote q={c.quote} />
        </div>
        <details className="text-sm text-muted">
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

      <nav className="grid grid-cols-2 border-t-[1.5px] border-line" aria-label="অন্য অধ্যায়">
        {c.prev ? (
          <Link href={`/chapter/${c.prev.n}`} className={`${GUTTER} group flex items-center gap-3 border-r-[1.5px] border-line py-5 transition hover:bg-soft`}>
            <Icon name="arrow-left" className="size-6 transition group-hover:-translate-x-1" />
            <span>
              <span className="block text-sm text-muted">Chapter {c.prev.n}</span>
              <span className="leading-snug font-bold">{c.prev.titleBn}</span>
            </span>
          </Link>
        ) : (
          <span className="border-r-[1.5px] border-line" />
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
