import { bnNum as bn } from "@/lib/bn";
import { Icon } from "./Icon";
import { Options, QuestionLine, Sheet } from "./Sheet";

/** A question of a level test: answered once, and nothing is said about it until the end. */
export function TestQuestion({ q, options, onPick }: { q: string; options: string[]; onPick: (i: number) => void }) {
  return (
    <div className="animate-slide">
      <Sheet>
        <QuestionLine q={q} />
      </Sheet>
      <Options options={options} right={-1} picked={null} onPick={onPick} className="grid gap-2 sm:grid-cols-2" />
      <button type="button" onClick={() => onPick(-1)} className="mt-4 font-bold text-muted underline underline-offset-4 hover:text-ink">
        জানি না
      </button>
    </div>
  );
}

/** After the test: every question with the right answer, and the learner's own where it wasn't. */
export function TestReview({ rows }: { rows: { q: string; options: string[]; answer: number; choice: number; level?: string }[] }) {
  return (
    <details className="group">
      <summary className="flex w-fit list-none items-center gap-2 text-lg font-bold">
        <Icon name="down" className="transition group-open:rotate-180" />
        {bn(rows.length)}টা উত্তর মিলিয়ে দেখুন
      </summary>
      <ol className="mt-3 border-t-[1.5px] border-line">
        {rows.map((r, i) => {
          const ok = r.choice === r.answer;
          return (
            <li key={`${i}-${r.q}`} className="flex items-start gap-3 border-b-[1.5px] border-line py-2.5">
              <Icon name={ok ? "check" : "close"} className={`mt-1 ${ok ? "text-good" : "text-bad"}`} />
              <p className="min-w-0 flex-1">
                <span className="block text-lg leading-snug">{r.q}</span>
                <b>{r.options[r.answer]}</b>
                {ok ? null : <span className="ml-3 text-muted">{r.choice >= 0 ? <span className="line-through decoration-bad">{r.options[r.choice]}</span> : "জানি না বলেছিলেন"}</span>}
              </p>
              {r.level ? <span className="text-sm text-muted">{r.level}</span> : null}
            </li>
          );
        })}
      </ol>
    </details>
  );
}
