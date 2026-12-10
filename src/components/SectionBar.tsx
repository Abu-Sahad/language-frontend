"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { pageInfo } from "@/lib/siteMap";

/**
 * Under the header: which part of the site you are in, the other pages of
 * that part, and one line on what this page is for — so nobody has to guess.
 */
export function SectionBar() {
  const pathname = usePathname();
  const mode = useSearchParams().get("mode");
  const info = pageInfo(pathname, mode);
  if (!info || info.section.id === "me") return null;
  const { section, links, active } = info;

  return (
    <div className="border-b border-line/80 bg-white/70 print:hidden">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2">
        <Link href={section.href} className="flex shrink-0 items-center gap-1.5 text-sm font-bold text-ink hover:text-brand">
          <span aria-hidden>{section.icon}</span>
          {section.label}
        </Link>
        <span className="h-5 w-px shrink-0 bg-line" aria-hidden />
        <ul className="no-scrollbar -my-1 flex min-w-0 flex-1 gap-1 overflow-x-auto py-1" aria-label={`${section.label}-এর পাতা`}>
          {links.map((l) => {
            const on = l.href === active;
            return (
              <li key={l.href} className="shrink-0">
                <Link
                  href={l.href}
                  aria-current={on ? "page" : undefined}
                  className={`flex items-center gap-1 rounded-full px-3 py-1 text-sm font-medium whitespace-nowrap transition ${
                    on ? "bg-brand text-white" : "text-muted hover:bg-paper hover:text-ink"
                  }`}
                >
                  <span aria-hidden>{l.icon}</span>
                  {l.title}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      {info.body ? (
        <div className="mx-auto max-w-6xl px-4 pb-2.5">
          <p className="bn flex items-start gap-2 text-sm text-muted">
            <span className="mt-0.5 shrink-0 rounded-full bg-sun/25 px-2 text-xs font-bold text-warn">এই পাতা</span>
            <span>
              {info.body}
              {info.when ? (
                <>
                  {" "}
                  <b className="text-ink">কখন:</b> {info.when}
                </>
              ) : null}
            </span>
          </p>
        </div>
      ) : (
        <div className="mx-auto max-w-6xl px-4 pb-2.5">
          <p className="bn text-sm text-muted">{section.tagline}</p>
        </div>
      )}
    </div>
  );
}
