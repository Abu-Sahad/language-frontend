"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { sectionFor, SECTIONS } from "@/lib/siteMap";
import { useLearner } from "./LearnerProvider";

/**
 * Bottom tab bar for phones: the same places as the top menu — home, the
 * three sections and "me" (the guide is linked from home and every hub).
 */
export function MobileTabBar() {
  const pathname = usePathname();
  const { user } = useLearner();
  const due = user?.stats.wordsDue ?? 0;
  const current = sectionFor(pathname)?.id;

  const tabs = [
    { href: "/", icon: "🏠", label: "হোম", active: pathname === "/" || pathname === "/guide", badge: 0 },
    ...SECTIONS.map((s) => ({
      href: s.href,
      icon: s.icon,
      label: s.label,
      active: current === s.id,
      badge: s.id === "practice" ? due : 0,
    })),
  ];

  return (
    <nav
      aria-label="মোবাইল মেনু"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden print:hidden"
    >
      <ul className="grid grid-cols-5">
        {tabs.map((t) => (
          <li key={t.label}>
            <Link
              href={t.href}
              aria-current={t.active ? "page" : undefined}
              className={`relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${t.active ? "text-brand" : "text-muted"}`}
            >
              <span className="text-xl leading-none" aria-hidden>
                {t.icon}
              </span>
              {t.label}
              {t.badge ? (
                <span className="absolute top-1 left-1/2 ml-2 rounded-full bg-accent px-1.5 text-[10px] font-bold text-white">{t.badge}</span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
