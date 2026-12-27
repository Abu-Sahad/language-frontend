import Link from "next/link";
import type { ReactNode } from "react";
import { areaFor, TONE } from "@/lib/siteMap";

type Crumb = { href: string; label: string };

/**
 * The one page heading used across the site: which part of the site the page
 * lives in (a skill, the course or "me", in that part's colour) and an
 * optional parent, the title with an optional badge next to it (done count,
 * level), the Bangla subtitle and a short intro.
 *
 * `path` is the page's own route; the area is looked up from the site map,
 * so every page of a skill shows the same first crumb.
 */
export function PageHeader({
  path,
  parent,
  icon,
  title,
  sub,
  intro,
  aside,
  children,
  wide = false,
}: {
  path: string;
  parent?: Crumb;
  icon?: string;
  title: ReactNode;
  sub?: ReactNode;
  intro?: ReactNode;
  aside?: ReactNode;
  children?: ReactNode;
  wide?: boolean;
}) {
  const area = areaFor(path);
  const tone = area ? TONE[area.tone] : TONE.blue;
  const showArea = area && area.href !== path;

  return (
    <header className={`border-b border-line pb-6 ${wide ? "" : ""}`}>
      {showArea || parent ? (
        <nav aria-label="আপনি এখানে" className="flex flex-wrap items-center gap-1.5 text-sm">
          {showArea ? (
            <Link href={area.href} className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-semibold ${tone.soft} ${tone.text} hover:brightness-95`}>
              <span aria-hidden>{area.icon}</span>
              {area.label}
            </Link>
          ) : null}
          {parent ? (
            <>
              {showArea ? (
                <span aria-hidden className="text-muted/60">
                  ›
                </span>
              ) : null}
              <Link href={parent.href} className="bn font-medium text-muted hover:text-brand hover:underline">
                {parent.label}
              </Link>
            </>
          ) : null}
        </nav>
      ) : null}
      <div className={`mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 ${wide ? "" : "max-w-4xl"}`}>
        <h1 className="page-title flex items-center gap-3">
          {icon ? (
            <span aria-hidden className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl ${tone.soft}`}>
              {icon}
            </span>
          ) : null}
          <span>{title}</span>
        </h1>
        {aside}
      </div>
      {sub ? <p className={`bn mt-2 text-lg text-muted ${wide ? "" : "max-w-4xl"}`}>{sub}</p> : null}
      {intro ? <div className="bn mt-3 max-w-3xl text-lg leading-relaxed text-muted">{intro}</div> : null}
      {children}
    </header>
  );
}
