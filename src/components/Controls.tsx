"use client";

import type { ReactNode } from "react";
import { Icon } from "./Icon";

// The small controls every page shares: on/off, one of a few, play/stop.

/** On or off, with its label. */
export function Switch({ on, onChange, children }: { on: boolean; onChange: (on: boolean) => void; children: ReactNode }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-bold select-none">
      <input type="checkbox" role="switch" checked={on} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden
        className="relative h-6 w-11 shrink-0 rounded-full border-[1.5px] border-edge bg-white outline-offset-2 outline-brand transition-colors peer-checked:bg-ink peer-focus-visible:outline-[2.5px] after:absolute after:top-[3px] after:left-[3px] after:size-[15px] after:rounded-full after:bg-ink after:transition-transform peer-checked:after:translate-x-5 peer-checked:after:bg-white"
      />
      {children}
    </label>
  );
}

/** One of a few. */
export function Choices<T extends string | number>({ value, options, onChange, label }: { value: T; options: { id: T; label: ReactNode }[]; onChange: (id: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex max-w-full overflow-x-auto rounded-xl border-[1.5px] border-edge bg-white no-scrollbar">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={o.id === value}
          onClick={() => onChange(o.id)}
          className={`border-line px-3.5 pt-1 pb-1.5 text-sm font-bold whitespace-nowrap transition-colors not-first:border-l-[1.5px] ${o.id === value ? "bg-ink text-white" : "hover:bg-soft"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Starts and stops a reading voice. */
export function PlayButton({ playing, onClick, children, quiet = false }: { playing: boolean; onClick: () => void; children: ReactNode; quiet?: boolean }) {
  return (
    <button type="button" className={quiet ? "btn-ghost" : "btn-primary"} onClick={onClick} aria-pressed={playing}>
      <Icon name={playing ? "stop" : "play"} />
      {playing ? "থামান" : children}
    </button>
  );
}

/** Three bars that move while a voice speaks. */
export function Waves({ className = "h-4" }: { className?: string }) {
  return (
    <span aria-hidden className={`waves inline-flex items-end gap-[3px] ${className}`}>
      <i />
      <i />
      <i />
    </span>
  );
}
