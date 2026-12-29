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

const SHORT: [RegExp, string][] = [
  [/\bcan't\b/g, "cannot"],
  [/\bcan not\b/g, "cannot"],
  [/\bwon't\b/g, "will not"],
  [/\bshan't\b/g, "shall not"],
  [/\blet's\b/g, "let us"],
  [/n't\b/g, " not"],
  [/\bi'm\b/g, "i am"],
  [/'re\b/g, " are"],
  [/'ve\b/g, " have"],
  [/'ll\b/g, " will"],
  // she's / it's / who's: "is" or "has"; both sides are made the same.
  [/\b(he|she|it|that|there|here|what|who|where|how)'s\b/g, "$1 is"],
  [/\b(he|she|it) has (?=(been|got|gone|had|lost|left|come|finished|started|just|already|never|\w+ed)\b)/g, "$1 is "],
  [/\b(i|you|he|she|it|we|they)'d\b/g, "$1 would"],
];
const plain = (s: string) => {
  let out = words(s).join(" ");
  for (const [from, to] of SHORT) out = out.replace(from, to);
  return out.replace(/\s+/g, " ").trim();
};
/** The same sentence, whatever its capitals, punctuation and short forms: "I'm not ready." = "i am not ready". */
export const sameSentence = (a: string, b: string) => plain(a) === plain(b);
