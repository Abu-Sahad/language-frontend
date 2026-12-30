"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { bnNum as bn } from "@/lib/bn";
import { areaFor, MENU } from "@/lib/siteMap";
import { AskButton } from "./AskTeacher";
import { ChapterList } from "./ChapterRail";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";
import { Logo } from "./Logo";
import { SearchButton } from "./SearchDialog";
import { TextSizeButton } from "./TextSize";

/** Streak and the first letter of the name: to the learner's own page. */
function Me() {
  const { user, loading } = useLearner();
  if (loading) return <span className="h-9 w-16" aria-hidden />;
  if (!user) {
    return (
      <Link href="/#start" className="btn-primary h-9 px-3.5 py-0 text-sm">
        শুরু করুন
      </Link>
    );
  }
  const { streak, activeToday, xp } = user.stats;
  return (
    <Link href="/dashboard" className="flex h-9 shrink-0 items-center gap-1.5 rounded-xl pl-1.5 transition hover:bg-paper" title={`${user.name} · ${bn(xp)} XP`}>
      <span className={`flex items-center gap-0.5 font-bold ${activeToday ? "text-accent" : "text-muted"}`} aria-label={`${bn(streak)} দিনের streak`}>
        <Icon name="flame" />
        {bn(streak)}
      </span>
      <span className="grid size-9 place-items-center rounded-xl bg-ink font-bold text-white" aria-label="আমার খাতা">
        {user.name.trim().charAt(0).toUpperCase()}
      </span>
    </Link>
  );
}

/** Phones and tablets: all the chapters, sliding in from the left. */
function ChapterDrawer({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);
  return createPortal(
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="সব অধ্যায়">
      <button type="button" aria-label="বন্ধ করুন" className="absolute inset-0 animate-fade bg-ink/45" onClick={onClose} />
      <div className="drawer absolute inset-y-0 left-0 flex w-[min(21rem,88vw)] flex-col border-r-[1.5px] border-line bg-paper">
        <div className="flex items-center justify-between border-b-[1.5px] border-line bg-white px-4 py-3">
          <Logo />
          <span className="flex items-center gap-1">
            <TextSizeButton />
            <button type="button" onClick={onClose} className="grid size-9 place-items-center rounded-lg hover:bg-paper" aria-label="বন্ধ করুন">
              <Icon name="close" />
            </button>
          </span>
        </div>
        <div className="thin-scrollbar flex-1 overflow-y-auto pl-3">
          <ChapterList onPick={onClose} />
        </div>
      </div>
    </div>,
    document.body
  );
}

/** The bar on top of every page: the site's places, search, a question to the teacher, the learner. */
export function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { user } = useLearner();
  const area = areaFor(pathname)?.id;
  const due = user?.stats.wordsDue ?? 0;

  return (
    <header className="sticky top-0 z-30 border-b-[1.5px] border-line bg-white print:hidden">
      <div className="flex h-16 items-center gap-2 px-3 sm:px-5">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="-ml-1 grid size-10 place-items-center rounded-lg hover:bg-paper lg:hidden"
          aria-label="সব অধ্যায় দেখুন"
          aria-expanded={open}
        >
          <Icon name="menu" className="size-6" />
        </button>
        <Link href="/" aria-label="English45, প্রথম পাতা" className="shrink-0 lg:w-[16.25rem]">
          <Logo />
        </Link>

        <nav aria-label="প্রধান মেনু" className="hidden min-w-0 flex-1 lg:block">
          <ul className="flex gap-0.5">
            {MENU.map((m) => {
              const on = m.on(pathname, area);
              return (
                <li key={m.href}>
                  <Link
                    href={m.href}
                    aria-current={on ? "page" : undefined}
                    className={`flex items-center gap-1.5 rounded-lg px-2.5 pt-1 pb-1.5 font-bold whitespace-nowrap transition xl:px-3.5 ${on ? "bg-ink text-white" : "hover:bg-paper"}`}
                  >
                    {m.label}
                    {m.href === "/words" && due ? (
                      <span className="rounded bg-sun px-1.5 text-xs leading-5 text-ink" title={`${bn(due)}টা শব্দ আজ রিভিশন বাকি`}>
                        {bn(due)}
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
          <SearchButton />
          <AskButton />
          <span className="hidden sm:block">
            <TextSizeButton />
          </span>
          <Me />
        </div>
      </div>
      {open ? <ChapterDrawer onClose={() => setOpen(false)} /> : null}
    </header>
  );
}
