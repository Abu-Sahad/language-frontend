"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { askTeacher, type AskAnswer } from "@/lib/api";
import { SpeakButton } from "./SpeakButton";
import { useListen } from "@/lib/listen";
import { MicLevel } from "./AiPronounce";
import { useLearner } from "./LearnerProvider";

// "Ask the teacher": from any page, ask a question in Bangla or English
// (grammar, a word, how to say something, how to study) and get a short
// Bangla answer with examples. Text selected on the page goes along with it.

type Turn = { q: string; selection: string | null; a: AskAnswer | null; error?: string };

const EXAMPLES = [
  "has আর have-এর পার্থক্য কী?",
  "“আমি অফিসে দেরি করে পৌঁছেছি” ইংরেজিতে কীভাবে বলব?",
  "past tense কখন ব্যবহার করব?",
  "রোজ কীভাবে পড়লে তাড়াতাড়ি শিখব?",
];
const OPEN_EVENT = "english45:ask";

/** Opens the panel from elsewhere (e.g. the search box), optionally with a question. */
export function openAskTeacher(question?: string) {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: question ?? "" }));
}

export function AskButton() {
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [selection, setSelection] = useState<string | null>(null);

  const show = useCallback((question?: string) => {
    const picked = window.getSelection?.()?.toString().replace(/\s+/g, " ").trim() ?? "";
    setSelection(picked.length > 1 && picked.length <= 400 ? picked : null);
    if (question) setDraft(question);
    setOpen(true);
  }, []);

  useEffect(() => {
    const onOpen = (e: Event) => show((e as CustomEvent<string>).detail || undefined);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, [show]);

  return (
    <>
      <button
        type="button"
        // Keep the page's text selection: read it before the click moves focus.
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => show()}
        className="flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-line bg-white px-2 text-sm text-muted transition hover:border-brand hover:text-brand"
        aria-label="শিক্ষককে প্রশ্ন করুন"
        title="শিক্ষককে প্রশ্ন করুন (বাংলায়ও)"
      >
        <span aria-hidden>🙋</span>
        <span className="hidden lg:inline">প্রশ্ন</span>
      </button>
      {/* In <body>: the nav's backdrop blur would otherwise trap a fixed overlay inside it. */}
      {open ? createPortal(
        <AskPanel
          turns={turns}
          setTurns={setTurns}
          draft={draft}
          setDraft={setDraft}
          selection={selection}
          clearSelection={() => setSelection(null)}
          onClose={() => setOpen(false)}
        />,
        document.body
      ) : null}
    </>
  );
}

function AskPanel(props: {
  turns: Turn[];
  setTurns: React.Dispatch<React.SetStateAction<Turn[]>>;
  draft: string;
  setDraft: (s: string) => void;
  selection: string | null;
  clearSelection: () => void;
  onClose: () => void;
}) {
  const { turns, setTurns, draft, setDraft, selection, onClose } = props;
  const [busy, setBusy] = useState(false);
  const { user } = useLearner();
  const mic = useListen({ userId: user?.id, src: "ask" });
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns.length, busy]);

  async function ask(raw: string) {
    const q = raw.trim();
    if (!q || busy) return;
    const sel = selection;
    setDraft("");
    props.clearSelection();
    setBusy(true);
    const history = turns.flatMap((t) => (t.a ? [{ role: "user" as const, text: t.q }, { role: "bot" as const, text: t.a.answer }] : []));
    setTurns((prev) => [...prev, { q, selection: sel, a: null }]);
    try {
      const a = await askTeacher({ question: q, page: document.title, selection: sel ?? undefined, history });
      setTurns((prev) => prev.map((t, i) => (i === prev.length - 1 ? { ...t, a } : t)));
    } catch (e) {
      setTurns((prev) => prev.map((t, i) => (i === prev.length - 1 ? { ...t, error: (e as Error).message } : t)));
    } finally {
      setBusy(false);
    }
  }

  function listen() {
    if (mic.listening) return mic.stop();
    mic.start({ lang: "bn", onText: setDraft });
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/30 backdrop-blur-[2px]" onMouseDown={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="শিক্ষককে প্রশ্ন করুন"
        className="flex h-full w-full max-w-md animate-rise flex-col bg-white shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header className="flex items-center gap-3 border-b border-line px-4 py-3">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-brand-soft text-xl" aria-hidden>
            👩‍🏫
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-bold">শিক্ষককে জিজ্ঞেস করুন</p>
            <p className="bn truncate text-xs text-muted">বাংলায় বা ইংরেজিতে, যা খুশি: grammar, শব্দ, কীভাবে বলব…</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-md border border-line px-2 py-0.5 text-sm text-muted hover:text-ink" aria-label="বন্ধ">
            ✕
          </button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {!turns.length ? (
            <div>
              <p className="bn text-sm text-muted">যেমন জিজ্ঞেস করতে পারেন:</p>
              <div className="mt-2 flex flex-col gap-2">
                {EXAMPLES.map((x) => (
                  <button key={x} type="button" onClick={() => void ask(x)} className="bn rounded-xl bg-paper px-3 py-2 text-left text-sm hover:bg-brand-soft hover:text-brand">
                    {x}
                  </button>
                ))}
              </div>
              <p className="bn mt-4 text-xs text-muted">টিপস: পেজের কোনো লেখা সিলেক্ট করে 🙋 চাপলে ঐ লেখাটা নিয়েই প্রশ্ন করতে পারবেন।</p>
            </div>
          ) : null}
          {turns.map((t, i) => (
            <div key={i} className="space-y-2">
              <div className="ml-8 rounded-2xl rounded-tr-sm bg-brand px-3 py-2 text-white">
                {t.selection ? <p className="mb-1 rounded-lg bg-white/15 px-2 py-1 text-xs">“{t.selection}”</p> : null}
                <p className="bn">{t.q}</p>
              </div>
              {t.error ? (
                <p className="bn rounded-2xl bg-bad-soft px-3 py-2 text-sm text-bad">{t.error}</p>
              ) : t.a ? (
                <div className="mr-4 rounded-2xl rounded-tl-sm bg-paper px-3 py-2.5">
                  <p className="bn whitespace-pre-line">{t.a.answer}</p>
                  {t.a.examples.length ? (
                    <ul className="mt-2 space-y-1.5">
                      {t.a.examples.map((x) => (
                        <li key={x.en} className="flex items-start gap-2 rounded-xl bg-white px-2.5 py-1.5">
                          <span className="min-w-0 flex-1">
                            <span className="block font-semibold">{x.en}</span>
                            <span className="bn block text-sm text-muted">{x.bn}</span>
                          </span>
                          <SpeakButton text={x.en} />
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {i === turns.length - 1 && t.a.followUps.length ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {t.a.followUps.map((f) => (
                        <button key={f} type="button" onClick={() => void ask(f)} className="bn chip bg-white text-xs hover:text-brand">
                          {f}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : (
                <p className="text-2xl tracking-widest text-muted" aria-label="ভাবছেন">
                  • • •
                </p>
              )}
            </div>
          ))}
          <div ref={endRef} />
        </div>

        <form
          className="border-t border-line p-3"
          onSubmit={(e) => {
            e.preventDefault();
            void ask(draft);
          }}
        >
          {selection ? (
            <p className="mb-2 flex items-center gap-2 rounded-lg bg-brand-soft px-2 py-1 text-xs">
              <span className="min-w-0 flex-1 truncate">নির্বাচিত লেখা: “{selection}”</span>
              <button type="button" onClick={props.clearSelection} aria-label="বাদ দিন" className="text-muted hover:text-ink">
                ✕
              </button>
            </p>
          ) : null}
          {mic.error ? <p className="bn mb-2 text-xs text-bad">{mic.error}</p> : null}
          <div className="flex items-end gap-2">
            <textarea
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void ask(draft);
                }
              }}
              rows={2}
              maxLength={500}
              placeholder="আপনার প্রশ্ন লিখুন…"
              className="bn min-w-0 flex-1 resize-none rounded-xl border border-line px-3 py-2 outline-none focus:border-brand"
            />
            {mic.mode ? (
              <button
                type="button"
                onClick={listen}
                disabled={mic.busy}
                className={`btn-ghost px-3 ${mic.listening ? "text-bad" : ""}`}
                aria-label={mic.listening ? "বলা শেষ" : "বাংলায় বলুন"}
                title={mic.listening ? "বলা শেষ হলে চাপুন" : "বাংলায় বলুন"}
              >
                {mic.busy ? "…" : mic.listening ? <MicLevel level={mic.mode === "ai" ? mic.level : 0.6} /> : "🎤"}
              </button>
            ) : null}
            <button type="submit" className="btn-primary px-3" disabled={!draft.trim() || busy}>
              ➤
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
