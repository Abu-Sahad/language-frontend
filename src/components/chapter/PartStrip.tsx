"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { bnNum as bn } from "@/lib/bn";
import type { CourseChapter } from "@/lib/types";
import { useOpenChapter, useParts } from "../ChapterRail";
import { useLevels } from "../CourseProvider";
import { Icon } from "../Icon";

/** Phones and tablets: the pages of the open chapter as a row of numbers, joined under its tab. */
export function PartStrip({ n }: { n: number }) {
  const chapter = useLevels()
    .flatMap((l) => l.chapters)
    .find((c) => c.n === n);
  return chapter ? <Strip chapter={chapter} /> : null;
}

function Strip({ chapter }: { chapter: CourseChapter }) {
  const part = useOpenChapter()?.part ?? null;
  const parts = useParts(chapter);
  const row = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const list = row.current;
    const on = list?.querySelector<HTMLElement>("[aria-current]");
    if (list && on) list.scrollTo({ left: on.offsetLeft - list.clientWidth / 2 + on.clientWidth / 2 });
  }, [part]);

  const box = "grid h-9 min-w-9 place-items-center rounded-lg border-[1.5px] px-1.5 text-sm font-bold";
  return (
    <nav aria-label={`অধ্যায় ${bn(chapter.n)}-এর পাতা`} className="border-b-[1.5px] border-line bg-white lg:hidden print:hidden">
      <ul ref={row} className="no-scrollbar relative flex gap-1.5 overflow-x-auto px-3 py-2">
        <li className="shrink-0">
          <Link href={`/chapter/${chapter.n}`} aria-current={part === null ? "page" : undefined} aria-label="অধ্যায়ের শুরু" className={`${box} ${part === null ? "border-ink bg-ink text-white" : "border-line"}`}>
            <Icon name="chapters" className="size-[1.125rem]" />
          </Link>
        </li>
        {parts.map((p, i) => {
          const on = p.id === part;
          const word = p.id === "speak" ? "বলুন" : p.id === "test" ? "টেস্ট" : bn(i + 1);
          return (
            <li key={p.id} className="shrink-0">
              <Link
                href={p.href}
                aria-current={on ? "page" : undefined}
                aria-label={p.label + (p.done ? ", শেষ" : "")}
                className={`${box} ${on ? "border-ink bg-ink text-white" : p.done ? "border-flag bg-flag" : "border-line"} ${word.length > 2 ? "px-3" : ""}`}
              >
                {word}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
