import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { StarterBookUnits } from "@/components/StarterBookUnits";
import { getReferences, getStarterBooks } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import type { Reference } from "@/lib/types";

export const metadata: Metadata = {
  title: "বই ধরে পড়ুন",
  description: "Essential Grammar in Use, English Vocabulary in Use আর English Pronunciation in Use-এর কোন Unit এই সাইটের কোন পাঠে।",
};

const HOW: [string, string][] = [
  ["ক্রম ঠিক করুন অধ্যায় ধরে", "যে অধ্যায়ে আছেন, তার প্রথম পাতার নিচে লেখা আছে কোন বইয়ের কোন Unit সেখানে পড়ে। তিনটা বই একসাথে এগোবে।"],
  ["আগে এখানে বুঝুন, তারপর বইয়ে লিখুন", "পাঠটা বাংলায় পড়ে নিচের প্রশ্নগুলো করুন। তারপর বইয়ের ওই Unit-এর exercise খাতায়।"],
  ["উচ্চারণের Unit মুখে করুন", "বইয়ের অডিও থামিয়ে থামিয়ে জোরে বলুন, তারপর এখানে মাইকে মিলিয়ে নিন।"],
  ["ভুলটা দিয়ে নিজের বাক্য বানান", "যে নিয়মে ভুল হলো, সেটা দিয়ে নিজের জীবনের একটা বাক্য ডায়েরিতে লিখুন।"],
];

export default async function BooksPage() {
  const [starters, refs] = await Promise.all([getStarterBooks(), getReferences().catch((): Reference[] => [])]);
  const starterIds = new Set(starters.map((b) => b.id));
  const next = refs.filter((r) => r.kind === "syllabus" && !starterIds.has(r.id));
  const further = refs.filter((r) => r.kind === "further");

  return (
    <>
      <PageHeader
        path="/books"
        title="বই ধরে পড়ুন"
        intro="শুরুর জন্য তিনটা বই যথেষ্ট: একটা grammar-এর, একটা শব্দের, একটা উচ্চারণের। কোন Unit এখানে কোন পাঠে, নিচে মিলিয়ে দেওয়া। বই না থাকলেও চলবে, প্রতিটা Unit-এর বিষয় এখানেও শেখানো আছে।"
      />

      <section aria-labelledby="starters">
        <h2 id="starters" className="text-2xl">
          শুরুর তিনটা বই
        </h2>
        <p className="mt-1 text-muted">বইয়ের নামে চাপ দিলে সব Unit খুলবে। শেষ করা পাঠে টিক পড়বে।</p>
        <div className="mt-4 border-b-[1.5px] border-line">
          {starters.map((b) => (
            <StarterBookUnits key={b.id} book={b} />
          ))}
        </div>
      </section>

      <section aria-labelledby="how" className="mt-12">
        <h2 id="how" className="text-2xl">
          বই আর সাইট একসাথে চালাবেন যেভাবে
        </h2>
        <dl className="mt-4 grid gap-x-10 border-t-[1.5px] border-line sm:grid-cols-2">
          {HOW.map(([title, body]) => (
            <div key={title} className="border-b-[1.5px] border-line py-3.5">
              <dt className="text-lg leading-snug font-bold">{title}</dt>
              <dd className="mt-0.5">{body}</dd>
            </div>
          ))}
        </dl>
      </section>

      {next.length ? (
        <section aria-labelledby="next" className="mt-12">
          <h2 id="next" className="text-2xl">
            আরও যেসব বই ধরে সাজানো
          </h2>
          <p className="mt-1 max-w-3xl text-muted">কোন বিষয়ের পরে কোনটা আসবে, তা ঠিক করতে এই বইগুলোর সূচিপত্রও মেলানো হয়েছে।</p>
          <BookList books={next} />
        </section>
      ) : null}

      {further.length ? (
        <section aria-labelledby="further" className="mt-12">
          <h2 id="further" className="text-2xl">
            সাথে পড়তে পারেন
          </h2>
          <BookList books={further} />
        </section>
      ) : null}

      <p className="mt-12 max-w-3xl text-sm text-muted">
        বইগুলো এই সাইটে নেই; দোকান বা লাইব্রেরি থেকে নিতে হবে। এখানকার ব্যাখ্যা, উদাহরণ আর প্রশ্ন আমাদের নিজের লেখা। লেখক বা প্রকাশকদের সাথে এই সাইটের কোনো সম্পর্ক নেই।
      </p>
    </>
  );
}

function BookList({ books }: { books: Reference[] }) {
  return (
    <ul className="mt-4 grid gap-x-10 border-t-[1.5px] border-line sm:grid-cols-2">
      {books.map((r) => (
        <li key={r.id} className="border-b-[1.5px] border-line py-3">
          <p className="leading-snug font-bold">{r.title}</p>
          <p className="text-sm text-muted">
            {r.by}
            {r.bd ? " (বাংলাদেশ)" : ""}
            {r.chapters ? `, অধ্যায় ${bn(r.chapters[0])} থেকে ${bn(r.chapters[1])}` : ""}
          </p>
          <p className="mt-0.5">{r.whyBn}</p>
        </li>
      ))}
    </ul>
  );
}
