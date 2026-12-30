"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { bnNum } from "@/lib/bn";
import { areaFor, MENU } from "@/lib/siteMap";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";

/** Phones and tablets: the site's places at the bottom, under the thumb. */
export function MobileTabBar() {
  const pathname = usePathname();
  const { user } = useLearner();
  const due = user?.stats.wordsDue ?? 0;
  const area = areaFor(pathname)?.id;

  return (
    <nav aria-label="মেনু" className="fixed inset-x-0 bottom-0 z-30 border-t-[1.5px] border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden">
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {MENU.filter((m) => m.phone).map((m) => {
          const on = m.on(pathname, area) || (m.href === "/skill" && area === "speaking");
          return (
            <li key={m.href}>
              <Link href={m.href} aria-current={on ? "page" : undefined} className={`relative flex flex-col items-center gap-0.5 pt-1.5 pb-1 text-xs font-bold ${on ? "text-ink" : "text-muted"}`}>
                <span className={`grid h-7 w-12 place-items-center rounded-lg transition-colors ${on ? "animate-win bg-sun" : ""}`}>
                  <Icon name={m.icon} className="size-[1.375rem]" />
                </span>
                {m.short}
                {m.href === "/words" && due ? (
                  <span className="absolute top-0.5 left-1/2 ml-2.5 rounded bg-accent px-1 text-[0.6875rem] leading-4 text-white">{bnNum(due)}</span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
