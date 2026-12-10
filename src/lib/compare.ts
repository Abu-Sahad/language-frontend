/** Lower-cases, unifies apostrophes and drops punctuation: "Don’t go!" -> ["don't", "go"]. */
export function words(s: string) {
  return s
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[^a-z0-9' ]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

export type Mark = { word: string; ok: boolean };

/**
 * Marks each expected word as found or missed, in order (longest common
 * subsequence), so a repeated or misplaced word is not counted twice.
 */
export function compareWords(expected: string, actual: string) {
  const want = words(expected);
  const got = words(actual);
  const lcs = Array.from({ length: want.length + 1 }, () => new Array<number>(got.length + 1).fill(0));
  for (let i = want.length - 1; i >= 0; i--) {
    for (let j = got.length - 1; j >= 0; j--) {
      lcs[i][j] = want[i] === got[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  const marks: Mark[] = [];
  let i = 0;
  let j = 0;
  while (i < want.length) {
    if (j < got.length && want[i] === got[j]) {
      marks.push({ word: want[i], ok: true });
      i++;
      j++;
    } else if (j < got.length && lcs[i][j + 1] >= lcs[i + 1][j]) {
      j++; // extra word typed or heard
    } else {
      marks.push({ word: want[i], ok: false });
      i++;
    }
  }
  const right = marks.filter((m) => m.ok).length;
  const extra = Math.max(0, got.length - right);
  // Extra words lower the score a little, so typing everything twice doesn't pass.
  const score = want.length ? Math.max(0, Math.round(((right - extra * 0.5) / want.length) * 100)) : 0;
  return { marks, score };
}
