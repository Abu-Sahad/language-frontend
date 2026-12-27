"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { activeLink, areaFor, linksOf, TONE } from "@/lib/siteMap";

/**
 * Phones and tablets: under the header, the other pages of the part of the
 * site you are in, as tabs (on desktop the sidebar lists them).
 */
export function SectionBar() {
  const pathname = usePathname();
  const area = areaFor(pathname);
  if (!area) return null;
  const links = linksOf(area);
  if (links.length < 2) return null;
  const on = activeLink(area, pathname);
  const tone = TONE[area.tone];

  return (
    <div className="border-b border-line bg-white lg:hidden print:hidden">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4">
        <Link href={area.href} className={`flex shrink-0 items-center gap-1.5 py-2.5 text-sm font-bold ${tone.text}`}>
          <span aria-hidden>{area.icon}</span>
          {area.label}
        </Link>
        <span className="h-5 w-px shrink-0 bg-line" aria-hidden />
        <ul className="no-scrollbar flex min-w-0 flex-1 gap-1 overflow-x-auto" aria-label={`${area.label}-এর পাতা`}>
          {links.map((l) => (
            <li key={l.href} className="shrink-0">
              <Link
                href={l.href}
                aria-current={l.href === on ? "page" : undefined}
                className={`block border-b-2 px-2.5 py-2.5 text-sm font-medium whitespace-nowrap transition ${
                  l.href === on ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink"
                }`}
              >
                {l.title}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
