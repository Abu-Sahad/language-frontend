"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLearner } from "./LearnerProvider";
import { SearchButton } from "./SearchDialog";
import { TextSizeButton } from "./TextSize";
import { AskButton } from "./AskTeacher";
import { sectionFor, SECTIONS } from "@/lib/siteMap";

// Five places, the same on every page: home, the three sections and the guide.
const links = [
  { href: "/", label: "হোম", icon: "🏠", section: null },
  ...SECTIONS.filter((x) => x.id !== "me").map((x) => ({ href: x.href, label: x.label, icon: x.icon, section: x.id })),
  { href: "/guide", label: "গাইড", icon: "❓", section: null },
];

/** The site's mark: "E45" on the night colour. */
export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="flex items-center gap-2 text-lg font-bold">
      <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${inverted ? "bg-white/10 ring-1 ring-white/20" : "bg-night"} text-[13px] font-extrabold tracking-tight text-sun shadow-sm`} aria-hidden>
        E45
      </span>
      <span className={`leading-none ${inverted ? "" : "hidden min-[420px]:inline"}`}>
        English<span className={inverted ? "text-sun" : "text-brand"}>45</span>
        <span className={`bn hidden text-[11px] font-medium sm:block ${inverted ? "text-white/60" : "text-muted"}`}>বাংলায় ইংরেজি</span>
      </span>
    </span>
  );
}

export function Nav() {
  const pathname = usePathname();
  const { user } = useLearner();
  const due = user?.stats.wordsDue ?? 0;
  const current = sectionFor(pathname)?.id ?? null;

  return (
    <header className="sticky top-0 z-20 border-b border-line/80 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
        <Link href="/" className="shrink-0" aria-label="English45 হোম">
          <Logo />
        </Link>
        <nav className="no-scrollbar mx-auto hidden overflow-x-auto md:block" aria-label="Main">
          <ul className="flex items-center gap-0.5 rounded-full border border-line bg-white p-1 shadow-sm">
            {links.map((l) => {
              const active = l.section ? l.section === current : pathname === l.href;
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={active ? "page" : undefined}
                    className={`relative flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-semibold transition lg:px-4 ${
                      active ? "bg-night text-white shadow-sm" : "text-muted hover:bg-paper hover:text-ink"
                    }`}
                  >
                    <span aria-hidden>{l.icon}</span>
                    {l.label}
                    {l.section === "practice" && due > 0 ? (
                      <span className="rounded-full bg-accent px-1.5 text-xs font-bold text-white" title={`${due}টা শব্দ আজ রিভিশন বাকি`}>
                        {due}
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-1.5 md:ml-0">
          <SearchButton />
          <AskButton />
          <TextSizeButton />
          {user ? (
            <Link
              href="/dashboard"
              className="flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-white py-0.5 pr-0.5 pl-2 transition hover:border-brand/40"
              title={`${user.name} · XP স্তর ${user.stats.level} · ${user.stats.xp} XP`}
            >
              <span
                className={`text-sm font-bold ${user.stats.activeToday ? "text-accent" : "text-muted"}`}
                aria-label={`${user.stats.streak} দিনের streak`}
              >
                🔥 {user.stats.streak}
              </span>
              <span className="hidden text-sm font-semibold text-violet lg:inline">· {user.stats.xp} XP</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-sm font-bold text-white" aria-label="ড্যাশবোর্ড">
                {user.name.charAt(0).toUpperCase()}
              </span>
            </Link>
          ) : null}
        </div>
      </div>
    </header>
  );
}
