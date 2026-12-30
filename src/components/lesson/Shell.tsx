import Link from "next/link";
import type { ReactNode } from "react";
import { bnNum as bn } from "@/lib/bn";
import { STEP_KIND } from "@/lib/levelProgress";
import type { ChapterDetail, LevelStep } from "@/lib/types";
import { Icon } from "../Icon";

// Every page of a chapter is an open exercise book: the title on the four
// ruled lines, the left page teaches, the right page is for practice.

/** The space beside the text, the same on every page of a chapter. */
export const GUTTER = "px-4 sm:px-8 lg:px-12";

/** English on the four lines of an exercise book, from edge to edge; it writes itself once. */
export function Ruled({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span className={`ruled ${GUTTER} ${className}`}>
      <span className="writes inline-block">{children}</span>
    </span>
  );
}

/** The head of a lesson page: where it is in the book, its English name on the lines, the Bangla under it. */
export function LessonHead({ c, title, titleBn, aside, kicker }: { c: { n: number; titleBn: string }; title: string; titleBn: ReactNode; aside?: ReactNode; kicker: ReactNode }) {
  return (
    <header className="border-b-[1.5px] border-line">
      <p className={`${GUTTER} flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-5 font-bold sm:pt-7`}>
        <Link href={`/chapter/${c.n}`} className="flag hover:brightness-95">
          Chapter {c.n}
        </Link>
        <span className="text-deep">{kicker}</span>
      </p>
      <h1 className="mt-2 text-[2rem] font-bold tracking-tight sm:text-[2.875rem]">
        <Ruled>{title}</Ruled>
      </h1>
      <div className={`${GUTTER} flex flex-wrap items-center justify-between gap-x-6 gap-y-2 pt-2 pb-4 sm:pt-3`}>
        <p className="text-lg font-bold sm:text-xl">{titleBn}</p>
        {aside}
      </div>
    </header>
  );
}

/** Kicker of a lesson: "পাঠ ৩ · নিয়ম · ১৫ মিনিট". */
export function LessonKicker({ n, step }: { n: number; step: LevelStep }) {
  return (
    <>
      পাঠ {bn(n)} · {step.review ? "রিভিশন" : STEP_KIND[step.kind].bn} · {bn(step.minutes)} মিনিট
    </>
  );
}

/**
 * Two pages side by side on a wide screen, one under the other on a narrow
 * one. The right one stays in sight while the left is read; `long`: it is a
 * long list, shown whole instead.
 */
export function Spread({ left, right, long = false }: { left: ReactNode; right: ReactNode; long?: boolean }) {
  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_25.5rem] 2xl:grid-cols-[minmax(0,1fr)_28rem]">
      <div className={`${GUTTER} py-7 sm:py-9`}>
        <div className="mx-auto max-w-3xl">{left}</div>
      </div>
      <aside id="practice" className="scroll-mt-28 border-t-[1.5px] border-line bg-soft xl:border-t-0 xl:border-l-[1.5px]">
        <div className={`px-4 py-7 sm:px-8 xl:px-7 ${long ? "" : "thin-scrollbar xl:sticky xl:top-[4.1rem] xl:max-h-[calc(100dvh-4.1rem)] xl:overflow-y-auto"}`}>
          <div className="mx-auto max-w-2xl">{right}</div>
        </div>
      </aside>
    </div>
  );
}

/** One page over the whole width, for lessons that are practice from the start. */
export function OnePage({ children }: { children: ReactNode }) {
  return (
    <div className={`${GUTTER} py-7 sm:py-9`}>
      <div className="mx-auto max-w-3xl space-y-9">{children}</div>
    </div>
  );
}

/** Under a spread: what comes after both pages, over the whole width. */
export function Below({ children }: { children: ReactNode }) {
  return (
    <div className={`${GUTTER} border-t-[1.5px] border-line py-7 sm:py-9`}>
      <div className="max-w-3xl xl:mx-[max(0px,calc((100%-25.5rem-48rem)/2))]">{children}</div>
    </div>
  );
}

export const LETTERS = "কখগঘঙচছজঝ";

/** A lettered part of a lesson (ক, খ, গ …). */
export function Section({ i, title, children, id }: { i: number; title: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="scroll-mt-28 [&+section]:mt-10">
      <h2 className="flex items-start gap-3 text-xl sm:text-2xl">
        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-flag text-lg leading-none sm:size-10">
          {LETTERS[i]}
        </span>
        <span className="pt-0.5 sm:pt-1">{title}</span>
      </h2>
      <div className="mt-3 space-y-3.5 sm:pl-[3.25rem]">{children}</div>
    </section>
  );
}

/** At the foot of every page: the page before and the page after. */
export function LessonFoot({ c, i }: { c: ChapterDetail; i: number }) {
  // The lessons, then the talking page and the test.
  const pages = [
    { href: `/chapter/${c.n}`, label: `অধ্যায় ${bn(c.n)}: ${c.titleBn}` },
    ...c.steps.map((s) => ({ href: s.href, label: s.kind === "grammar" ? s.label : s.labelBn })),
    { href: `/chapter/${c.n}/speak`, label: "বলুন ও লিখুন" },
    { href: `/chapter/${c.n}/test`, label: "অধ্যায়ের টেস্ট" },
  ];
  const prev = pages[i - 1];
  const next = pages[i + 1] ?? (c.lastInLevel ? { href: `/levels/${c.level}`, label: `${c.levelCode} লেভেল-আপ টেস্ট` } : c.next ? { href: `/chapter/${c.next.n}`, label: `অধ্যায় ${bn(c.next.n)}: ${c.next.titleBn}` } : { href: "/levels", label: "সূচিপত্র" });
  return (
    <nav aria-label="আগের আর পরের পাতা" className="grid grid-cols-2 border-t-[1.5px] border-line">
      <Link href={prev.href} className={`${GUTTER} group flex items-center gap-3 border-r-[1.5px] border-line py-4 transition hover:bg-soft sm:py-5`}>
        <Icon name="arrow-left" className="size-6 transition group-hover:-translate-x-1" />
        <span className="min-w-0">
          <span className="block text-sm text-muted">আগেরটা</span>
          <span className="line-clamp-2 leading-snug font-bold">{prev.label}</span>
        </span>
      </Link>
      <Link href={next.href} className={`${GUTTER} group flex items-center justify-end gap-3 py-4 text-right transition hover:bg-soft sm:py-5`}>
        <span className="min-w-0">
          <span className="block text-sm text-muted">পরেরটা</span>
          <span className="line-clamp-2 leading-snug font-bold">{next.label}</span>
        </span>
        <Icon name="arrow-right" className="size-6 transition group-hover:translate-x-1" />
      </Link>
    </nav>
  );
}
