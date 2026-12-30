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
  if (!mine)
    return (
      <p className="animate-pulse font-bold text-muted" aria-busy="true">
        কথা থেকে আপনার জন্য নতুন শব্দ বাছা হচ্ছে…
      </p>
    );
  if (!mine.words.length) return null;

  return (
    <section data-l="5" className="animate-rise" aria-labelledby="harvest">
      <h2 id="harvest" className="text-xl">
        এই কথা থেকে নতুন শব্দ
      </h2>
      <p>যেগুলো বাংলায় বলেছিলেন বা নতুন শিখলেন।{mine.added ? " কাল থেকে রিভিশনে আসবে।" : ""}</p>
      <ul className="mt-3 grid gap-x-10 border-t-[1.5px] border-line sm:grid-cols-2">
        {mine.words.map((w) => (
          <li key={w.en} className="border-b-[1.5px] border-line py-2.5">
            <p className="flex items-center justify-between gap-2 text-lg leading-snug font-bold">
              {w.en}
              <SpeakButton text={w.en} />
            </p>
            <p>{w.bn}</p>
            {w.why ? <p className="text-sm text-muted">{w.why}</p> : null}
          </li>
        ))}
      </ul>
      <Link href="/review" className="btn-ghost mt-4">
        রিভিশন খুলুন
      </Link>
    </section>
  );
}
