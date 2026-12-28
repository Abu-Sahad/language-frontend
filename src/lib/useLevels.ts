"use client";

import { useEffect, useState } from "react";
import { getLevels } from "./api";
import type { Level } from "./types";

let cache: Promise<Level[]> | null = null;
function loadLevels() {
  cache ??= getLevels().catch((e: unknown) => {
    cache = null;
    throw e;
  });
  return cache;
}

/** The course contents (levels and their chapters), loaded once per visit; null until they arrive. */
export function useLevels() {
  const [levels, setLevels] = useState<Level[] | null>(null);
  useEffect(() => {
    let live = true;
    loadLevels().then(
      (l) => {
        if (live) setLevels(l);
      },
      () => {}
    );
    return () => {
      live = false;
    };
  }, []);
  return levels;
}
