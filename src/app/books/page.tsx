import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { StarterBookUnits } from "@/components/StarterBookUnits";
import { getReferences, getStarterBooks } from "@/lib/api";
import type { Reference } from "@/lib/types";

export const metadata: Metadata = {
  title: "বই ধরে পড়ুন",
  description: "Essential Grammar in Use, English Vocabulary in Use আর English Pronunciation in Use-এর কোন Unit এই সাইটের কোন পাঠে।",
};

const bn = (n: number) => n.toLocaleString("bn-BD");

const how = [
  ["ক্রম ঠিক করুন অধ্যায় ধরে", "যে অধ্যায়ে আছেন, তার একদম নিচে লেখা আছে কোন বইয়ের কোন Unit সেখানে পড়ে। তিনটা বই একসাথে এগোবে।"],
  ["আগে এখানে বুঝুন, তারপর বইয়ে লিখুন", "পাঠটা বাংলায় পড়ে ছোট যাচাইটা দিন। তারপর বইয়ের ওই Unit-এর exercise খাতায় করুন।"],
  ["উচ্চারণের Unit মুখে করুন", "বইয়ের অডিও শুনে থামিয়ে থামিয়ে জোরে বলুন, তারপর এখানে mic দিয়ে মিলিয়ে নিন।"],
  ["ভুলটা দিয়ে নিজের বাক্য বানান", "যে নিয়মে ভুল হলো, সেটা দিয়ে নিজের জীবনের একটা বাক্য ডায়েরিতে লিখুন।"],
] as const;

export default async function BooksPage() {
  const [starters, refs] = await Promise.all([getStarterBooks(), getReferences().catch((): Reference[] => [])]);
  const starterIds = new Set(starters.map((b) => b.id));
  const next = refs.filter((r) => r.kind === "syllabus" && !starterIds.has(r.id));
  const further = refs.filter((r) => r.kind === "further");

  return (
    <div className="space-y-10">
      <PageHeader
        path="/books"
        icon="📗"
        title="বই ধরে পড়ুন"
        intro="শুরুর জন্য তিনটা বই যথেষ্ট: একটা grammar-এর, একটা শব্দের, একটা উচ্চারণের। কোন Unit এই সাইটের কোন পাঠে, নিচে মিলিয়ে দেওয়া। হাতে বই না থাকলেও চলবে, কারণ প্রতিটা Unit-এর বিষয় এখানেও শেখানো আছে।"
      />

      <section aria-labelledby="how">
        <h2 id="how" className="text-2xl font-bold">
          বই আর সাইট একসাথে
        </h2>
        <ol className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2">
          {how.map(([title, body], i) => (
            <li key={title} className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand font-bold text-white">{bn(i + 1)}</span>
              <span>
                <b className="block">{title}</b>
                <span className="bn text-muted">{body}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="starters">
        <h2 id="starters" className="text-2xl font-bold">
          শুরুর তিনটা বই
        </h2>
        <p className="bn mt-1 text-muted">বইয়ের নামে চাপ দিলে সব Unit দেখা যাবে। শেষ করা পাঠে ✓ পড়বে।</p>
        <div className="mt-4 space-y-4">
          {starters.map((b) => (
            <StarterBookUnits key={b.id} book={b} />
          ))}
        </div>
      </section>

      {next.length ? (
        <section aria-labelledby="next">
          <h2 id="next" className="text-2xl font-bold">
            আরও যেসব বই ধরে সাজানো
          </h2>
          <p className="bn mt-1 max-w-3xl text-muted">
            কোন বিষয়ের পরে কোনটা আসবে, তা ঠিক করতে এই বইগুলোর সূচিপত্রও মেলানো হয়েছে। পাশে লেখা অধ্যায়গুলোর মধ্যে কোনটার কোন Unit, তা অধ্যায়ের নিচে আছে।
          </p>
          <BookList books={next} />
        </section>
      ) : null}

      {further.length ? (
        <section aria-labelledby="further">
          <h2 id="further" className="text-2xl font-bold">
            সাথে পড়তে পারেন
          </h2>
          <BookList books={further} />
        </section>
      ) : null}

      <p className="bn max-w-3xl rounded-xl bg-paper p-4 text-sm text-muted">
        বইগুলো এই সাইটে নেই; দোকান বা লাইব্রেরি থেকে নিতে হবে। এখানকার ব্যাখ্যা, উদাহরণ আর প্রশ্ন আমাদের নিজের লেখা, আর লেখক বা প্রকাশকদের সাথে এই সাইটের কোনো সম্পর্ক নেই।{" "}
        <Link href="/levels" className="font-semibold text-brand underline">
          সূচিপত্রে ফিরে যান
        </Link>
      </p>
    </div>
  );
}

function BookList({ books }: { books: Reference[] }) {
  return (
    <ul className="mt-4 grid gap-x-8 sm:grid-cols-2">
      {books.map((r) => (
        <li key={r.id} className="border-t border-line py-3">
          <p className="font-semibold">{r.title}</p>
          <p className="text-sm text-muted">
            {r.by}
            {r.bd ? " · বাংলাদেশ" : ""}
            {r.chapters ? ` · অধ্যায় ${bn(r.chapters[0])}–${bn(r.chapters[1])}` : ""}
          </p>
          <p className="bn text-sm">{r.whyBn}</p>
        </li>
      ))}
    </ul>
  );
}
