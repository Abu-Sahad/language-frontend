"use client";

import { usePathname } from "next/navigation";
import { areaFor } from "@/lib/siteMap";

/** Pages that lay themselves out from edge to edge: home, and everything inside a chapter. */
const wide = (path: string) => path === "/" || path.startsWith("/chapter/");

/** The page, in the colour of the part of the site it belongs to. */
export function Main({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <main data-l={areaFor(path)?.l ?? 0} className={wide(path) ? "flex-1" : "mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6 sm:py-9 lg:px-10"}>
      {children}
    </main>
  );
}
