import Link from "next/link";
import { bnNum as bn } from "@/lib/bn";
import { linksOf, SKILLS, type AreaId, type SiteLink } from "@/lib/siteMap";
import type { DoneKind, Overview } from "@/lib/types";
import { DoneCount } from "./Done";
import { Icon } from "./Icon";
import { Vignette } from "./journey/Vignette";

// The practice hubs: all six skills on one page, and a page for each.

type Extra = Record<string, { count?: string; done?: { kind: DoneKind; total: number } }>;

/** How much is on each page, and how much of it the learner has done. */
export function hubExtra(o: Overview | null): Extra {
  if (!o) return {};
  return {
    "/grammar": { done: { kind: "grammar", total: o.grammar }, count: `${bn(o.grammar)}টা নিয়ম` },
    "/learn": { count: `${bn(o.mistakes)}টা ভুল` },
    "/starter": { count: `${bn(o.verbs)}টা verb` },
    "/vocab": { count: `${bn(o.wordPacks)}টা প্যাক`, done: { kind: "words", total: o.wordPacks } },
    "/phrases": { count: `${bn(o.phrasebook)}টা বাক্য` },
    "/words": { count: `${bn(o.vocabulary)}টা শব্দ` },
    "/listening": { count: `${bn(o.listening ?? 0)}টা অংশ`, done: { kind: "listening", total: o.listening ?? 0 } },
    "/conversations": { count: `${bn(o.conversations)}টা কথোপকথন`, done: { kind: "conversation", total: o.conversations } },
    "/reading": { count: `${bn(o.reading)}টা গল্প`, done: { kind: "reading", total: o.reading } },
    "/sounds": { count: `${bn(o.sounds)}টা পাঠ`, done: { kind: "sounds", total: o.sounds } },
    "/chat": { count: `${bn(o.chatTopics)}টা বিষয়` },
  };
}

/** The six skills one under the other, each with its own pages. */
export function SkillIndex({ extra }: { extra: Extra }) {
  return (
    <div className="gap-6 xl:columns-2">
      {SKILLS.map((s) => (
        <section key={s.id} data-l={s.l} aria-labelledby={`skill-${s.id}`} className="reveal mb-6 break-inside-avoid overflow-hidden rounded-3xl border-[1.5px] border-line">
          <Link href={s.href} className="sky group flex items-center justify-between gap-3.5 px-5 py-4 sm:px-6">
            <Vignette area={s.id} className="order-2 w-28 shrink-0 transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105 sm:w-36" />
            <span>
              <h2 id={`skill-${s.id}`} className="flex items-center gap-2 text-2xl">
                {s.label}
                <Icon name="arrow-right" className="transition group-hover:translate-x-1" />
              </h2>
              <span className="mt-1 block text-sm leading-snug">{s.tagline}</span>
            </span>
          </Link>
          <LinkRows links={linksOf(s)} extra={extra} className="px-5 py-1 sm:px-6" />
        </section>
      ))}
    </div>
  );
}

/** Pages as lines of a list: what each is for and how much is there. */
export function LinkRows({ links, extra, className = "" }: { links: SiteLink[]; extra: Extra; className?: string }) {
  return (
    <ul className={`stagger ${className}`}>
      {links.map((l) => {
        const x = extra[l.href];
        return (
          <li key={l.href} className="border-b-[1.5px] border-line last:border-0">
            <Link href={l.href} className="group flex h-full items-start gap-3 py-3.5">
              <Icon name={l.icon} className="mt-0.5 size-6 text-deep" />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-2.5 leading-snug">
                  <b className="text-lg underline decoration-transparent decoration-2 underline-offset-4 transition group-hover:decoration-flag">{l.title}</b>
                  {x?.count ? <span className="text-sm text-muted">{x.count}</span> : null}
                  {x?.done ? <DoneCount kind={x.done.kind} total={x.done.total} /> : null}
                </span>
                <span className="block text-sm leading-snug">{l.body}</span>
                {l.when ? <span className="block text-sm leading-snug text-muted">কখন: {l.when}</span> : null}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** The other skills, at the foot of a skill's page. */
export function OtherSkills({ current }: { current: AreaId }) {
  return (
    <nav aria-label="অন্য দক্ষতা" className="mt-12 flex flex-wrap items-center gap-2">
      <span className="mr-1 font-bold">অন্য দক্ষতা</span>
      {SKILLS.filter((s) => s.id !== current).map((s) => (
        <Link key={s.id} href={s.href} data-l={s.l} className="flag gap-1.5 px-2.5 py-1 hover:brightness-95">
          <Icon name={s.icon} className="size-4" />
          {s.label}
        </Link>
      ))}
    </nav>
  );
}
