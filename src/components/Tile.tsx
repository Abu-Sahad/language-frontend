import type { ReactNode } from "react";
import { Flower } from "./Flower";
import { Icon } from "./Icon";

/** The mark before a line of a list: a flower when it is done, dark when it is the one to do now. */
export function Tile({ done, now = false, children, className = "size-10 text-lg" }: { done: boolean; now?: boolean; children: ReactNode; className?: string }) {
  if (done)
    return (
      <Flower className={className}>
        <Icon name="check" className="size-[1.125rem]" />
      </Flower>
    );
  return (
    <span className={`grid shrink-0 place-items-center rounded-xl border-[1.5px] leading-none font-bold transition-colors ${className} ${now ? "border-ink bg-ink text-white" : "border-edge bg-white text-ink group-hover:bg-flag"}`}>{children}</span>
  );
}
