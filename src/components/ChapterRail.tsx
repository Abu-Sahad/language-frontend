"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { bnNum as bn } from "@/lib/bn";
import { chapterPassed, chapterProgress, isStepDone, levelPassed } from "@/lib/levelProgress";
import type { CourseChapter, CourseLevel } from "@/lib/types";
import { useLevels } from "./CourseProvider";
import { Flower } from "./Flower";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";

/** The chapter of the page that is open, or null. */
export function useOpenChapter(): { n: number; part: string | null } | null {
  const [, n, part] = usePathname().match(/^\/chapter\/(\d+)(?:\/(\w+))?/) ?? [];
  return n ? { n: Number(n), part: part ?? null } : null;
}

/** Beside the page on a wide screen: every chapter as a tab of the book, level by level. */
export function ChapterRail() {
  const box = useRef<HTMLElement>(null);
  const open = useOpenChapter();
  // Keep the open chapter's tab in sight, without moving the page.
  useEffect(() => {
    const rail = box.current;
    const tab = rail?.querySelector<HTMLElement>("[data-open]");
    if (!rail || !tab) return;
    const top = tab.offsetTop;
    if (top < rail.scrollTop + 40 || top + 200 > rail.scrollTop + rail.clientHeight) rail.scrollTo({ top: Math.max(0, top - 90) });
  }, [open?.n]);
  return (
    <aside
      ref={box}
      className="thin-scrollbar sticky top-[4.1rem] hidden h-[calc(100dvh-4.1rem)] overflow-y-auto border-r-[1.5px] border-line bg-paper pl-4 lg:block print:hidden"
      aria-label="অধ্যায়"
    >
      <ChapterList />
    </aside>
  );
}

export function ChapterList({ onPick }: { onPick?: () => void }) {
  const levels = useLevels();
  const { user } = useLearner();
  const open = useOpenChapter();
  const chapterNow = open?.n ?? user?.path.chapter ?? null;
  const levelNow = levels.find((l) => l.chapters.some((c) => c.n === chapterNow))?.id ?? user?.path.level ?? 0;
  const [toggled, setToggled] = useState<Record<number, boolean>>({});

  if (!levels.length) return <p className="py-6 pr-4 text-sm text-muted">অধ্যায়গুলো আসেনি। পাতাটা আবার খুলুন।</p>;
  return (
    <div className="pt-3 pb-10">
      {levels.map((l) => {
        const isOpen = toggled[l.id] ?? l.id === levelNow;
        return (
          <section key={l.id} data-l={l.id}>
            <LevelHead level={l} open={isOpen} onToggle={() => setToggled({ ...toggled, [l.id]: !isOpen })} />
            {isOpen ? (
              <ol className="stagger pb-3">
                {l.chapters.map((c) => (
                  <ChapterTab key={c.n} chapter={c} open={open?.n === c.n ? open : null} here={user?.path.chapter === c.n} onPick={onPick} />
                ))}
              </ol>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}

function LevelHead({ level, open, onToggle }: { level: CourseLevel; open: boolean; onToggle: () => void }) {
  const { user } = useLearner();
  const passed = level.chapters.filter((c) => chapterPassed(user, c.n)).length;
  return (
    <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-2.5 rounded-l-lg py-1.5 pr-3 text-left transition hover:bg-white">
      <span className="flag">{level.code}</span>
      <span className="min-w-0 flex-1 truncate text-sm font-bold text-muted">{level.titleBn.replace(/\s*\(.*\)/, "")}</span>
      {levelPassed(user, level) ? (
        <Icon name="check" className="size-4 text-good" />
      ) : passed ? (
        <span className="text-xs text-muted">
          {bn(passed)}/{bn(level.chapters.length)}
        </span>
      ) : null}
      <Icon name="down" className={`size-4 text-muted transition ${open ? "rotate-180" : ""}`} />
    </button>
  );
}

function ChapterTab({ chapter: c, open, here, onPick }: { chapter: CourseChapter; open: { part: string | null } | null; here: boolean; onPick?: () => void }) {
  const { user } = useLearner();
  const passed = chapterPassed(user, c.n);
  const { done } = chapterProgress(user, c);
  return (
    <li>
      <Link
        href={`/chapter/${c.n}`}
        onClick={onPick}
        data-open={open ? "" : undefined}
        aria-current={open && !open.part ? "page" : undefined}
        className={`group relative -mr-[1.5px] flex items-center gap-3 rounded-l-xl border-[1.5px] border-r-0 py-1.5 pr-3 pl-1.5 transition-[background-color,padding] ${
          open ? "border-line bg-white" : "border-transparent hover:bg-white/80 hover:pl-3"
        }`}
      >
        {passed && !open ? (
          <Flower className={`-m-0.5 size-10 ${c.n > 9 ? "text-xs" : "text-sm"}`}>{bn(c.n)}</Flower>
        ) : (
          <span className={`grid size-9 shrink-0 place-items-center rounded-xl border-[1.5px] font-bold ${open ? "border-ink bg-ink text-white" : done || here ? "border-flag bg-white" : "border-line bg-white"}`}>{bn(c.n)}</span>
        )}
        <span className="min-w-0 flex-1 leading-tight">
          <span className="flex items-center gap-1.5 text-xs text-muted">
            Chapter {c.n}
            {here ? <span className="rounded bg-flag px-1 leading-[1.35] font-bold text-ink">এখন</span> : null}
          </span>
          <span className={`block text-sm font-bold ${open ? "" : "text-ink/85"}`}>{c.titleBn}</span>
        </span>
      </Link>
      {open?.part ? <Parts chapter={c} part={open.part} onPick={onPick} /> : null}
    </li>
  );
}

/** The pages of a chapter in order: its lessons, then the talking page and the test. */
export function useParts(c: CourseChapter) {
  const { user } = useLearner();
  return [
    ...c.steps.map((s, i) => ({ id: String(i + 1), href: s.href, label: s.kind === "grammar" ? s.label : s.labelBn, done: isStepDone(user, s) })),
    { id: "speak", href: `/chapter/${c.n}/speak`, label: "বলুন ও লিখুন", done: !!user?.done.speak?.includes(String(c.n)) },
    { id: "test", href: `/chapter/${c.n}/test`, label: "অধ্যায়ের টেস্ট", done: chapterPassed(user, c.n) },
  ];
}

/** Under the open chapter's tab: its pages. Not on its first page, which shows them itself. */
function Parts({ chapter: c, part, onPick }: { chapter: CourseChapter; part: string | null; onPick?: () => void }) {
  const rows = useParts(c);
  return (
    <ol className="relative my-1.5 ml-[1.45rem] border-l-2 border-line pl-5">
      {rows.map((r) => {
        const on = r.id === part;
        return (
          <li key={r.id}>
            <Link
              href={r.href}
              onClick={onPick}
              aria-current={on ? "page" : undefined}
              className={`relative block py-1 pr-3 text-sm leading-snug transition ${on ? "font-bold text-ink" : "text-muted hover:text-ink"}`}
            >
              <span
                aria-hidden
                className={`absolute top-[0.55rem] -left-[1.72rem] size-3 rounded-full border-2 ${r.done ? "border-flag bg-flag" : on ? "border-ink bg-white" : "border-line bg-white"} ${on ? "ring-2 ring-ink" : ""}`}
              />
              {r.label}
              {r.done ? <span className="sr-only"> (শেষ)</span> : null}
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

/** Phones and tablets: the chapters as a row of tabs under the top bar; the open one is joined to the page. */
export function ChapterTabs() {
  const levels = useLevels();
  const pathname = usePathname();
  const { user } = useLearner();
  const open = useOpenChapter();
  const row = useRef<HTMLUListElement>(null);
  const shown = pathname === "/" || pathname === "/levels" || !!open;
  const focus = open?.n ?? user?.path.chapter ?? null;

  useEffect(() => {
    const list = row.current;
    const tab = list?.querySelector<HTMLElement>(`[data-n="${focus}"]`);
    if (list && tab) list.scrollTo({ left: tab.offsetLeft - list.clientWidth / 2 + tab.clientWidth / 2 });
  }, [focus, shown]);

  if (!shown || !levels.length) return null;
  return (
    <nav aria-label="অধ্যায়" className="border-b-[1.5px] border-line bg-paper pt-2 lg:hidden print:hidden">
      <ul ref={row} className="no-scrollbar relative -mb-[1.5px] flex gap-1 overflow-x-auto px-3">
        {levels.flatMap((l) =>
          l.chapters.map((c) => {
            const on = open?.n === c.n;
            return (
              <li key={c.n} data-l={l.id} data-n={c.n} className="shrink-0">
                <Link
                  href={`/chapter/${c.n}`}
                  aria-current={on ? "page" : undefined}
                  title={c.titleBn}
                  className={`flex items-center gap-1 overflow-hidden rounded-t-lg border-[1.5px] px-3 pt-1.5 pb-1.5 text-sm font-bold whitespace-nowrap shadow-[inset_0_4px_0_var(--flag)] ${
                    on ? "border-line border-b-white bg-white" : "border-transparent border-b-line bg-white/60 text-muted"
                  }`}
                >
                  Chapter {c.n}
                  {chapterPassed(user, c.n) ? <Icon name="check" className="size-4 text-good" /> : null}
                </Link>
              </li>
            );
          })
        )}
      </ul>
    </nav>
  );
}
