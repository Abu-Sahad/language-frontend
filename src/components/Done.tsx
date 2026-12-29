"use client";

import { useState } from "react";
import { markDone } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import type { DoneKind } from "@/lib/types";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";

/** How many lessons of a kind the learner has finished, beside the title of a list. */
export function DoneCount({ kind, total }: { kind: DoneKind; total: number }) {
  const { user } = useLearner();
  if (!user) return null;
  return (
    <span className="flag">
      {bn(user.done[kind]?.length ?? 0)}/{bn(total)} শেষ
    </span>
  );
}

/** Finishes a lesson that has no exercises to finish it. */
export function MarkDoneButton({ kind, slug, label = "শিখেছি" }: { kind: DoneKind; slug: string; label?: string }) {
  const { user, refresh } = useLearner();
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  if (!user) return null;
  if (user.done[kind]?.includes(slug)) {
    return (
      <span className="inline-flex items-center gap-1.5 font-bold text-good">
        <Icon name="check" />
        শেষ
      </span>
    );
  }
  return (
    <button
      type="button"
      className="btn-ghost"
      disabled={state === "busy"}
      onClick={() => {
        setState("busy");
        markDone(user.id, kind, slug).then(
          () => {
            setState("idle");
            refresh();
          },
          () => setState("failed")
        );
      }}
    >
      <Icon name="check" />
      {state === "failed" ? "সেভ হয়নি, আবার চাপুন" : label}
    </button>
  );
}
