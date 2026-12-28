import type { ReactNode } from "react";
import { SpeakButton } from "./SpeakButton";

/** A word with a sentence under it, each with its own sound; `say` is what the first button reads. */
export function WordLine({ say, example, children }: { say: string; example: string; children: ReactNode }) {
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <p>{children}</p>
        <SpeakButton text={say} />
      </div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-ink/80">{example}</p>
        <SpeakButton text={example} slow />
      </div>
    </>
  );
}
