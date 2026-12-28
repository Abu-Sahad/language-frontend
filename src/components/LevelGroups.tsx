import type { ReactNode } from "react";
import { getLevels } from "@/lib/api";
import { CEFR, LEVEL_CHIP, LEVEL_HEAD, type Cefr } from "@/lib/cefr";
import type { Level } from "@/lib/types";

const bn = (n: number) => n.toLocaleString("bn-BD");

/** The chapters of a CEFR level ("B1" covers the course's B1− and B1). */
function chaptersOf(levels: Level[], cefr: Cefr) {
  const list = levels.filter((l) => l.code.startsWith(cefr)).flatMap((l) => l.chapters);
  return list.length ? `অধ্যায় ${bn(list[0].n)}–${bn(list.at(-1)!.n)}-এর সাথে · ` : "";
}

/** Jump links to each level section, with how many items it holds. */
export function LevelJump({ counts, id = "lv" }: { counts: Partial<Record<Cefr, number>>; id?: string }) {
  return (
    <nav aria-label="লেভেলে যান" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {CEFR.filter((l) => counts[l]).map((l) => (
        <a
          key={l}
          href={`#${id}-${l}`}
          className="flex shrink-0 items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-sm font-semibold transition hover:border-brand"
        >
          <span className={`chip ${LEVEL_CHIP[l]}`}>{l}</span>
          <span className="bn text-muted">{bn(counts[l] ?? 0)}টা</span>
        </a>
      ))}
    </nav>
  );
}

/**
 * Items split into level sections (A1 → C1), each with a heading saying who
 * it is for, and a jump bar on top. Empty levels are skipped.
 */
export async function LevelGroups<T>({
  items,
  levelOf,
  render,
  id = "lv",
  cols = "sm:grid-cols-2 lg:grid-cols-3",
}: {
  items: T[];
  levelOf: (x: T) => string | undefined;
  render: (x: T) => ReactNode;
  id?: string;
  cols?: string;
}) {
  const levels = await getLevels().catch((): Level[] => []);
  const groups = CEFR.map((l) => ({ level: l, list: items.filter((x) => (levelOf(x) ?? "B1") === l) })).filter((g) => g.list.length);
  const counts = Object.fromEntries(groups.map((g) => [g.level, g.list.length])) as Partial<Record<Cefr, number>>;

  return (
    <div className="space-y-8">
      <LevelJump counts={counts} id={id} />
      {groups.map(({ level, list }) => (
        <section key={level} id={`${id}-${level}`} aria-labelledby={`${id}-${level}-h`} className="scroll-mt-28">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-line pb-2">
            <h2 id={`${id}-${level}-h`} className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
              <span className={`chip ${LEVEL_CHIP[level]}`}>{level}</span>
              <span className="bn">{LEVEL_HEAD[level]}</span>
            </h2>
            <p className="bn text-sm text-muted">
              {chaptersOf(levels, level)}
              {bn(list.length)}টা
            </p>
          </div>
          <ul className={`mt-4 grid gap-4 ${cols}`}>{list.map(render)}</ul>
        </section>
      ))}
    </div>
  );
}
