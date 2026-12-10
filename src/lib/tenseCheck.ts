// Checks a typed or spoken answer in the tense drill against the expected
// sentence(s). Strict about the verb (go / goes / went is the point), relaxed
// about what doesn't matter here: capitals, punctuation, contractions,
// numbers said as digits, and where the time word goes.

export type TenseJudge = "right" | "close" | "wrong";

const NUM: Record<string, string> = {
  "1": "one", "2": "two", "3": "three", "4": "four", "5": "five", "6": "six",
  "7": "seven", "8": "eight", "9": "nine", "10": "ten", "11": "eleven", "12": "twelve",
};
const ARTICLES = new Set(["a", "an", "the"]);

/** Word lists for a sentence; "he's" can be "he is" or "he has", so both. */
function variants(s: string): string[][] {
  const t = s
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/\b(\d{1,2})(?::00)?(?:\s*(?:a\.m\.|p\.m\.|am|pm)\b)?/g, (m, n: string) => NUM[n] ?? m)
    .replace(/\bo'clock\b/g, "")
    .replace(/\bwon't\b/g, "will not")
    .replace(/\bcan't\b/g, "can not")
    .replace(/\bcannot\b/g, "can not")
    .replace(/n't\b/g, " not")
    .replace(/'m\b/g, " am")
    .replace(/'re\b/g, " are")
    .replace(/'ve\b/g, " have")
    .replace(/'ll\b/g, " will")
    .replace(/'d\b/g, " would")
    .replace(/[^a-z0-9' ]+/g, " ");
  const words = (x: string) => x.split(/\s+/).filter(Boolean);
  if (!/'s\b/.test(t)) return [words(t.replace(/'/g, ""))];
  return [words(t.replace(/'s\b/g, " is").replace(/'/g, "")), words(t.replace(/'s\b/g, " has").replace(/'/g, ""))];
}

const sorted = (w: string[]) => [...w].sort().join(" ");
const noArticles = (w: string[]) => w.filter((x) => !ARTICLES.has(x));

export function judgeTense(said: string, answers: string[]): TenseJudge {
  let best: TenseJudge = "wrong";
  for (const answer of answers) {
    const [want] = variants(answer);
    const question = answer.trim().endsWith("?");
    for (const got of variants(said)) {
      // A question must start the same way (Do you… / Did she…); a statement may move the time word.
      const sameStart = !question || got[0] === want[0];
      if (got.join(" ") === want.join(" ") || (sameStart && sorted(got) === sorted(want))) return "right";
      const a = noArticles(got);
      const b = noArticles(want);
      if (sameStart && (a.join(" ") === b.join(" ") || sorted(a) === sorted(b))) best = "close";
    }
  }
  return best;
}
