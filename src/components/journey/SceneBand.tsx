import type { ReactNode } from "react";
import { SCENES } from "./scenes";

/** One place of the road as a still band: words on the left of its sky, the place on the right (below, on a narrow page). */
export function SceneBand({ level, children }: { level: number; children: ReactNode }) {
  const Scene = SCENES[level];
  return (
    <div data-l={level} className="sky relative overflow-hidden lg:min-h-48">
      <div className="relative z-10 px-4 pt-4 sm:px-6 sm:pt-5 lg:max-w-[38%] lg:pb-12">{children}</div>
      <svg viewBox="0 40 1000 236" className="mt-3 block w-full overflow-visible lg:absolute lg:right-0 lg:bottom-0 lg:mt-0 lg:w-[62%]" aria-hidden>
        <path d="M-1000 240V226q90-16 200 0t220-4 220 4 200-4 160 4V240z" fill="#57bb7f" />
        <Scene />
        <path d="M-1000 240H1000V276H-1000Z" fill="#4a5078" />
        <path d="M-1000 258H1000" stroke="#ffe08a" strokeWidth="2.500" strokeDasharray="26 22" />
      </svg>
    </div>
  );
}
