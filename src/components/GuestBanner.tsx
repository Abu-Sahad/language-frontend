"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "./Icon";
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
    <div className="border-b-[1.5px] border-line bg-white" role="region" aria-label="প্রোফাইল">
      <form
        className="flex flex-wrap items-center gap-2 px-4 py-1.5 text-sm sm:px-6"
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
        <span className="font-bold">নাম দিন, না হলে যা শিখছেন তা সেভ থাকবে না।</span>
        <label className="sr-only" htmlFor="guest-name">
          আপনার নাম
        </label>
        <input
          id="guest-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={40}
          placeholder="আপনার নাম"
          className="w-36 rounded-lg border-[1.5px] border-edge bg-white px-2.5 py-1"
        />
        <button type="submit" className="btn-primary px-3 py-1.5 text-sm" disabled={busy || !name.trim()}>
          {busy ? "…" : "সেভ করে রাখুন"}
        </button>
        {problem ? <span className="text-bad">{problem}</span> : null}
        <button type="button" className="ml-auto grid size-8 place-items-center" onClick={() => setHidden(true)} aria-label="বন্ধ করুন">
          <Icon name="close" className="size-4" />
        </button>
      </form>
    </div>
  );
}
