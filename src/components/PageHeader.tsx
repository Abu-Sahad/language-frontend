import Link from "next/link";
import type { ReactNode } from "react";
import { areaFor } from "@/lib/siteMap";
import { Icon } from "./Icon";

type Crumb = { href: string; label: string };

/**
 * The one page heading used across the site: the way back to the part of the
 * site the page lives in (or to its parent), the title with an optional badge
 * next to it (done count, level), the Bangla subtitle and a short intro. Its
 * colour is the area's (data-l on <main>).
 *
 * `path` is the page's own route; the area is looked up from the site map,
 * so every page of a skill leads back to the same place.
 */
export function PageHeader({
  path,
  parent,
  title,
  sub,
  intro,
  aside,
  children,
  line = true,
}: {
  path: string;
  parent?: Crumb;
  title: ReactNode;
  sub?: ReactNode;
  intro?: ReactNode;
  aside?: ReactNode;
  children?: ReactNode;
  /** Off when the page starts with something that brings its own line. */
  line?: boolean;
}) {
  const area = areaFor(path);
  const back = parent ?? (area && area.href !== path ? { href: area.href, label: area.label } : null);

  return (
    <header className={line ? "mb-7 border-b-[1.5px] border-ink pb-6" : "mb-6"}>
      {back ? (
        <Link href={back.href} className="group -ml-1 inline-flex items-center gap-1 rounded-md pr-2 font-bold text-deep hover:underline hover:underline-offset-4">
          <Icon name="left" className="size-4 transition group-hover:-translate-x-0.5" />
          {back.label}
        </Link>
      ) : null}
      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="page-title">
          <span className="mark">{title}</span>
        </h1>
        {aside}
      </div>
      {sub ? <p className="mt-2 max-w-3xl text-lg font-bold">{sub}</p> : null}
      {intro ? <div className="mt-2 max-w-3xl text-muted">{intro}</div> : null}
      {children}
    </header>
  );
}
