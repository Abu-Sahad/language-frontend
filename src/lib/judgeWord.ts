// Checks a word or short phrase recalled from its Bangla meaning, typed or
// said. Relaxed about capitals, punctuation, a leading a / the / to, short
// forms and small spelling slips; strict about saying another word.

export type WordJudge = "right" | "close" | "wrong";

const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const BIG: [number, string][] = [[1_000_000, "million"], [1000, "thousand"], [100, "hundred"]];

/** 25 → "twenty five": a phone writes spoken numbers as digits. */
function inWords(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ` ${ONES[n % 10]}` : "");
  const [size, name] = BIG.find(([s]) => n >= s)!;
  return `${inWords(Math.floor(n / size))} ${name}${n % size ? ` ${inWords(n % size)}` : ""}`;
}

/** Lower case, long forms, digits as words, no punctuation. */
export const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/(\d),(?=\d{3})/g, "$1")
    .replace(/\d{1,9}/g, (d) => ` ${inWords(Number(d))} `)
    .replace(/\ba (hundred|thousand|million)\b/g, "one $1")
    .replace(/\bwon't\b/g, "will not")
    .replace(/\b(can't|cannot)\b/g, "can not")
    .replace(/n't\b/g, " not")
    .replace(/'m\b/g, " am")
    .replace(/'re\b/g, " are")
    .replace(/'ve\b/g, " have")
    .replace(/'ll\b/g, " will")
    .replace(/\b(he|she|it|that|what|where|there|how|who)'s\b/g, "$1 is")
    .replace(/'/g, "")
    .replace(/[^a-z]+/g, " ")
    .trim();

/** Words that sound the same: a microphone can't tell which one was meant. */
const SAME_SOUND = [
  "write right", "buy by bye", "know no", "knows nose", "knew new", "two to too", "four for", "eight ate", "one won", "see sea", "meet meat", "week weak", "hour our",
  "son sun", "flour flower", "wear where", "hear here", "pair pear", "peace piece", "break brake", "mail male", "sail sale", "plane plain", "wait weight", "whole hole",
  "road rode", "tail tale", "wood would", "blue blew", "red read", "their there", "weather whether", "steal steel", "stair stare", "night knight", "sell cell",
  "cent sent scent", "dear deer", "fair fare", "hair hare", "heel heal", "loan lone", "made maid", "main mane", "pale pail", "poor pour", "principal principle", "rain reign",
  "raise rays", "role roll", "root route", "scene seen", "some sum", "stationary stationery", "sweet suite", "toe tow", "waist waste", "way weigh", "which witch",
  "aloud allowed", "bear bare", "board bored", "cereal serial", "check cheque", "course coarse", "die dye", "great grate", "guest guessed", "kitchen kitchens",
  "passed past", "patience patients", "practice practise", "story storey", "threw through", "tire tyre",
].map((s) => new Set(s.split(" ")));
const soundsLike = (a: string, b: string) => a === b || SAME_SOUND.some((g) => g.has(a) && g.has(b));

/** Letters to add, drop, change or swap with the next one (recieve → receive is one). */
function distance(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}
/** A slip of the finger or a letter wrong, not another word: one letter in four or more, two in eight or more. */
const slip = (a: string, b: string) => b.length >= 4 && distance(a, b) <= (b.length >= 8 ? 2 : 1);

const bare = (s: string) => s.replace(/^(a|an|the|to) (?=.)/, "");
const joined = (s: string) => s.replaceAll(" ", "");
const words = (s: string) => s.split(" ").filter((w) => !/^(a|an|the)$/.test(w));

type Entry = { en: string; bn: string };

/**
 * `others`: the rest of the list the word is from. Another of its words is a
 * wrong answer however close the spelling (lose / loose), unless it means the
 * same in Bangla. `spoken`: from the microphone.
 */
export function judgeWord(answer: string, { en, bn }: Entry, others: Entry[] = [], spoken = false): WordJudge {
  const said = norm(answer);
  if (!said) return "wrong";
  const forms = (e: string) => e.split(" / ").map(norm).filter(Boolean);
  const sameWords = (x: string, y: string) => {
    const [a, b] = [x.split(" "), y.split(" ")];
    return a.length === b.length && a.every((w, i) => (spoken ? soundsLike(w, b[i]) : w === b[i]));
  };
  // "Hello / Hi" is one card with two answers, and so are two words with one meaning.
  const right = [...forms(en), ...others.filter((o) => o.bn === bn).flatMap((o) => forms(o.en))];
  if (right.some((r) => sameWords(said, r))) return "right";
  if (others.some((o) => forms(o.en).includes(said))) return "wrong";
  if (right.some((r) => sameWords(bare(said), bare(r)) || joined(said) === joined(r) || joined(bare(said)) === joined(bare(r)))) return "right";
  // Said in a short sentence: "I am hungry" for "hungry".
  if (right.some((r) => ` ${said} `.includes(` ${bare(r)} `))) return "right";
  const close = right.some((r) => {
    const [a, b] = [words(said), words(r)];
    return a.length === b.length ? a.every((w, i) => w === b[i] || slip(w, b[i])) : slip(joined(bare(said)), joined(bare(r)));
  });
  return close ? "close" : "wrong";
}

/** The example with the word hidden ("I live in _____."), or null when the word isn't in it as it is. */
export function blankOut(example: string, en: string) {
  const first = en.split(" / ")[0].trim();
  const stem = first.length > 3 && /[ey]$/.test(first) ? first.slice(0, -1) : first;
  const re = new RegExp(`\\b${stem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+")}[a-z']*`, "i");
  return re.test(example) ? example.replace(re, "_____") : null;
}

/** A stable shuffle (same order on every render), so quizzes don't jump around. */
export function seeded<T>(items: T[], seed: string): T[] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const j = h % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
