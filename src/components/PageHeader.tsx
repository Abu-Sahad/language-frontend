import Link from "next/link";
import type { ReactNode } from "react";
import { areaFor } from "@/lib/siteMap";
import { Icon } from "./Icon";
import { Vignette } from "./journey/Vignette";

type Crumb = { href: string; label: string };

/**
 * The one page heading used across the site, on a sheet with a small moving
 * picture of the part it belongs to: the way back to the part of the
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
}: {
  path: string;
  parent?: Crumb;
  title: ReactNode;
  sub?: ReactNode;
  intro?: ReactNode;
  aside?: ReactNode;
  children?: ReactNode;
}) {
  const area = areaFor(path);
  const back = parent ?? (area && area.href !== path ? { href: area.href, label: area.label } : null);

  return (
    <header className="relative mb-7 overflow-hidden rounded-2xl bg-soft px-5 pt-9 pb-5 sm:px-8 sm:pt-11 sm:pb-7">
      <span className="flowers absolute inset-x-0 top-0" aria-hidden />
      <Vignette area={area?.id ?? "course"} className="pointer-events-none absolute right-6 bottom-4 w-44 max-lg:hidden xl:right-9 xl:w-52" />
      <div className="lg:pr-56 xl:pr-64">
        {back ? (
          <Link href={back.href} className="group mb-1 -ml-1 inline-flex items-center gap-1 rounded-md pr-2 font-bold text-deep hover:underline hover:underline-offset-4">
            <Icon name="left" className="size-4 transition group-hover:-translate-x-0.5" />
            {back.label}
          </Link>
        ) : null}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h1 className="page-title">{title}</h1>
          {aside}
        </div>
        {sub ? <p className="mt-2 max-w-3xl text-lg font-bold">{sub}</p> : null}
        {intro ? <div className="mt-2 max-w-3xl text-ink/80">{intro}</div> : null}
        {children}
      </div>
    </header>
  );
}
