"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { harvestWords } from "@/lib/api";
import type { NewWord } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { useLearner } from "./LearnerProvider";
import { SpeakButton } from "./SpeakButton";

// After a class or a call: the AI reads the talk and picks the words this
// learner was missing (said in Bangla, fixed in a correction, or taught), and
// they go straight into the revision deck.

export type HarvestLine = { role: "user" | "bot"; text: string; corrected?: string | null; board?: string };

type Harvest = { key: string; words: NewWord[]; added: number };
const isHarvest = (v: unknown): v is Harvest | null =>
  v === null || (typeof v === "object" && typeof (v as Harvest).key === "string" && Array.isArray((v as Harvest).words));

/** `cacheKey` names this one class or call, so a reload shows the same words without asking again. */
export function HarvestCard({ lines, cacheKey }: { lines: HarvestLine[]; cacheKey: string }) {
  const { user, refresh } = useLearner();
  const [saved, setSaved] = useStoredState<Harvest | null>("harvest.last", null, isHarvest);
  const [failed, setFailed] = useState(false);
  const answers = lines.filter((l) => l.role === "user").length;
  const enough = !!user && answers >= 3;
  const mine = saved?.key === cacheKey ? saved : null;

  useEffect(() => {
    if (!enough || mine || !user) return;
    let alive = true;
    harvestWords({ userId: user.id, lines: lines.slice(-40) }).then(
      (r) => {
        if (!alive) return;
        setSaved({ key: cacheKey, words: r.words, added: r.added });
        if (r.added) refresh();
      },
      () => alive && setFailed(true)
    );
    return () => {
      alive = false;
    };
    // Ask once per class or call; the lines are fixed by then.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enough, cacheKey, !!mine]);

  if (!enough || (failed && !mine)) return null;
  if (!mine) {
    return (
      <div className="card flex items-center gap-3" aria-busy="true">
        <span className="animate-pulse text-2xl">📚</span>
        <p className="bn text-muted">কথা থেকে আপনার জন্য নতুন শব্দ বাছা হচ্ছে…</p>
      </div>
    );
  }
  if (!mine.words.length) return null;

  return (
    <div className="card animate-rise space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">📚 এই কথা থেকে নতুন শব্দ</h2>
        {mine.added ? <span className="chip bg-good-soft text-good">✓ রিভিশনে যোগ হয়েছে</span> : null}
      </div>
      <p className="bn text-sm text-muted">যেগুলো আপনি জানতেন না, বা বাংলায় বলেছিলেন, বা শিক্ষক/পার্টনার শিখিয়েছে। কাল থেকে রিভিশনে আসবে।</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {mine.words.map((w) => (
          <li key={w.en} className="rounded-xl bg-paper p-3">
            <p className="flex items-center gap-2">
              <b>{w.en}</b>
              <SpeakButton text={w.en} />
            </p>
            <p className="bn text-sm">{w.bn}</p>
            {w.why ? <p className="bn text-xs text-muted">{w.why}</p> : null}
          </li>
        ))}
      </ul>
      <Link href="/review" className="btn-ghost text-sm">
        🔁 রিভিশন খুলুন
      </Link>
    </div>
  );
}
