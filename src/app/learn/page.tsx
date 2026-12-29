import type { Metadata } from "next";
import { bnNum } from "@/lib/bn";
import { SpeakButton } from "@/components/SpeakButton";
import { getTips } from "@/lib/api";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "শিখুন — টিপস, সাধারণ ভুল ও উচ্চারণ" };

const sections = [
  { id: "how", label: "কীভাবে শিখবেন" },
  { id: "mistakes", label: "সাধারণ ভুল" },
  { id: "sounds", label: "উচ্চারণ" },
  { id: "tenses", label: "Tense চার্ট" },
  { id: "phrases", label: "রেডিমেড বাক্য" },
  { id: "faq", label: "প্রশ্ন-উত্তর" },
];

export default async function LearnPage() {
  const tips = await getTips();

  return (
    <div className="space-y-12">
      <PageHeader
        path="/learn"
        title="শিখুন: যা জানলে শেখা সহজ হয়"
        intro="কীভাবে শিখলে মনে থাকে, বাঙালিরা কোন ভুলগুলো সবচেয়ে বেশি করে, কঠিন উচ্চারণ, tense-এর এক পাতার চার্ট আর রোজকার কাজে লাগার মতো বাক্য।"
      >
        <nav className="mt-5 flex flex-wrap gap-2" aria-label="এই পাতায়">
          {sections.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="chip border border-line bg-white text-ink hover:border-brand hover:text-brand">
              {s.label}
            </a>
          ))}
        </nav>
      </PageHeader>

      <section id="how" className="scroll-mt-20">
        <h2 className="text-2xl font-bold">কীভাবে শিখলে মনে থাকে</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tips.principles.map((p) => (
            <div key={p.title} className="card">
              <p className="text-3xl" aria-hidden>
                {p.icon}
              </p>
              <h3 className="mt-2 text-lg font-semibold">{p.title}</h3>
              <p className="text-sm text-brand">{p.en}</p>
              <p className="bn mt-2 text-muted">{p.bodyBn}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="mistakes" className="scroll-mt-20">
        <h2 className="text-2xl font-bold">বাঙালিদের সবচেয়ে সাধারণ {bnNum(tips.mistakes.length)}টা ভুল</h2>
        <p className="bn mt-1 text-muted">বাম পাশেরটা ভুল, ডান পাশেরটা সঠিক। সঠিক বাক্যটা শুনে ৩ বার জোরে বলুন।</p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {tips.mistakes.map((m) => (
            <div key={m.wrong} className="card p-4 sm:p-5">
              <p className="text-bad line-through decoration-2">✗ {m.wrong}</p>
              <div className="mt-1 flex items-start justify-between gap-2">
                <p className="text-lg font-semibold text-good">✓ {m.right}</p>
                <SpeakButton text={m.right.split(" / ")[0]} />
              </div>
              <p className="bn mt-1 text-sm text-muted">{m.whyBn}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="sounds" className="scroll-mt-20">
        <h2 className="text-2xl font-bold">কঠিন উচ্চারণ</h2>
        <p className="bn mt-1 text-muted">প্রতিটা উদাহরণ শুনুন, মুখের অবস্থান খেয়াল করে আয়নার সামনে বলুন।</p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {tips.pronunciation.map((p) => (
            <div key={p.sound} className="card">
              <h3 className="text-lg font-semibold">{p.sound}</h3>
              <p className="bn mt-1 text-muted">{p.tipBn}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {p.examples.map((e) => (
                  <span key={e} className="inline-flex items-center rounded-xl bg-paper pl-3 font-semibold">
                    {e}
                    <SpeakButton text={e.replace(" / ", ", ")} slow />
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="tenses" className="scroll-mt-20">
        <h2 className="text-2xl font-bold">Tense চার্ট — এক পাতায়</h2>
        <p className="bn mt-1 text-muted">কথা বলার জন্য এই ৬টাই যথেষ্ট। প্রতিটার হ্যাঁ, না আর প্রশ্ন — তিন রূপ।</p>
        <div className="card mt-4 overflow-x-auto p-0 sm:p-0">
          <table className="table-plain min-w-[760px]">
            <thead>
              <tr>
                <th>Tense</th>
                <th>কখন</th>
                <th className="text-good">হ্যাঁ (+)</th>
                <th className="text-bad">না (−)</th>
                <th className="text-brand">প্রশ্ন (?)</th>
              </tr>
            </thead>
            <tbody>
              {tips.tenses.map((t) => (
                <tr key={t.name}>
                  <td>
                    <p className="font-semibold">{t.name}</p>
                    <p className="bn text-sm text-muted">{t.nameBn}</p>
                  </td>
                  <td className="bn">
                    {t.useBn}
                    <p className="text-sm text-muted">{t.exampleBn}</p>
                  </td>
                  <td className="font-medium">{t.positive}</td>
                  <td className="font-medium">{t.negative}</td>
                  <td className="font-medium">{t.question}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="phrases" className="scroll-mt-20">
        <h2 className="text-2xl font-bold">রোজকার কাজে রেডিমেড বাক্য</h2>
        <p className="bn mt-1 text-muted">পুরো বাক্যটা একসাথে মুখস্থ করুন — দরকারের সময় অনুবাদ করতে হবে না।</p>
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {tips.situations.map((s) => (
            <div key={s.title} className="card">
              <h3 className="text-lg font-semibold">
                <span aria-hidden>{s.icon}</span> {s.title}
              </h3>
              <ul className="mt-3 divide-y divide-line">
                {s.phrases.map(([en, bn]) => (
                  <li key={en} className="flex items-start justify-between gap-2 py-2">
                    <div>
                      <p className="font-medium">{en}</p>
                      <p className="bn text-sm text-muted">{bn}</p>
                    </div>
                    <SpeakButton text={en} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section id="faq" className="scroll-mt-20">
        <h2 className="text-2xl font-bold">প্রশ্ন ও উত্তর</h2>
        <div className="mt-4 grid gap-3">
          {tips.faq.map((f) => (
            <details key={f.q} className="card reveal group p-0 sm:p-0">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 font-semibold">
                {f.q}
                <span className="text-xl text-brand transition group-open:rotate-45" aria-hidden>
                  +
                </span>
              </summary>
              <p className="bn px-5 pb-5 text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
