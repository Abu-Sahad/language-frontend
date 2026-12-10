import Link from "next/link";
import type { ReactNode } from "react";
import { sectionFor } from "@/lib/siteMap";

type Crumb = { href: string; label: string };

/**
 * The one page heading used across the site: a breadcrumb that says where
 * the page lives (section › parent), the title with an optional badge next
 * to it (done count, level), the Bangla subtitle and a short intro.
 *
 * `path` is the page's own route; the section is looked up from the site
 * map, so every page in a section shows the same first crumb.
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
  const section = sectionFor(path);
  const crumbs: Crumb[] = [];
  if (section && section.href !== path) crumbs.push({ href: section.href, label: `${section.icon} ${section.label}` });
  if (parent) crumbs.push(parent);

  return (
    <header className={wide ? "" : "max-w-4xl"}>
      {crumbs.length ? (
        <nav aria-label="আপনি এখানে" className="flex flex-wrap items-center gap-1.5 text-sm font-semibold">
          {crumbs.map((c, i) => (
            <span key={c.href} className="flex items-center gap-1.5">
              {i > 0 ? (
                <span aria-hidden className="text-muted/60">
                  ›
                </span>
              ) : null}
              <Link href={c.href} className="bn rounded-full text-brand hover:underline">
                {c.label}
              </Link>
            </span>
          ))}
        </nav>
      ) : null}
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="page-title">
          {icon ? (
            <span aria-hidden className="mr-2">
              {icon}
            </span>
          ) : null}
          {title}
        </h1>
        {aside}
      </div>
      {sub ? <p className="bn mt-1 text-lg text-muted">{sub}</p> : null}
      {intro ? <div className="bn mt-3 max-w-3xl text-lg leading-relaxed text-muted">{intro}</div> : null}
      {children}
    </header>
  );
}
