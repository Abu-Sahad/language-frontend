"use client";

import { useEffect, useRef, useState } from "react";
import { useStoredState } from "@/lib/useStoredState";

// Bigger or smaller text across the whole site, remembered in this browser.
// The page scales from the root font size (everything is in rem), and a tiny
// script in <head> (TEXT_SIZE_SCRIPT) applies the saved size before paint.

const SIZES = [
  { id: "sm", label: "ছোট", scale: "93.75%" },
  { id: "md", label: "স্বাভাবিক", scale: "100%" },
  { id: "lg", label: "বড়", scale: "112.5%" },
  { id: "xl", label: "আরও বড়", scale: "125%" },
] as const;
type Size = (typeof SIZES)[number]["id"];
const isSize = (v: unknown): v is Size => SIZES.some((s) => s.id === v);

/** Runs in <head> before the page shows, so a saved size never flickers. */
export const TEXT_SIZE_SCRIPT = `try{var s=JSON.parse(localStorage.getItem("english45.textSize")||"null");var m=${JSON.stringify(
  Object.fromEntries(SIZES.map((s) => [s.id, s.scale]))
)};if(m[s])document.documentElement.style.fontSize=m[s]}catch(e){}`;

export function TextSizeButton() {
  const [size, setSize] = useStoredState<Size>("textSize", "md", isSize);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.style.fontSize = SIZES.find((s) => s.id === size)?.scale ?? "100%";
  }, [size]);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="লেখার আকার"
        title="লেখার আকার বড়-ছোট করুন"
        className={`flex h-8 items-center rounded-full border px-2.5 text-sm font-bold transition ${
          open || size !== "md" ? "border-brand text-brand" : "border-line bg-white text-muted hover:border-brand hover:text-brand"
        }`}
      >
        অ<span className="text-[10px]">অ</span>
      </button>
      {open ? (
        <div role="menu" aria-label="লেখার আকার" className="absolute right-0 top-10 z-30 w-44 animate-pop rounded-xl border border-line bg-white p-1.5 shadow-lg">
          <p className="px-2 pb-1 pt-0.5 text-xs font-semibold text-muted">লেখার আকার</p>
          {SIZES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="menuitemradio"
              aria-checked={size === s.id}
              onClick={() => {
                setSize(s.id);
                setOpen(false);
              }}
              className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left ${size === s.id ? "bg-brand-soft text-brand" : "hover:bg-paper"}`}
            >
              <span className="w-6 text-center font-bold" style={{ fontSize: `${0.8 + i * 0.15}rem` }} aria-hidden>
                অ
              </span>
              <span className="flex-1">{s.label}</span>
              {size === s.id ? <span aria-hidden>✓</span> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
