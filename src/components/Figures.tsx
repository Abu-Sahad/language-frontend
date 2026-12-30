import Link from "next/link";
import type { ReactNode } from "react";

export type Figure = { label: string; value: ReactNode; sub?: ReactNode; href?: string; title?: string };

/** Numbers side by side between two lines, each with its name. */
export function Figures({ items, label, cols = "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6" }: { items: Figure[]; label: string; cols?: string }) {
  return (
    <ul aria-label={label} className={`grid gap-[1.5px] border-y-[1.5px] border-line bg-line ${cols}`}>
      {items.map((f) => (
        <li key={f.label} className="bg-white px-3.5 py-3" title={f.title}>
          <p className="text-sm text-muted">{f.label}</p>
          <p className="text-2xl leading-tight font-bold">
            {f.href ? (
              <Link href={f.href} className="hover:underline">
                {f.value}
              </Link>
            ) : (
              f.value
            )}
          </p>
          {f.sub ? <p className="text-sm leading-snug text-muted">{f.sub}</p> : null}
        </li>
      ))}
    </ul>
  );
}
