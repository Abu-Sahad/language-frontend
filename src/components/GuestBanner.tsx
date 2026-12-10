"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { useLearner } from "./LearnerProvider";

/**
 * A slim bar for visitors without a profile: without one nothing is saved to
 * the server, so offer to make one right here (home has its own form).
 */
export function GuestBanner() {
  const { user, loading, signUp } = useLearner();
  const pathname = usePathname();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  if (loading || user || hidden || pathname === "/") return null;

  return (
    <div className="border-b border-warn/30 bg-warn-soft" role="region" aria-label="প্রোফাইল">
      <form
        className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-2 text-sm"
        onSubmit={(e) => {
          e.preventDefault();
          const n = name.trim();
          if (!n) return;
          setBusy(true);
          setProblem(null);
          signUp(n)
            .catch((err: unknown) => setProblem(err instanceof Error ? err.message : "হয়নি, আবার চেষ্টা করুন"))
            .finally(() => setBusy(false));
        }}
      >
        <span className="bn font-semibold text-warn">⚠️ প্রোফাইল ছাড়া আপনার অগ্রগতি, XP আর স্কোর সেভ হচ্ছে না।</span>
        <label className="sr-only" htmlFor="guest-name">
          আপনার নাম
        </label>
        <input
          id="guest-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={40}
          placeholder="আপনার নাম"
          className="w-36 rounded-lg border border-line bg-white px-2 py-1"
        />
        <button type="submit" className="btn-primary px-3 py-1 text-sm" disabled={busy || !name.trim()}>
          {busy ? "…" : "শুরু করুন (ফ্রি)"}
        </button>
        {problem ? <span className="text-bad">{problem}</span> : null}
        <button type="button" className="ml-auto text-muted hover:text-ink" onClick={() => setHidden(true)} aria-label="বন্ধ করুন">
          ✕
        </button>
      </form>
    </div>
  );
}
