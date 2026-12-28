"use client";

import { useState } from "react";
import { ApiError } from "@/lib/api";
import { useLearner } from "./LearnerProvider";

/** The card in the visitors' hero: make a profile, or go on with one from another device. */
export function StartCard() {
  const { error } = useLearner();
  if (error) {
    return (
      <div className="card border-bad/30 bg-bad-soft">
        <p className="font-semibold text-bad">প্রোফাইল লোড হচ্ছে না</p>
        <p className="mt-1">{error}</p>
        <p className="bn mt-2 text-sm text-muted">কয়েক সেকেন্ড পর পর নিজে থেকেই আবার চেষ্টা করছে। আপনার ডেটা নিরাপদ আছে।</p>
      </div>
    );
  }
  return <Start />;
}

function Start() {
  const { signUp, signInWithCode } = useLearner();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setProblem(null);
    try {
      await action();
    } catch (e) {
      setProblem(
        e instanceof ApiError && e.status === 404
          ? "এই কোডের কোনো প্রোফাইল পাওয়া যায়নি।"
          : e instanceof Error
            ? e.message
            : "কিছু একটা ভুল হয়েছে।"
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <h2 className="text-2xl font-bold">আজই শুরু করুন</h2>
      <p className="mt-1 text-muted">শুধু নাম দিন। কোনো পাসওয়ার্ড লাগবে না।</p>
      <form
        className="mt-4 flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) void run(() => signUp(name.trim()));
        }}
      >
        <label className="block">
          <span className="text-sm font-medium">আপনার নাম</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            required
            className="mt-1 w-full rounded-xl border border-line px-3 py-2.5 text-lg"
            placeholder="যেমন: Rahim"
          />
        </label>
        <button type="submit" disabled={busy || !name.trim()} className="btn-primary text-lg">
          শুরু করুন →
        </button>
      </form>

      <details className="mt-5 text-sm">
        <summary className="cursor-pointer text-muted">আগে অন্য ডিভাইসে শুরু করেছিলেন? কোড দিয়ে চালিয়ে যান</summary>
        <form
          className="mt-2 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (code.trim()) void run(() => signInWithCode(code));
          }}
        >
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="flex-1 rounded-xl border border-line px-3 py-2"
            placeholder="প্রোফাইল কোড"
          />
          <button type="submit" disabled={busy || !code.trim()} className="btn-ghost">
            চালিয়ে যান
          </button>
        </form>
      </details>

      {problem ? <p className="mt-3 text-bad">{problem}</p> : null}
    </div>
  );
}
