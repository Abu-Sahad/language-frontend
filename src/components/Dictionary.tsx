"use client";

import { useDeferredValue, useState } from "react";
import { bnNum } from "@/lib/bn";
import type { DictEntry } from "@/lib/types";
import { SpeakButton } from "./SpeakButton";

const PAGE = 60;

/** Searchable list of every word on the site, English or Bangla. */
export function Dictionary({ entries, initialQuery = "" }: { entries: DictEntry[]; initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [filter, setFilter] = useState<"all" | "plan" | "verb" | "basics">("all");
  const [letter, setLetter] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const q = useDeferredValue(query.trim().toLowerCase());

  const matches = entries.filter((e) => {
    if (filter === "plan" && e.day === null) return false;
    if (filter === "verb" && !e.tags.includes("Verb")) return false;
    if (filter === "basics" && e.tags.every((t) => t.startsWith("পাঠ ") || t === "Verb")) return false;
    if (letter && !e.en.toLowerCase().startsWith(letter)) return false;
    if (!q) return true;
    return e.en.toLowerCase().includes(q) || e.bn.includes(q) || (e.past?.toLowerCase().includes(q) ?? false);
  });

  const reset = () => setLimit(PAGE);

  return (
    <div className="space-y-4">
      <div className="card space-y-4">
        <label className="block">
          <span className="sr-only">শব্দ খুঁজুন</span>
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              reset();
            }}
            placeholder="ইংরেজি বা বাংলায় খুঁজুন… (যেমন: water বা পানি)"
            className="w-full rounded-xl border border-line px-4 py-3 text-lg"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["all", "সব শব্দ"],
              ["plan", "পাঠের শব্দ"],
              ["verb", "১০০ verb"],
              ["basics", "রোজকার শব্দ"],
            ] as const
          ).map(([f, label]) => (
            <button
              key={f}
              type="button"
              onClick={() => {
                setFilter(f);
                reset();
              }}
              className={`chip border ${filter === f ? "border-brand bg-brand text-white" : "border-line bg-white text-ink hover:border-brand"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1" aria-label="প্রথম অক্ষর">
          {"abcdefghijklmnopqrstuvwxyz".split("").map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => {
                setLetter(letter === l ? null : l);
                reset();
              }}
              className={`h-8 w-8 rounded-lg text-sm font-semibold uppercase ${
                letter === l ? "bg-brand text-white" : "bg-paper text-muted hover:bg-brand-soft hover:text-brand"
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      <p className="text-sm text-muted" aria-live="polite">
        {bnNum(matches.length)}টা শব্দ পাওয়া গেছে
      </p>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {matches.slice(0, limit).map((e) => (
          <div key={e.en} className="flex items-start justify-between gap-2 rounded-xl border border-line bg-white px-3 py-2.5">
            <div>
              <p className="font-semibold">
                {e.en}
                {e.past ? <span className="ml-1.5 text-sm font-normal text-brand">→ {e.past}</span> : null}
              </p>
              <p className="bn text-muted">{e.bn}</p>
              {e.example ? <p className="text-sm text-ink/80">{e.example}</p> : null}
              <p className="mt-0.5 flex flex-wrap gap-1">
                {e.tags.map((t) => (
                  <span key={t} className="rounded bg-paper px-1.5 text-[11px] text-muted">
                    {t}
                  </span>
                ))}
              </p>
            </div>
            <SpeakButton text={e.en.split(" / ")[0].replace(/\s*\(.*\)/, "")} />
          </div>
        ))}
      </div>

      {matches.length > limit ? (
        <div className="text-center">
          <button type="button" className="btn-ghost" onClick={() => setLimit(limit + PAGE)}>
            আরও দেখুন ({bnNum(matches.length - limit)}টা বাকি)
          </button>
        </div>
      ) : null}
    </div>
  );
}
