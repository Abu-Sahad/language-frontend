import Link from "next/link";
import { bnNum } from "@/lib/bn";
import { areaById, linksOf, SKILLS, TONE, type Area, type AreaId, type SiteLink } from "@/lib/siteMap";
import type { DoneKind, Overview } from "@/lib/types";
import { DoneCount } from "./LessonQuiz";

// Shared pieces of the hub pages (কোর্স, the six skill pages and the
// skill index), so they look and read the same way.

export type HubExtra = Record<string, { count?: string; done?: { kind: DoneKind; total: number } }>;

/** Counts and done-badges for each page, from the API overview. */
export function hubExtra(o: Overview | null): HubExtra {
  if (!o) return {};
  return {
    "/grammar": { count: `${bnNum(o.grammar)}টা টপিক`, done: { kind: "grammar", total: o.grammar } },
    "/learn": { count: `${bnNum(o.mistakes)}টা সাধারণ ভুল` },
    "/starter": { count: `${bnNum(o.verbs)}টা verb` },
    "/vocab": { count: `${bnNum(o.wordPacks)}টা প্যাক · ${bnNum(o.packWords)} শব্দ`, done: { kind: "words", total: o.wordPacks } },
    "/phrases": { count: `${bnNum(o.phrasebook)}টা বাক্য` },
    "/words": { count: `${bnNum(o.vocabulary)}টা শব্দ` },
    "/listening": { count: `${bnNum(o.listening ?? 15)}টা অংশ` },
    "/conversations": { count: `${bnNum(o.conversations)}টা`, done: { kind: "conversation", total: o.conversations } },
    "/reading": { count: `${bnNum(o.reading)}টা গল্প`, done: { kind: "reading", total: o.reading } },
    "/sounds": { count: `${bnNum(o.sounds)}টা পাঠ`, done: { kind: "sounds", total: o.sounds } },
    "/chat": { count: `${bnNum(o.chatTopics)}টা বিষয়` },
  };
}

/** Page title for the course hub. */
export function HubHeader({ area, title, intro }: { area: AreaId; title: string; intro: string }) {
  const here = areaById(area);
  return (
    <header className="hero">
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
        <span aria-hidden className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-4xl ring-1 ring-white/20">
          {here.icon}
        </span>
        <div className="max-w-3xl">
          <p className="eyebrow">{here.label}</p>
          <h1 className="page-title mt-1">{title}</h1>
          <p className="bn mt-2 text-lg text-white/85">{intro}</p>
        </div>
      </div>
    </header>
  );
}

/** The six skills as cards, each with its pages (home page and the skill index). */
export function SkillGrid({ compact = false }: { compact?: boolean }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {SKILLS.map((s) => {
        const tone = TONE[s.tone];
        return (
          <div key={s.id} className="card reveal group flex flex-col transition hover:border-brand/40 hover:shadow-md">
            <Link href={s.href} className="flex items-start gap-3">
              <span aria-hidden className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl ${tone.soft}`}>
                {s.icon}
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1 text-xl font-bold">
                  {s.label}
                  <span className={`transition group-hover:translate-x-1 ${tone.text}`} aria-hidden>
                    →
                  </span>
                </span>
                <span className="bn block text-sm text-muted">{s.tagline}</span>
              </span>
            </Link>
            {compact ? null : (
              <ul className="mt-4 flex flex-1 flex-wrap content-start gap-1.5 border-t border-line pt-4">
                {linksOf(s).map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="inline-flex items-center gap-1 rounded-lg bg-paper px-2.5 py-1 text-sm font-medium hover:bg-brand-soft hover:text-brand-dark">
                      <span aria-hidden>{l.icon}</span>
                      {l.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** One page of the site as a card: what it is, when to use it, and counts. */
export function LinkCard({ link, area, extra }: { link: SiteLink; area: Area; extra?: HubExtra[string] }) {
  const tone = TONE[area.tone];
  return (
    <Link href={link.href} className="card reveal group flex flex-col transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <span className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl ${tone.soft}`} aria-hidden>
          {link.icon}
        </span>
        {extra?.done ? <DoneCount kind={extra.done.kind} total={extra.done.total} /> : null}
      </div>
      <h3 className="mt-3 text-lg font-bold group-hover:text-brand">{link.title}</h3>
      <p className="bn mt-1 flex-1 text-muted">{link.body}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        {link.when ? (
          <span className="bn rounded-lg bg-paper px-2.5 py-1 text-muted">
            <b className="text-ink">কখন:</b> {link.when}
          </span>
        ) : null}
        {extra?.count ? <span className={`rounded-lg px-2.5 py-1 font-semibold ${tone.soft} ${tone.text}`}>{extra.count}</span> : null}
      </div>
    </Link>
  );
}

/** A titled group of link cards. */
export function LinkSection({ title, sub, links, area, extra = {} }: { title: string; sub?: string; links: SiteLink[]; area: Area; extra?: HubExtra }) {
  if (!links.length) return null;
  return (
    <section aria-label={title}>
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h2 className="text-xl font-bold">{title}</h2>
        {sub ? <p className="bn text-sm text-muted">{sub}</p> : null}
      </div>
      <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {links.map((l) => (
          <LinkCard key={l.href} link={l} area={area} extra={extra[l.href]} />
        ))}
      </div>
    </section>
  );
}

/** The other skills, as a row of small links at the bottom of a skill page. */
export function OtherSkills({ current }: { current: AreaId }) {
  return (
    <nav aria-label="অন্য দক্ষতা" className="rounded-2xl border border-line bg-white p-4">
      <p className="text-sm font-semibold text-muted">অন্য দক্ষতা</p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {SKILLS.filter((s) => s.id !== current).map((s) => (
          <li key={s.id}>
            <Link href={s.href} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold ${TONE[s.tone].soft} ${TONE[s.tone].text} hover:brightness-95`}>
              <span aria-hidden>{s.icon}</span>
              {s.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
