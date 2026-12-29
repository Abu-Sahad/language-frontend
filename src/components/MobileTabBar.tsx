"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { bnNum } from "@/lib/bn";
import { areaFor } from "@/lib/siteMap";
import { useLearner } from "./LearnerProvider";

/** Bottom tab bar for phones: আজ, কোর্স, শব্দ, দক্ষতা, আমি. */
export function MobileTabBar() {
  const pathname = usePathname();
  const { user } = useLearner();
  const due = user?.stats.wordsDue ?? 0;
  const area = areaFor(pathname)?.id;
  const isWords = pathname === "/words" || pathname === "/review";
  const isSkill = !!area && area !== "course" && area !== "me" && !isWords;

  const tabs = [
    { href: "/", icon: "🏠", label: "আজ", active: pathname === "/" || pathname === "/guide", badge: 0 },
    { href: "/levels", icon: "📖", label: "কোর্স", active: area === "course", badge: 0 },
    { href: "/words", icon: "📒", label: "শব্দ", active: isWords, badge: due },
    { href: "/skill", icon: "🧩", label: "দক্ষতা", active: pathname === "/skill" || isSkill, badge: 0 },
    { href: "/dashboard", icon: "👤", label: "আমি", active: area === "me", badge: 0 },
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
              className={`relative flex flex-col items-center gap-0.5 pt-2 pb-1.5 text-[11px] font-semibold ${t.active ? "text-brand" : "text-muted"}`}
            >
              <span aria-hidden className={`absolute top-0 h-0.5 w-10 rounded-full ${t.active ? "bg-brand" : "bg-transparent"}`} />
              <span className="text-xl leading-none" aria-hidden>
                {t.icon}
              </span>
              {t.label}
              {t.badge ? (
                <span className="absolute top-1 left-1/2 ml-2 rounded-md bg-accent px-1.5 text-[10px] font-bold text-white">{bnNum(t.badge)}</span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
