import Link from "next/link";
import { SECTIONS, type SiteGroup, type SiteLink, type SiteSection } from "@/lib/siteMap";
import type { DoneKind } from "@/lib/types";
import { DoneCount } from "./LessonQuiz";

// Shared pieces of the three hub pages (কোর্স, অনুশীলন, লাইব্রেরি), so they
// look and read the same way.

/** A soft colour per group, so groups are easy to tell apart at a glance. */
const TONES = [
  { tile: "bg-brand-soft", ring: "hover:border-brand/50", dot: "bg-brand" },
  { tile: "bg-accent-soft", ring: "hover:border-accent/50", dot: "bg-accent" },
  { tile: "bg-good-soft", ring: "hover:border-good/50", dot: "bg-good" },
  { tile: "bg-violet-soft", ring: "hover:border-violet/50", dot: "bg-violet" },
];

/** Page title for a hub: what this part of the site is for, in one breath. */
export function HubHeader({ section, title, intro }: { section: SiteSection["id"]; title: string; intro: string }) {
  const here = SECTIONS.find((s) => s.id === section)!;
  return (
    <header className="max-w-3xl">
      <p className="eyebrow">
        {here.icon} {here.label}
      </p>
      <h1 className="page-title mt-2">{title}</h1>
      <p className="bn mt-3 text-lg text-muted">{intro}</p>
    </header>
  );
}

/** The whole site in three cards (home page): each section, what it's for and its main pages. */
export function SectionMap({ groups }: { groups: Record<"course" | "practice" | "library", SiteLink[]> }) {
  const sections = SECTIONS.filter((s) => s.id !== "me");
  return (
    <section aria-labelledby="site-map">
      <p className="eyebrow">সাইটের ৩টা অংশ</p>
      <h2 id="site-map" className="mt-2 text-3xl font-bold">
        কোথায় কী আছে
      </h2>
      <p className="bn mt-1 text-muted">উপরের মেনুতে ঠিক এই তিনটা। সহজ নিয়ম: কোর্স = কী পড়বেন, অনুশীলন = যা পড়লেন তা ব্যবহার, লাইব্রেরি = আবার দেখা বা খোঁজা।</p>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {sections.map((s, i) => {
          const tone = TONES[i % TONES.length];
          return (
            <div key={s.id} className={`card flex flex-col transition ${tone.ring}`}>
              <Link href={s.href} className="group flex items-start gap-3">
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl ${tone.tile}`} aria-hidden>
                  {s.icon}
                </span>
                <span>
                  <span className="block text-xl font-bold group-hover:text-brand">{s.label} →</span>
                  <span className="bn block text-sm text-muted">{s.tagline}</span>
                </span>
              </Link>
              <ul className="mt-4 flex-1 divide-y divide-line border-t border-line">
                {groups[s.id as keyof typeof groups].map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="group flex items-center gap-2 py-2 text-sm">
                      <span aria-hidden>{l.icon}</span>
                      <span className="flex-1 font-medium group-hover:text-brand">{l.title}</span>
                      <span className="text-muted transition group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden>
                        →
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      <Link href="/guide" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-dashed border-brand/40 bg-brand-soft/50 p-5 transition hover:bg-brand-soft">
        <span className="bn">
          <b>❓ গাইড:</b> শুরু কীভাবে করবেন, রোজ কী করবেন, কোন টুল কখন — সব এক পাতায়।
        </span>
        <span className="font-semibold text-brand">গাইড পড়ুন →</span>
      </Link>
    </section>
  );
}

export type HubExtra = Record<string, { count?: string; done?: { kind: DoneKind; total: number } }>;

/** Groups of link cards, each with what it is and when to use it. */
export function HubGroups({ groups, extra = {} }: { groups: SiteGroup[]; extra?: HubExtra }) {
  return (
    <>
      {groups.map((g, gi) => {
        const tone = TONES[gi % TONES.length];
        return (
          <section key={g.title} aria-label={g.title}>
            <div className="flex items-baseline gap-3 border-b border-line pb-2">
              <h2 className="text-2xl font-bold">{g.title}</h2>
              {g.sub ? <p className="bn text-muted">{g.sub}</p> : null}
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {g.links.map((it) => {
                const x = extra[it.href];
                return (
                  <Link
                    key={it.href}
                    href={it.href}
                    className={`card group flex flex-col transition hover:-translate-y-0.5 ${tone.ring}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className={`flex h-12 w-12 items-center justify-center rounded-2xl text-2xl ${tone.tile}`} aria-hidden>
                        {it.icon}
                      </span>
                      {x?.done ? <DoneCount kind={x.done.kind} total={x.done.total} /> : null}
                    </div>
                    <h3 className="mt-3 text-lg font-bold group-hover:text-brand">{it.title}</h3>
                    <p className="bn mt-1 flex-1 text-muted">{it.body}</p>
                    {it.when ? (
                      <p className="bn mt-4 flex items-start gap-2 border-t border-line pt-3 text-sm">
                        <span className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${tone.dot}`} aria-hidden />
                        <span>
                          <b>কখন:</b> {it.when}
                        </span>
                      </p>
                    ) : null}
                    {x?.count ? <p className="mt-3 text-sm font-semibold text-brand">{x.count}</p> : null}
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}
