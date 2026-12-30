"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getListeningState } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import type { ListeningAbility, ListeningState, ListeningSummary } from "@/lib/types";
import { Bar } from "./Bar";
import { Catalog } from "./Catalog";
import { useLevels } from "./CourseProvider";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";

const SURE_BN = { low: "এখনো আন্দাজ", medium: "মোটামুটি নিশ্চিত", high: "বেশ নিশ্চিত" } as const;

/** Every listening piece in the order of the chapters, with the learner's level and the piece the model picks next. */
export function ListeningBoard({ items }: { items: ListeningSummary[] }) {
  const { user } = useLearner();
  const levels = useLevels();
  const [state, setState] = useState<{ id: string; data: ListeningState } | null>(null);
  useEffect(() => {
    if (!user) return;
    let alive = true;
    getListeningState(user.id).then(
      (data) => alive && setState({ id: user.id, data }),
      () => {}
    );
    return () => {
      alive = false;
    };
  }, [user]);

  const mine = user && state?.id === user.id ? state.data : null;
  const byId = new Map(mine?.items.map((x) => [x.id, x]));
  const notes = Object.fromEntries(
    items.map((x) => {
      const s = byId.get(x.id);
      const what = `${x.kind === "dialogue" ? "কথোপকথন" : "একজনের কথা"}, ${bn(x.questions)}টা প্রশ্ন`;
      return [x.id, s?.done ? `${what} · ${bn(s.score ?? 0)}/${bn(s.of)} ঠিক` : what];
    })
  );
  const next = mine?.next ? byId.get(mine.next) : undefined;
  const page = next ? levels.flatMap((l) => l.chapters.flatMap((c) => c.steps)).find((s) => s.kind === "listening" && s.slug === next.id) : undefined;

  return (
    <div className="space-y-10">
      {mine ? (
        <div className="grid overflow-hidden rounded-2xl border-[1.5px] border-edge md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <Ability ability={mine.ability} />
          {next && page ? (
            <Link href={page.href} className="group flex flex-col justify-between gap-3 bg-soft p-5 transition max-md:border-t-[1.5px] max-md:border-line md:border-l-[1.5px] md:border-line">
              <span>
                <span className="block font-bold text-deep">এবার এটা শুনুন</span>
                <span className="mt-1 block text-xl leading-snug font-bold">{next.titleBn}</span>
                <span className="block text-muted">
                  {next.level} · প্রায় {bn(next.predicted)}% পারবেন, মানে কঠিনও না, সহজও না
                </span>
              </span>
              <span className="btn-primary w-fit group-hover:bg-brand">
                <Icon name="headphones" />
                শুনুন
              </span>
            </Link>
          ) : null}
        </div>
      ) : null}
      <Catalog kind="listening" first="bn" notes={notes} />
    </div>
  );
}

/** The learner's listening level, and how much of each level they would understand (the IRT model). */
function Ability({ ability }: { ability: ListeningAbility }) {
  return (
    <section className="p-5" aria-labelledby="listen-ability">
      <h2 id="listen-ability" className="flex flex-wrap items-baseline gap-x-2.5 text-lg">
        আপনার শোনার লেভেল
        <span className="mark text-2xl">{ability.answered ? ability.level : "?"}</span>
      </h2>
      <p className="text-sm text-muted">
        {ability.answered ? `${bn(ability.answered)}টা উত্তর থেকে, ${SURE_BN[ability.sure]}। কোন লেভেলের কতটা বুঝবেন:` : "একটা অংশ শুনে উত্তর দিলেই নিজের হিসাব শুরু হবে। এখনকারটা আপনার লেভেল থেকে আন্দাজ:"}
      </p>
      <ul className="mt-3 space-y-1.5">
        {ability.comfort.map((c) => (
          <li key={c.level} className="flex items-center gap-3 text-sm font-bold">
            <span className="w-7">{c.level}</span>
            <Bar value={c.p / 100} label={`${c.level}: ${c.p}%`} fill={c.p >= 80 ? "bg-good" : "bg-ink"} className="h-2.5 flex-1" />
            <span className="w-11 text-right">{bn(c.p)}%</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
