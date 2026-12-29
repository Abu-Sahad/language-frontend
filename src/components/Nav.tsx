"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useLearner } from "./LearnerProvider";
import { SearchButton } from "./SearchDialog";
import { TextSizeButton } from "./TextSize";
import { AskButton } from "./AskTeacher";
import { bnNum as bn } from "@/lib/bn";
import { activeLink, areaById, areaFor, linksOf, SKILLS, TONE, type Area } from "@/lib/siteMap";

/** The site's mark: "45" on a blue tile. */
export function Mark({ size = 34 }: { size?: number }) {
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center rounded-[10px] bg-brand font-extrabold tracking-tight text-white shadow-sm shadow-brand/30"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      45
    </span>
  );
}

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <Mark />
      <span className="min-w-0 overflow-x-clip leading-none whitespace-nowrap">
        <span className="block text-lg font-bold tracking-tight">
          English<span className={inverted ? "text-sun" : "text-brand"}>45</span>
        </span>
        <span className={`bn block text-[11px] ${inverted ? "text-white/60" : "text-muted"}`}>বাংলায় ইংরেজি</span>
      </span>
    </span>
  );
}

/** The whole site as a list: used by the desktop sidebar and the phone menu. */
function SiteMenu({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { user } = useLearner();
  const due = user?.stats.wordsDue ?? 0;
  const current = areaFor(pathname);

  const item = (href: string, icon: string, label: string, active: boolean, tone?: Area["tone"], badge = 0) => (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-3 rounded-xl px-2.5 py-2 font-semibold transition ${
        active ? "bg-brand-soft text-brand-dark" : "text-ink/80 hover:bg-paper hover:text-ink"
      }`}
    >
      <span aria-hidden className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-base ${tone ? TONE[tone].soft : "bg-paper"}`}>
        {icon}
      </span>
      <span className="flex-1">{label}</span>
      {badge > 0 ? (
        <span className="rounded-md bg-accent px-1.5 text-xs font-bold text-white" title={`${bn(badge)}টা শব্দ আজ রিভিশন বাকি`}>
          {bn(badge)}
        </span>
      ) : null}
    </Link>
  );

  const sub = (a: Area) => {
    if (current?.id !== a.id) return null;
    const on = activeLink(a, pathname);
    return (
      <ul className="mt-1 mb-2 ml-[1.6rem] space-y-0.5 border-l-2 border-line pl-3">
        {linksOf(a).map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              onClick={onNavigate}
              aria-current={l.href === on ? "page" : undefined}
              className={`block truncate rounded-lg px-2.5 py-1.5 text-sm transition ${
                l.href === on ? "bg-white font-semibold text-brand shadow-sm ring-1 ring-line" : "text-muted hover:text-ink"
              }`}
            >
              {l.title}
            </Link>
          </li>
        ))}
      </ul>
    );
  };

  const course = areaById("course");
  return (
    <nav aria-label="সাইটের মেনু" className="space-y-5">
      <ul className="space-y-0.5">
        <li>{item("/", "🏠", "আজ", pathname === "/")}</li>
        <li>
          {item(course.href, course.icon, course.label, current?.id === "course")}
          {sub(course)}
        </li>
        <li>{item("/words", "📒", "শব্দভান্ডার", pathname === "/words", "teal", due)}</li>
      </ul>
      <div>
        <p className="px-2.5 pb-1.5 text-xs font-bold tracking-wider text-muted/80">দক্ষতা</p>
        <ul className="space-y-0.5">
          {SKILLS.map((s) => (
            <li key={s.id}>
              {item(s.href, s.icon, s.label, current?.id === s.id && pathname !== "/words", s.tone)}
              {sub(s)}
            </li>
          ))}
        </ul>
      </div>
      <div>
        <p className="px-2.5 pb-1.5 text-xs font-bold tracking-wider text-muted/80">আমার</p>
        <ul className="space-y-0.5">
          <li>{item("/dashboard", "👤", "আমার অগ্রগতি", current?.id === "me")}</li>
          <li>{item("/guide", "❓", "গাইড", pathname === "/guide")}</li>
        </ul>
      </div>
    </nav>
  );
}

/** Name, level and streak, or an invitation to make a profile. */
function MeCard() {
  const { user } = useLearner();
  const s = user?.stats;
  if (!user || !s) {
    return (
      <Link href="/" className="bn block rounded-xl border border-dashed border-brand/40 bg-brand-soft/50 p-3 text-sm text-muted transition hover:bg-brand-soft">
        <b className="text-brand-dark">ফ্রি প্রোফাইল খুলুন</b>
        <br />
        নাম দিলেই অগ্রগতি সেভ হবে →
      </Link>
    );
  }
  return (
    <Link href="/dashboard" className="block rounded-xl border border-line bg-white p-3 transition hover:border-brand/40">
      <span className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand font-bold text-white">{user.name.charAt(0).toUpperCase()}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{user.name}</span>
          <span className="block text-xs text-muted">
            স্তর {bn(s.level)} · {bn(s.xp)} XP
          </span>
        </span>
        <span className={`text-sm font-bold ${s.activeToday ? "text-accent" : "text-muted"}`} title="streak">
          🔥{bn(s.streak)}
        </span>
      </span>
      <span className="mt-2.5 block h-1.5 overflow-hidden rounded-full bg-paper">
        <span className="block h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (s.levelXp / Math.max(1, s.levelSize)) * 100)}%` }} />
      </span>
    </Link>
  );
}

function SessionButton({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link href="/session" onClick={onNavigate} className="btn-primary w-full justify-start">
      <span aria-hidden>▶</span>
      আজকের সেশন
    </Link>
  );
}

/** Desktop sidebar (lg and up). */
export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-white lg:flex print:hidden">
      <Link href="/" className="px-5 pt-5 pb-4" aria-label="English45 হোম">
        <Logo />
      </Link>
      <div className="px-4">
        <SessionButton />
      </div>
      <div className="thin-scrollbar mt-4 flex-1 overflow-y-auto px-3 pb-4">
        <SiteMenu />
      </div>
      <div className="border-t border-line p-3">
        <MeCard />
      </div>
    </aside>
  );
}

const noop = () => () => {};

/** Phone and tablet: the same menu, sliding in from the left. */
function MenuDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);
  if (!mounted || !open) return null;
  // In <body>: the header's backdrop blur would otherwise trap a fixed overlay inside it.
  return createPortal(
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="মেনু">
      <button type="button" aria-label="মেনু বন্ধ করুন" className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className="absolute inset-y-0 left-0 flex w-[min(20rem,86vw)] animate-rise flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between px-4 pt-4 pb-3">
          <Logo />
          <span className="flex shrink-0 items-center gap-1">
            <TextSizeButton />
            <button type="button" onClick={onClose} className="rounded-lg p-2 text-muted hover:bg-paper hover:text-ink" aria-label="বন্ধ করুন">
              ✕
            </button>
          </span>
        </div>
        <div className="px-4">
          <SessionButton onNavigate={onClose} />
        </div>
        <div className="mt-4 flex-1 overflow-y-auto px-3 pb-4">
          <SiteMenu onNavigate={onClose} />
        </div>
        <div className="border-t border-line p-3">
          <MeCard />
        </div>
      </div>
    </div>,
    document.body
  );
}

/** Streak and avatar in the top bar (phones and tablets; the sidebar shows it on desktop). */
function MePill() {
  const { user } = useLearner();
  if (!user) return null;
  return (
    <Link
      href="/dashboard"
      className="flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-line bg-white pr-1 pl-2 transition hover:border-brand/40 max-[430px]:pr-2 lg:hidden"
      title={`${user.name} · ${bn(user.stats.xp)} XP`}
    >
      <span className={`text-sm font-bold ${user.stats.activeToday ? "text-accent" : "text-muted"}`} aria-label={`${bn(user.stats.streak)} দিনের streak`}>
        🔥{bn(user.stats.streak)}
      </span>
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-sm font-bold text-white max-[430px]:hidden" aria-label="আমার অগ্রগতি">
        {user.name.charAt(0).toUpperCase()}
      </span>
    </Link>
  );
}

/** Top bar: menu button and logo below the sidebar breakpoint, where-you-are and tools on every size. */
export function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const area = areaFor(pathname);

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white/90 backdrop-blur-md print:hidden">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 lg:max-w-none lg:px-8">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="-ml-1.5 flex h-9 w-9 items-center justify-center rounded-lg text-ink hover:bg-paper lg:hidden"
          aria-label="মেনু খুলুন"
          aria-expanded={open}
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
        <Link href="/" className="min-w-0 lg:hidden" aria-label="English45 হোম">
          <Logo />
        </Link>

        <p className="hidden min-w-0 items-center gap-2 text-sm text-muted lg:flex">
          {area ? (
            <>
              <span aria-hidden className={`flex h-7 w-7 items-center justify-center rounded-lg ${TONE[area.tone].soft}`}>
                {area.icon}
              </span>
              <Link href={area.href} className="font-semibold text-ink hover:text-brand">
                {area.label}
              </Link>
              <span className="bn truncate">· {area.tagline}</span>
            </>
          ) : pathname === "/" ? (
            <span className="bn">একটার পর একটা অধ্যায়, শূন্য থেকে C1।</span>
          ) : null}
        </p>

        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <SearchButton />
          <AskButton />
          {/* On a narrow phone it is in the menu instead. */}
          <span className="max-[430px]:hidden">
            <TextSizeButton />
          </span>
          <MePill />
        </div>
      </div>
      <MenuDrawer open={open} onClose={close} />
    </header>
  );
}
