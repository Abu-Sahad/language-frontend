"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { searchSite, type SearchResult } from "@/lib/api";
import { openAskTeacher } from "./AskTeacher";
import { Icon, type IconName } from "./Icon";
import { SpeakButton } from "./SpeakButton";

// Search the whole site (lessons, pages, words, phrases) from anywhere:
// the button in the top bar, Ctrl+K, or "/" when not typing in a box.

const KINDS: Record<string, { bn: string; icon: IconName }> = {
  chapter: { bn: "অধ্যায়", icon: "chapters" },
  day: { bn: "পাঠ", icon: "talk" },
  grammar: { bn: "নিয়ম", icon: "pencil" },
  story: { bn: "গল্প", icon: "book" },
  listening: { bn: "শোনা", icon: "headphones" },
  conversation: { bn: "কথোপকথন", icon: "users" },
  sound: { bn: "উচ্চারণ", icon: "mic" },
  pack: { bn: "শব্দ", icon: "words" },
  phrases: { bn: "কাজের বাক্য", icon: "phrase" },
  chat: { bn: "চ্যাট", icon: "chat" },
  page: { bn: "পাতা", icon: "link" },
};
const EXAMPLES = ["past tense", "খাবার", "doctor", "ধন্যবাদ", "interview", "TH"];

type Item = { key: string; href: string };

export function SearchButton() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
      if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-9 shrink-0 items-center gap-2 rounded-lg px-2 text-sm transition hover:bg-paper xl:border-[1.5px] xl:border-line xl:text-muted xl:hover:border-ink xl:hover:text-ink"
        aria-label="সাইটে খুঁজুন"
        title="সাইটে খুঁজুন (Ctrl+K)"
      >
        <Icon name="search" />
        <span className="hidden pr-6 xl:inline">খুঁজুন</span>
        <kbd className="hidden text-xs xl:inline">Ctrl K</kbd>
      </button>
      {open ? createPortal(<SearchDialog onClose={() => setOpen(false)} />, document.body) : null}
    </>
  );
}

function SearchDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [result, setResult] = useState<SearchResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Ask the server a moment after typing stops.
  useEffect(() => {
    const query = q.trim();
    if (!query) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      setBusy(true);
      searchSite(query, ctrl.signal)
        .then((r) => {
          setResult(r);
          setError(null);
          setCursor(0);
        })
        .catch((e: Error) => {
          if (e.name !== "AbortError") setError(e.message);
        })
        .finally(() => setBusy(false));
    }, 180);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  const shown = q.trim() ? result : null;
  const items: Item[] = shown
    ? [
        ...shown.lessons.map((l) => ({ key: "l" + l.href + l.title, href: l.href })),
        ...shown.words.map((w) => ({ key: "w" + w.en, href: `/words?q=${encodeURIComponent(w.en)}` })),
        ...shown.phrases.map((p) => ({ key: "p" + p.en, href: p.href })),
      ]
    : [];

  function go(href: string) {
    onClose();
    router.push(href);
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "Escape") onClose();
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = items.length ? (cursor + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length : 0;
      setCursor(next);
      listRef.current?.querySelector(`[data-i="${next}"]`)?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && items[cursor]) {
      e.preventDefault();
      go(items[cursor].href);
    }
  }

  const wordsAt = shown?.lessons.length ?? 0;
  const phrasesAt = wordsAt + (shown?.words.length ?? 0);
  const row = (n: number, href: string, key: string, children: React.ReactNode) => {
    return (
      <div
        key={key}
        data-i={n}
        role="option"
        aria-selected={cursor === n}
        onMouseEnter={() => setCursor(n)}
        onClick={() => go(href)}
        className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 ${cursor === n ? "bg-brand-soft" : ""}`}
      >
        {children}
      </div>
    );
  };

  const empty = shown && !items.length;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/45 p-3 pt-[8vh]" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="সাইটে খুঁজুন"
        className="flex max-h-[80vh] w-full max-w-xl animate-rise flex-col overflow-hidden rounded-2xl border-[1.5px] border-edge bg-white"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={onKey}
      >
        <div className="flex items-center gap-2.5 border-b-[1.5px] border-line px-4 py-3">
          <Icon name="search" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="শব্দ, grammar, অধ্যায়, বাক্য… ইংরেজি বা বাংলায় লিখুন"
            className="bn min-w-0 flex-1 bg-transparent text-lg outline-none"
            role="combobox"
            aria-expanded={!!items.length}
            aria-controls="search-results"
            autoComplete="off"
          />
          {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand border-t-transparent" aria-label="খুঁজছি" /> : null}
          <button type="button" onClick={onClose} className="rounded-md border border-line px-1.5 text-xs text-muted hover:text-ink">
            Esc
          </button>
        </div>

        <div ref={listRef} id="search-results" role="listbox" className="overflow-y-auto p-2">
          {error ? <p className="bn p-3 text-bad">{error}</p> : null}
          {!shown ? (
            <div className="p-3">
              <p className="bn text-sm text-muted">যেমন খুঁজতে পারেন:</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {EXAMPLES.map((x) => (
                  <button key={x} type="button" onClick={() => setQ(x)} className="rounded-full bg-paper px-3 py-1 text-sm hover:bg-brand-soft hover:text-brand">
                    {x}
                  </button>
                ))}
              </div>
              <p className="bn mt-4 text-xs text-muted">টিপস: যেকোনো পেজ থেকে Ctrl+K বা / চাপলেই এই খোঁজার ঘর খুলবে।</p>
            </div>
          ) : null}
          {empty ? <p className="bn p-4 text-center text-muted">“{q}” দিয়ে কিছু পাওয়া যায়নি। অন্য শব্দে চেষ্টা করুন।</p> : null}

          {shown?.lessons.length ? (
            <section>
              <p className="px-3 pt-2 pb-1 text-xs font-semibold text-muted">পাঠ ও পেজ</p>
              {shown.lessons.map((l, k) =>
                row(
                  k,
                  l.href,
                  "l" + l.href + l.title,
                  <>
                    <Icon name={KINDS[l.kind]?.icon ?? "link"} className="size-5 text-muted" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{l.title}</span>
                      <span className="bn block truncate text-sm text-muted">{l.titleBn}</span>
                    </span>
                    <span className="shrink-0 text-xs text-muted">{KINDS[l.kind]?.bn ?? l.kind}</span>
                  </>
                )
              )}
            </section>
          ) : null}

          {shown?.words.length ? (
            <section>
              <p className="px-3 pt-3 pb-1 text-xs font-semibold text-muted">শব্দ</p>
              {shown.words.map((w, k) =>
                row(
                  wordsAt + k,
                  `/words?q=${encodeURIComponent(w.en)}`,
                  "w" + w.en,
                  <>
                    <span className="min-w-0 flex-1">
                      <span className="font-semibold">{w.en}</span>
                      {w.past ? <span className="text-sm text-muted"> (past: {w.past})</span> : null}
                      <span className="bn text-muted"> — {w.bn}</span>
                    </span>
                    <span onClick={(e) => e.stopPropagation()}>
                      <SpeakButton text={w.en} />
                    </span>
                  </>
                )
              )}
            </section>
          ) : null}

          {shown?.phrases.length ? (
            <section>
              <p className="px-3 pt-3 pb-1 text-xs font-semibold text-muted">দরকারি বাক্য</p>
              {shown.phrases.map((p, k) =>
                row(
                  phrasesAt + k,
                  p.href,
                  "p" + p.en,
                  <>
                    <span className="min-w-0 flex-1">
                      <span className="block">{p.en}</span>
                      <span className="bn block text-sm text-muted">
                        {p.bn} · {p.group}
                      </span>
                    </span>
                    <span onClick={(e) => e.stopPropagation()}>
                      <SpeakButton text={p.en} />
                    </span>
                  </>
                )
              )}
            </section>
          ) : null}
          {q.trim() ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                openAskTeacher(q.trim());
              }}
              className="mt-2 flex w-full items-center gap-3 border-t-[1.5px] border-line px-3 pt-3 pb-1.5 text-left hover:text-brand"
            >
              <Icon name="help" className="size-6" />
              <span className="min-w-0 flex-1">
                <span className="block font-bold">শিক্ষককে জিজ্ঞেস করুন</span>
                <span className="block truncate text-sm text-muted">“{q.trim()}” নিয়ে বাংলায় বুঝিয়ে দেবেন</span>
              </span>
            </button>
          ) : null}
        </div>
        <p className="bn hidden border-t border-line px-4 py-2 text-xs text-muted sm:block">↑↓ দিয়ে বাছুন · Enter দিয়ে খুলুন · Esc দিয়ে বন্ধ</p>
      </div>
    </div>
  );
}
