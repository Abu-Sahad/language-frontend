import Link from "next/link";
import { bnNum as bn } from "@/lib/bn";
import type { SessionStep } from "@/lib/session";
import { Bar } from "./Bar";
import { Icon } from "./Icon";
import { Tile } from "./Tile";

/** One step of the day as a line of a list: its number, or a flower once it's done. */
export function StepRow({ s, n, now, onGo }: { s: SessionStep; n: number; now: boolean; onGo?: () => void }) {
  return (
    <li className="border-b-[1.5px] border-line last:border-transparent">
      <Link
        href={s.href}
        onClick={onGo}
        aria-current={now ? "step" : undefined}
        className={`group flex items-center gap-3.5 py-3 transition-colors sm:-mx-3 sm:rounded-xl sm:px-3 ${now ? "bg-soft max-sm:-mx-4 max-sm:px-4" : "hover:bg-soft"}`}
      >
        <Tile done={s.done} now={now}>
          {bn(n)}
        </Tile>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 leading-snug font-bold">
            {s.title}
            {s.bonus ? <span className="rounded bg-paper px-1.5 text-xs text-muted">বাড়তি</span> : null}
          </span>
          <span className="flex items-start gap-1.5 text-sm leading-snug text-muted">
            <Icon name={s.icon} className="mt-0.5 size-4" />
            {s.sub}
          </span>
          {s.progress && !s.done ? <Bar value={s.progress} label={`${s.title}: ${bn(Math.round(s.progress * 100))}%`} className="mt-1.5 h-2 max-w-64" /> : null}
        </span>
        {now ? (
          <span className="btn-primary shrink-0 px-4 max-sm:size-10 max-sm:p-0">
            <span className="max-sm:sr-only">চলুন</span>
            <Icon name="arrow-right" />
          </span>
        ) : s.done ? (
          <span className="shrink-0 text-sm text-muted">শেষ</span>
        ) : (
          <span className="shrink-0 text-sm text-muted">{bn(s.minutes)} মিনিট</span>
        )}
      </Link>
    </li>
  );
}
