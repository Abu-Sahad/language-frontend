import Link from "next/link";
import type { ReactNode } from "react";
import type { Basics, Exercise } from "@/lib/types";
import { Icon } from "../Icon";
import { NextStepAfter } from "../NextStepAfter";
import { SpeakButton } from "../SpeakButton";
import { WordDrill } from "../WordDrill";
import { Examples } from "./GrammarLesson";
import { LetterGrid, SpellName } from "./Letters";
import { ClockTalk, NumberMaker } from "./NumbersTime";
import { Runner } from "./Runner";
import { Section, Spread } from "./Shell";
import { WordTable } from "./WordTable";

// The lessons before the first sentence: letters, how they sound together,
// numbers, days and time, and the first words by topic.

const Intro = ({ children }: { children: ReactNode }) => <p className="mb-9 text-xl leading-relaxed sm:text-[1.4375rem]">{children}</p>;
/** An English word inside Bangla text. */
const En = ({ children }: { children: ReactNode }) => <b className="hl">{children}</b>;

export function BasicsLesson({ slug, b }: { slug: string; b: Basics }) {
  if (slug === "alphabet") return <Alphabet b={b} />;
  if (slug === "phonics-rules") return <Phonics b={b} />;
  if (slug === "numbers") return <Numbers b={b} />;
  if (slug === "time") return <Time b={b} />;
  return <WordGroup b={b} slug={slug} />;
}

// ---------- A to Z ----------

const heard = (say: string, options: string[], ask: string, whyBn?: string): Exercise => ({ type: "listen", say, ask, options, answer: options.indexOf(say), whyBn });
const choose = (q: string, options: string[], right: string, whyBn: string): Exercise => ({ type: "choice", q, bn: "", options, answer: options.indexOf(right), whyBn });

const LETTER = "কোন অক্ষরের নাম শুনলেন?";
const LETTER_ITEMS: Exercise[] = [
  heard("B", ["P", "B", "D", "V"], LETTER, "বি। B, D, P, V চারটার নামই \"ই\" দিয়ে শেষ, তাই শুরুটা খেয়াল করুন।"),
  heard("E", ["A", "I", "E", "Y"], LETTER, "E-এর নাম ই, A-এর নাম এ, I-এর নাম আই। বাংলার সাথে মেলে না বলে এগুলোই বেশি গুলিয়ে যায়।"),
  heard("G", ["J", "G", "Z", "C"], LETTER, "G হলো জি, J হলো জে।"),
  choose("Q-এর ছোট হাতের অক্ষর কোনটা?", ["p", "g", "q", "d"], "q", "q-এর পেট বাঁ দিকে, লেজ সোজা নিচে। p-এর পেট ডান দিকে।"),
  heard("R", ["A", "R", "L", "I"], LETTER, "R-এর নাম আর।"),
  heard("W", ["V", "U", "W", "M"], LETTER, "W-এর নাম ডাবলিউ, মানে দুটো U।"),
  choose("G-এর ছোট হাতের অক্ষর কোনটা?", ["g", "j", "q", "y"], "g", "ছোট হাতের g-এর লেজ নিচে গিয়ে বাঁ দিকে বাঁকে।"),
  heard("J", ["G", "Z", "J", "K"], LETTER, "J হলো জে।"),
  choose("কোন শব্দটা d দিয়ে শুরু?", ["bag", "door", "pen"], "door", "d-এর পেট বাঁ দিকে, b-এর পেট ডান দিকে।"),
  heard("H", ["X", "S", "H", "F"], LETTER, "H-এর নাম এইচ।"),
  choose("কোনটা vowel?", ["B", "T", "U", "M"], "U", "vowel পাঁচটা: A, E, I, O, U।"),
  choose("কোন লাইনটা ঠিকভাবে লেখা?", ["my name is Rina.", "My name is rina.", "My name is Rina."], "My name is Rina.", "বাক্যের প্রথম অক্ষর আর মানুষের নাম বড় হাতের।"),
  choose("কোন লাইনটা ঠিকভাবে লেখা?", ["i live in Dhaka.", "I live in dhaka.", "I live in Dhaka."], "I live in Dhaka.", "\"আমি\" অর্থের I সবসময় বড় হাতের, জায়গার নামও তাই।"),
];

/** [letter, its name, its sound, word, Bangla]. */
const NAME_AND_SOUND = [
  ["b", "বি", "ব", "book", "বই"],
  ["m", "এম", "ম", "milk", "দুধ"],
  ["s", "এস", "স", "sun", "সূর্য"],
  ["h", "এইচ", "হ", "hand", "হাত"],
  ["w", "ডাবলিউ", "ওয়", "water", "পানি"],
];

function Alphabet({ b }: { b: Basics }) {
  return (
    <Spread
      left={
        <>
          <Intro>
            ইংরেজিতে অক্ষর মাত্র ২৬টা। প্রতিটার দুটো চেহারা, বড় হাতের আর ছোট হাতের। আর প্রতিটার একটা <span className="hl">নাম</span> আছে, একটা{" "}
            <span className="hl">ধ্বনি</span> আছে। বানান করতে লাগে নাম, পড়তে লাগে ধ্বনি।
          </Intro>
          <Section i={0} title="২৬টা অক্ষর">
            <p>যেকোনো অক্ষরে চাপ দিন। আগে অক্ষরটার নাম শুনবেন, তারপর একটা শব্দ। সাথে সাথে জোরে বলুন। রঙিন পাঁচটা হলো vowel।</p>
            <LetterGrid letters={b.alphabet} />
          </Section>
          <Section i={1} title="নাম আর ধ্বনি এক জিনিস নয়">
            <p>
              <En>b</En>-এর নাম &quot;বি&quot;। কিন্তু <En>book</En> পড়ার সময় আমরা &quot;বি-উক&quot; বলি না, বলি &quot;বুক&quot;। শব্দের ভেতরে অক্ষর তার ধ্বনিটাই দেয়, নামটা নয়।
            </p>
            <div className="thin-scrollbar overflow-x-auto">
              <table className="table-plain w-auto min-w-[min(100%,26rem)]">
                <thead>
                  <tr>
                    <th>অক্ষর</th>
                    <th>নাম</th>
                    <th>ধ্বনি</th>
                    <th>শব্দ</th>
                  </tr>
                </thead>
                <tbody>
                  {NAME_AND_SOUND.map(([l, name, sound, word, bn]) => (
                    <tr key={l}>
                      <td className="text-lg font-bold">{l}</td>
                      <td>{name}</td>
                      <td>{sound}</td>
                      <td>
                        <span className="flex items-center gap-1">
                          <b>{word}</b> <span className="text-muted">{bn}</span>
                          <SpeakButton text={word} />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              দুটো অক্ষরের ধ্বনি বদলায়। <En>c</En>-এর পরে e, i বা y থাকলে ধ্বনি হয় &quot;স&quot; (city), নইলে &quot;ক&quot; (cat)। <En>g</En>-ও কখনো &quot;জ&quot; (page), বেশির ভাগ সময়
              &quot;গ&quot; (girl)।
            </p>
          </Section>
          <Section i={2} title="পাঁচটা vowel">
            <p>
              <En>A E I O U</En> এই পাঁচটা vowel, বাংলায় যাকে স্বরবর্ণ বলি। বাকি ২১টা consonant। প্রায় সব ইংরেজি শব্দেই অন্তত একটা vowel থাকে। যেখানে থাকে না, সেখানে y তার কাজটা করে: my,
              sky।
            </p>
            <p className="rounded-xl bg-soft px-4 py-3">এই ভাগটা মনে রাখুন। কোথায় a বসবে আর কোথায় an, সেটা ঠিক হয় পরের শব্দটা vowel-এর ধ্বনি দিয়ে শুরু কি না তা দেখে।</p>
          </Section>
          <Section i={3} title="বড় হাতের অক্ষর কোথায় বসে">
            <p>তিন জায়গায় সবসময় বড় হাতের অক্ষর লাগে: বাক্যের একদম শুরুতে, মানুষ আর জায়গার নামে, আর &quot;আমি&quot; অর্থের I-তে।</p>
            <Examples
              rows={[
                ["*M*y name is *R*ina.", "আমার নাম রিনা।"],
                ["*I* live in *D*haka.", "আমি ঢাকায় থাকি।"],
                ["*T*his is my book.", "এটা আমার বই।"],
              ]}
            />
          </Section>
          <Section i={4} title="যেগুলো দেখতে এক রকম">
            <p>
              <En>b</En> আর <En>d</En> প্রায়ই উল্টে যায়। <En>bed</En> শব্দটা মনে রাখুন: খাটের দুই মাথায় দুটো খুঁটি, মাঝখানে তোশক। বাঁ দিকের খুঁটিটা b, ডান দিকেরটা d।
            </p>
            <p>
              <En>p</En>-এর পেট ডানে, <En>q</En>-এর পেট বাঁয়ে। <En>n</En>-এর একটা কুঁজ, <En>m</En>-এর দুটো। <En>u</En> গোল, <En>v</En>-এর নিচটা সুচালো।
            </p>
          </Section>
          <Section i={5} title="নিজের নাম বানান করুন">
            <p>ফোনে বা অফিসে নাম বললে প্রায়ই শুনবেন: How do you spell it? মানে, বানানটা কী? তখন অক্ষরগুলোর নাম একটা একটা করে বলতে হয়।</p>
            <SpellName letters={b.alphabet} />
          </Section>
        </>
      }
      right={
        <Runner
          kind="basics"
          slug="alphabet"
          items={LETTER_ITEMS}
          intro="অক্ষরগুলো একবার শুনে নিয়ে শুরু করুন। প্রশ্ন শোনার জন্য ফোন বা কম্পিউটারের শব্দ চালু রাখুন।"
          after={<NextStepAfter kind="basics" slug="alphabet" />}
        />
      }
    />
  );
}

// ---------- Letters together ----------

const WORD = "কোন শব্দটা শুনলেন?";
const PHONICS_ITEMS: Exercise[] = [
  heard("ship", ["sip", "ship", "chip"], WORD, "sh মানে \"শ\": ship হলো জাহাজ।"),
  heard("chair", ["chair", "share", "hair"], WORD, "ch মানে \"চ\": chair হলো চেয়ার।"),
  heard("three", ["tree", "free", "three"], WORD, "th বলতে জিভের ডগা দুই দাঁতের মাঝে আসে: three হলো তিন, tree হলো গাছ।"),
  choose("phone-এর ph কোন অক্ষরের মতো শোনায়?", ["p", "h", "f"], "f", "ph আর f-এর ধ্বনি এক।"),
  heard("sheep", ["ship", "sheep", "shop"], WORD, "ee লম্বা \"ঈ\": sheep হলো ভেড়া। ship-এর ই ছোট।"),
  heard("cape", ["cap", "cape", "cup"], WORD, "শেষের e চুপ থাকে, কিন্তু a-কে লম্বা করে: ক্যাপ নয়, কেইপ।"),
  heard("kit", ["kite", "kit", "cat"], WORD, "শেষে e নেই, তাই i ছোট: কিট।"),
  choose("কোন শব্দের শেষের e বলা হয় না?", ["he", "name", "she"], "name", "name: নেইম। he আর she ছোট শব্দ, এগুলোতে e-টাই স্বরধ্বনি।"),
  heard("hope", ["hop", "hot", "hope"], WORD, "o_e মানে লম্বা \"ও\": হোপ।"),
  choose("knife পড়তে কোন অক্ষরটা চুপ থাকে?", ["k", "n", "f"], "k", "শুরুতে kn থাকলে k বলা হয় না: নাইফ।"),
  heard("food", ["foot", "feet", "food"], WORD, "food-এর oo লম্বা। foot-এর oo ছোট।"),
  choose("station-এর শেষটা কেমন শোনায়?", ["টিয়ন", "শন", "চন"], "শন", "-tion সবসময় \"শন\": স্টেশন, নেশন।"),
];

/** Without the final e, with it: [short, Bangla, long, Bangla]. */
const MAGIC_E = [
  ["cap", "টুপি", "cape", "কাঁধে ঝোলানো চাদর"],
  ["hat", "হ্যাট", "hate", "ঘৃণা করা"],
  ["kit", "সরঞ্জাম", "kite", "ঘুড়ি"],
  ["hop", "এক পায়ে লাফানো", "hope", "আশা"],
  ["not", "না", "note", "ছোট চিঠি, নোট"],
];
/** [silent letter, words]. */
const SILENT = [
  ["kn", "k চুপ", ["know", "knife", "knee"]],
  ["wr", "w চুপ", ["write", "wrong"]],
  ["gh", "gh চুপ", ["night", "right", "daughter"]],
  ["lk", "l চুপ", ["walk", "talk"]],
  ["ho", "h চুপ (কয়েকটা শব্দে)", ["hour", "honest"]],
] as const;

function Patterns({ rows }: { rows: { pattern: string; soundBn: string; examples: readonly string[] }[] }) {
  return (
    <ul className="border-t-[1.5px] border-line">
      {rows.map((p) => (
        <li key={p.pattern} className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-baseline gap-x-4 gap-y-1 border-b-[1.5px] border-line py-2.5 sm:grid-cols-[7rem_11rem_minmax(0,1fr)]">
          <span className="text-2xl leading-tight font-bold">
            <span className="hl">{p.pattern}</span>
          </span>
          <span>{p.soundBn}</span>
          <span className="col-start-2 flex flex-wrap gap-x-3 sm:col-start-3">
            {p.examples.map((e) => (
              <span key={e} className="inline-flex items-center text-lg font-bold">
                {e}
                <SpeakButton text={e} className="px-1" />
              </span>
            ))}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Phonics({ b }: { b: Basics }) {
  const by = (...names: string[]) => b.phonics.filter((p) => names.includes(p.pattern));
  return (
    <Spread
      left={
        <>
          <Intro>
            ইংরেজিতে দুটো অক্ষর পাশাপাশি বসে অনেক সময় একটা নতুন ধ্বনি বানায়, যেমন s আর h মিলে <span className="hl">শ</span>। এই অল্প কয়েকটা জোড়া চিনে রাখলে নতুন শব্দ দেখেও নিজে
            পড়তে পারবেন।
          </Intro>
          <Section i={0} title="দুই অক্ষর, এক ধ্বনি">
            <p>শব্দে চাপ দিয়ে শুনুন, আর জোড়াটা কোথায় আছে খুঁজে দেখুন।</p>
            <Patterns rows={by("sh", "ch", "th", "ph")} />
          </Section>
          <Section i={1} title="দুটো vowel পাশাপাশি">
            <p>দুটো vowel একসাথে থাকলে সাধারণত একটা লম্বা ধ্বনি হয়। ছোট করে বললে অন্য শব্দ হয়ে যায়।</p>
            <Patterns rows={by("ee / ea", "oo")} />
          </Section>
          <Section i={2} title="শেষের e নিজে চুপ, কিন্তু কাজ করে">
            <p>
              শব্দের শেষের <En>e</En> সাধারণত বলা হয় না। তবে সে আগের vowel-টাকে লম্বা করে দেয়, আর তাতে শব্দটাই বদলে যায়।
            </p>
            <div className="thin-scrollbar overflow-x-auto">
              <table className="table-plain w-auto min-w-[min(100%,28rem)]">
                <thead>
                  <tr>
                    <th>e ছাড়া</th>
                    <th>e সহ</th>
                  </tr>
                </thead>
                <tbody>
                  {MAGIC_E.map(([a, aBn, e, eBn]) => (
                    <tr key={a}>
                      {[
                        [a, aBn],
                        [e, eBn],
                      ].map(([w, bn]) => (
                        <td key={w}>
                          <span className="flex items-center gap-1">
                            <b className="text-lg">{w}</b>
                            <SpeakButton text={w} className="px-1" />
                          </span>
                          <span className="text-muted">{bn}</span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
          <Section i={3} title="যা লেখা হয়, কিন্তু বলা হয় না">
            <Patterns rows={SILENT.map(([pattern, soundBn, examples]) => ({ pattern, soundBn, examples }))} />
          </Section>
          <Section i={4} title="শব্দের শেষে -tion">
            <p>
              লম্বা অনেক শব্দের শেষে <En>-tion</En> থাকে। এটা টিয়ন নয়, সবসময় &quot;শন&quot;।
            </p>
            <Patterns rows={by("-tion")} />
          </Section>
        </>
      }
      right={
        <Runner
          kind="basics"
          slug="phonics-rules"
          items={PHONICS_ITEMS}
          intro="শব্দ শুনে কোনটা বলা হলো ধরুন। দরকার হলে ধীরে শুনে নিন।"
          after={<NextStepAfter kind="basics" slug="phonics-rules" />}
        />
      }
    />
  );
}

// ---------- Numbers ----------

/** Number, English, Bangla in small squares; each is read aloud. */
function Tiles({ rows }: { rows: [string, string, string][] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-6 sm:grid-cols-3">
      {rows.map(([n, en, bn]) => (
        <li key={n} className="flex items-center gap-2 border-b-[1.5px] border-line py-1.5">
          <span className="min-w-9 text-xl font-bold text-deep">{n}</span>
          <span className="min-w-0 flex-1 leading-tight">
            <b className="block">{en}</b>
            <span className="text-sm text-muted">{bn}</span>
          </span>
          <SpeakButton text={en.replace(/\s*\(.*\)/, "")} className="-mr-2" />
        </li>
      ))}
    </ul>
  );
}

const TEEN_TY = [
  ["13", "thirteen", "30", "thirty"],
  ["14", "fourteen", "40", "forty"],
  ["15", "fifteen", "50", "fifty"],
  ["16", "sixteen", "60", "sixty"],
  ["18", "eighteen", "80", "eighty"],
];

function Numbers({ b }: { b: Basics }) {
  const of = (test: (n: number) => boolean) => b.numbers.filter((x) => test(Number(x.n.replaceAll(",", "")))).map((x): [string, string, string] => [x.n, x.en, x.bn]);
  return (
    <Spread
      left={
        <>
          <Intro>দাম, বয়স, সময়, ফোন নম্বর: রোজ সবচেয়ে বেশি যে ইংরেজি লাগে, তার একটা হলো সংখ্যা। ০ থেকে ১৯ আর দশের ঘরগুলো মুখস্থ থাকলে বাকি সব নিজেই বানাতে পারবেন।</Intro>
          <Section i={0} title="০ থেকে ১২">
            <Tiles rows={of((n) => n <= 12)} />
          </Section>
          <Section i={1} title="তেরো না ত্রিশ?">
            <p>
              ১৩ থেকে ১৯-এর শেষে <En>-teen</En>, আর ৩০, ৪০, ৫০-এর শেষে <En>-ty</En>। শুনতে প্রায় এক, দোকানে দাম বলতে এটাই সবচেয়ে বেশি গুলিয়ে যায়। কৌশল হলো জোর: thir<b>TEEN</b>-এ
              জোর শেষে, <b>THIR</b>ty-তে জোর শুরুতে।
            </p>
            <ul className="border-t-[1.5px] border-line">
              {TEEN_TY.map(([a, teen, z, ty]) => (
                <li key={a} className="grid grid-cols-2 gap-4 border-b-[1.5px] border-line py-1.5">
                  {[
                    [a, teen],
                    [z, ty],
                  ].map(([n, w]) => (
                    <span key={n} className="flex items-center gap-2">
                      <span className="w-9 text-xl font-bold text-deep">{n}</span>
                      <b>{w}</b>
                      <SpeakButton text={w} className="px-1" />
                    </span>
                  ))}
                </li>
              ))}
            </ul>
            <p>
              বাকি দুটো: <b>seventeen</b> (17) আর <b>nineteen</b> (19)। বানানে সাবধান: four, fourteen, কিন্তু <En>forty</En>, এতে u নেই।
            </p>
          </Section>
          <Section i={2} title="দশের ঘর, আর মাঝের সংখ্যা">
            <Tiles rows={of((n) => n >= 20 && n <= 100 && n % 10 === 0)} />
            <p>
              মাঝের সংখ্যা বানাতে দশের পরে এককটা বসান, মাঝে একটা ছোট দাগ: twenty-one (21), forty-seven (47), ninety-nine (99)। বাংলার মতো প্রতিটার আলাদা নাম মুখস্থ করতে হয় না।
            </p>
          </Section>
          <Section i={3} title="শ, হাজার, আর লাখ">
            <p>
              ইংরেজিতে লাখ আর কোটি নেই। এক লাখ মানে একশো হাজার, <En>one hundred thousand</En>। দশ লাখে এক <En>million</En>, আর এক কোটিতে দশ million।
            </p>
            <NumberMaker />
          </Section>
          <Section i={4} title="প্রথম, দ্বিতীয়, তৃতীয়">
            <p>তারিখ, তলা আর ক্লাস বলতে এগুলো লাগে: the first floor (দোতলা), on the fifth of March। প্রথম তিনটা আলাদা, তারপর প্রায় সবগুলোর শেষে th।</p>
            <Tiles rows={b.ordinals} />
          </Section>
          <Section i={5} title="ফোন নম্বর বলা">
            <p>
              ফোন নম্বর একটা একটা করে বলে। শূন্যকে বেশির ভাগ সময় <En>oh</En> বলে, আর একই অঙ্ক দুবার থাকলে <En>double</En>।
            </p>
            <Examples rows={[["My number is oh one seven, double five, two four six.", "আমার নম্বর ০১৭ ৫৫ ২৪৬।"]]} />
          </Section>
        </>
      }
      right={<WordDrill kind="basics" slug="numbers" words={b.drills.numbers} />}
    />
  );
}

// ---------- Days, months, the clock ----------

function Time({ b }: { b: Basics }) {
  const pairs = (rows: [string, string][]) => rows.map(([en, bn]) => ({ en, bn }));
  return (
    <Spread
      left={
        <>
          <Intro>কাল কী বার, মিটিং কয়টায়, জন্মদিন কোন মাসে: এই তিনটা প্রশ্নের উত্তর দিতে পারলে দেখা করার কথা ঠিক করা যায়।</Intro>
          <Section i={0} title="সপ্তাহের সাত দিন">
            <p>
              দিন আর মাসের নাম সবসময় বড় হাতের অক্ষরে শুরু হয়। দিনের আগে <En>on</En> বসে: on Friday।
            </p>
            <WordTable words={pairs(b.days)} />
          </Section>
          <Section i={1} title="কয়টা বাজে?">
            <p>
              ঘড়ির ডান দিকে থাকলে <En>past</En> (পেরিয়ে গেছে), বাঁ দিকে গেলে <En>to</En> (বাকি আছে)। বোতাম চেপে কাঁটা ঘোরান, শুনুন, সাথে বলুন।
            </p>
            <ClockTalk />
            <p>
              সোজা পথও আছে: ঘণ্টা আর মিনিট পরপর বললেই হয়। 7:30 হলো seven thirty, 10:15 হলো ten fifteen। সময়ের আগে <En>at</En> বসে: at seven thirty।
            </p>
          </Section>
          <Section i={2} title="বারো মাস">
            <p>
              মাসের আগে <En>in</En> বসে: in June। তারিখ থাকলে আবার on: on 5 June।
            </p>
            <WordTable words={pairs(b.months)} />
          </Section>
          <Section i={3} title="সময় নিয়ে কথা">
            <Examples rows={b.time.map(([en, bn]) => [en, bn])} />
          </Section>
        </>
      }
      right={<WordDrill kind="basics" slug="time" words={b.drills.time} />}
    />
  );
}

// ---------- First words by topic ----------

function WordGroup({ b, slug }: { b: Basics; slug: string }) {
  const g = b.groups.find((x) => x.id === slug);
  if (!g) return null;
  return (
    <Spread
      left={
        <>
          {g.introBn ? <Intro>{g.introBn}</Intro> : null}
          <Section i={0} title="শুনুন আর সাথে বলুন">
            <WordTable words={g.words.map(([en, bn, example]) => ({ en, bn, example }))} />
          </Section>
          <Section i={1} title="নিজের কথায় বসান">
            <p>{g.taskBn ?? "উপরের পাঁচটা শব্দ বেছে নিন। প্রতিটা দিয়ে নিজের ঘর, পরিবার বা কাজ নিয়ে একটা করে ছোট বাক্য জোরে বলুন।"}</p>
            <Link href="/journal" className="btn-ghost">
              <Icon name="pencil" />
              ডায়েরিতে লিখে ভুল দেখান
            </Link>
          </Section>
        </>
      }
      right={<WordDrill key={slug} kind="basics" slug={slug} words={b.drills[slug] ?? []} />}
    />
  );
}
