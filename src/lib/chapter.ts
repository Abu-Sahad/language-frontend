import { notFound } from "next/navigation";
import { cache } from "react";
import { ApiError, getChapter } from "./api";
import type { ChapterDetail } from "./types";

/** The chapter of an address (/chapter/6 and the pages in it), once per request; anything else is "not found". */
export const loadChapter = cache(async (param: string): Promise<ChapterDetail> => {
  const n = Number(param);
  if (!Number.isInteger(n) || n < 1) notFound();
  return orNotFound(getChapter(n));
});

/** The content asked for, or the "not found" page when the server has none under that name. */
export async function orNotFound<T>(asked: Promise<T>): Promise<T> {
  try {
    return await asked;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
}
