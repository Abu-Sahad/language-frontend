"use client";

import { useState } from "react";
import { ApiError } from "@/lib/api";
import { Icon } from "../Icon";
import { useLearner } from "../LearnerProvider";

/** A name is all it takes to begin; or a code, to go on with a profile from another device. */
export function StartForm() {
  const { error, signUp, signInWithCode } = useLearner();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  if (error) {
    return (
      <div role="status">
        <p className="text-lg font-bold">আপনার প্রোফাইল এখনো আসেনি</p>
        <p className="mt-1">সার্ভার সাড়া দিচ্ছে না, কয়েক সেকেন্ড পরপর নিজে থেকে আবার চেষ্টা হচ্ছে। যা শিখেছেন সব সেভ আছে।</p>
      </div>
    );
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setProblem(null);
    try {
      await action();
      window.scrollTo({ top: 0 });
    } catch (e) {
      setProblem(e instanceof ApiError && e.status === 404 ? "এই কোডে কোনো প্রোফাইল নেই। কোডটা মিলিয়ে দেখুন।" : e instanceof Error ? e.message : "হয়নি, আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) void run(() => signUp(name.trim()));
        }}
      >
        <label htmlFor="start-name" className="font-bold">
          আপনার নাম
        </label>
        <div className="mt-1.5 overflow-hidden rounded-xl border-[1.5px] border-edge bg-white pt-1 pb-2 focus-within:ring-3 focus-within:ring-brand/25">
          <input
            id="start-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            required
            autoComplete="given-name"
            placeholder="Rahim"
            className="ruled h-[1.6em] w-full px-4 text-[1.75rem] font-bold outline-none placeholder:font-normal placeholder:text-muted/50"
          />
        </div>
        <button type="submit" disabled={busy || !name.trim()} className="btn-primary mt-3 px-7 pt-2.5 pb-3 text-lg">
          {busy ? "খুলছি…" : "শুরু করুন"}
          <Icon name="arrow-right" />
        </button>
      </form>
      <details className="mt-5">
        <summary className="w-fit text-sm font-bold text-muted hover:text-ink">অন্য ফোন বা কম্পিউটারে শুরু করেছিলেন?</summary>
        <form
          className="mt-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (code.trim()) void run(() => signInWithCode(code));
          }}
        >
          <label htmlFor="start-code" className="text-sm">
            সেখানে “আমার খাতা” পাতার নিচে আপনার কোড আছে। কোডটা এখানে দিন।
          </label>
          <div className="mt-1.5 flex gap-2">
            <input id="start-code" value={code} onChange={(e) => setCode(e.target.value)} className="field min-w-0 flex-1 py-1.5" placeholder="প্রোফাইল কোড" />
            <button type="submit" disabled={busy || !code.trim()} className="btn-ghost">
              চালিয়ে যান
            </button>
          </div>
        </form>
      </details>
      {problem ? (
        <p className="mt-3 font-bold text-bad" role="alert">
          {problem}
        </p>
      ) : null}
    </div>
  );
}
