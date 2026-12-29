"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { activeLink, areaFor, linksOf } from "@/lib/siteMap";
import { Icon } from "./Icon";

/** On the pages of a skill: the other pages of that skill, as a row of links under the top bar. */
export function SectionBar() {
  const pathname = usePathname();
  const area = areaFor(pathname);
  const on = area ? activeLink(area, pathname) : null;
  const row = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const list = row.current;
    const link = list?.querySelector<HTMLElement>("[aria-current]");
    if (list && link) list.scrollTo({ left: link.offsetLeft - 60 });
  }, [on]);

  if (!area || area.id === "course" || area.id === "me" || pathname === area.href) return null;
  const links = linksOf(area);
  if (links.length < 2) return null;

  return (
    <nav data-l={area.l} aria-label={`${area.label}: সব পাতা`} className="border-b-[1.5px] border-line bg-white print:hidden">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 sm:px-6 lg:px-10">
        <Link href={area.href} className="flag my-2 gap-1.5 py-0.5 transition hover:brightness-95">
          <Icon name={area.icon} className="size-4" />
          {area.label}
        </Link>
        <ul ref={row} className="no-scrollbar relative flex min-w-0 flex-1 gap-1 overflow-x-auto">
          {links.map((l) => (
            <li key={l.href} className="shrink-0">
              <Link
                href={l.href}
                aria-current={l.href === on ? "page" : undefined}
                className={`block border-b-[3px] px-2.5 pt-2.5 pb-2 text-sm font-bold whitespace-nowrap transition ${
                  l.href === on ? "border-flag text-ink" : "border-transparent text-muted hover:text-ink"
                }`}
              >
                {l.title}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
