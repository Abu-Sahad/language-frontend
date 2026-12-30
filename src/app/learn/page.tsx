import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import { Examples, Mistakes } from "@/components/lesson/GrammarLesson";
import { PageHeader } from "@/components/PageHeader";
import { SpeakButton } from "@/components/SpeakButton";
import { getTips } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";

export const metadata: Metadata = { title: "সাধারণ ভুল, Tense চার্ট আর শেখার উপায়" };

const SECTIONS = [
  { id: "mistakes", label: "সাধারণ ভুল" },
  { id: "tenses", label: "Tense চার্ট" },
  { id: "sounds", label: "কঠিন উচ্চারণ" },
  { id: "phrases", label: "তৈরি বাক্য" },
  { id: "how", label: "কীভাবে শিখবেন" },
  { id: "faq", label: "প্রশ্ন ও উত্তর" },
];

const HEAD = "text-2xl sm:text-[1.875rem]";

export default async function LearnPage() {
  const tips = await getTips();
  return (
    <>
      <PageHeader path="/learn" title="হাতের কাছে রাখার পাতা" intro="আমরা যে ভুলগুলো সবচেয়ে বেশি করি, এক পাতায় সব tense, কঠিন উচ্চারণ, আর রোজকার কাজের তৈরি বাক্য। একবারে পড়ার জিনিস না, দরকারমতো দেখে নিন।">
        <nav className="mt-4 flex flex-wrap gap-2" aria-label="এই পাতায়">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="flag px-2.5 py-0.5 hover:brightness-95">
              {s.label}
            </a>
          ))}
        </nav>
      </PageHeader>

      <div className="space-y-14">
        <section id="mistakes" className="scroll-mt-24">
          <h2 className={HEAD}>{bn(tips.mistakes.length)}টা ভুল, যা আমরা সবাই করি</h2>
          <p className="mt-1 mb-4 text-muted">ঠিক বাক্যটা জোরে তিনবার বলুন।</p>
          <Mistakes list={tips.mistakes} columns />
        </section>

        <section id="tenses" className="scroll-mt-24">
          <h2 className={HEAD}>সব tense এক পাতায়</h2>
          <p className="mt-1 text-muted">কথা বলার জন্য এই {bn(tips.tenses.length)}টাই যথেষ্ট। প্রতিটার হ্যাঁ, না আর প্রশ্ন।</p>
          <div className="thin-scrollbar mt-3 overflow-x-auto">
            <table className="table-plain min-w-[52rem]">
              <thead>
                <tr>
                  <th>Tense</th>
                  <th>কখন</th>
                  <th>হ্যাঁ</th>
                  <th>না</th>
                  <th>প্রশ্ন</th>
                </tr>
              </thead>
              <tbody>
                {tips.tenses.map((t) => (
                  <tr key={t.name}>
                    <td>
                      <b className="block">{t.name}</b>
                      <span className="text-sm text-muted">{t.nameBn}</span>
                    </td>
                    <td>
                      {t.useBn}
                      <span className="block text-sm text-muted">{t.exampleBn}</span>
                    </td>
                    <td className="font-bold">{t.positive}</td>
                    <td className="font-bold">{t.negative}</td>
                    <td className="font-bold">{t.question}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section id="sounds" className="scroll-mt-24">
          <h2 className={HEAD}>কঠিন উচ্চারণ</h2>
          <p className="mt-1 text-muted">শুনুন, মুখ কোথায় থাকছে খেয়াল করুন, তারপর আয়নার সামনে বলুন।</p>
          <ul className="mt-4 grid gap-x-10 border-t-[1.5px] border-line md:grid-cols-2">
            {tips.pronunciation.map((p) => (
              <li key={p.sound} className="border-b-[1.5px] border-line py-3.5">
                <h3 className="text-lg">{p.sound}</h3>
                <p>{p.tipBn}</p>
                <p className="mt-1 flex flex-wrap gap-x-4">
                  {p.examples.map((e) => (
                    <span key={e} className="inline-flex items-center text-lg font-bold">
                      {e}
                      <SpeakButton text={e.replace(" / ", ", ")} slow />
                    </span>
                  ))}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section id="phrases" className="scroll-mt-24">
          <h2 className={HEAD}>তৈরি বাক্য</h2>
          <p className="mt-1 text-muted">পুরো বাক্যটাই মুখস্থ রাখুন, দরকারের সময় মনে মনে অনুবাদ করতে হবে না।</p>
          <div className="mt-4 grid gap-x-10 gap-y-8 md:grid-cols-2 xl:grid-cols-3">
            {tips.situations.map((s) => (
              <div key={s.title}>
                <h3 className="mb-2 text-lg">{s.title}</h3>
                <Examples rows={s.phrases} />
              </div>
            ))}
          </div>
        </section>

        <section id="how" className="scroll-mt-24">
          <h2 className={HEAD}>কীভাবে শিখলে মনে থাকে</h2>
          <dl className="mt-4 grid gap-x-10 border-t-[1.5px] border-line md:grid-cols-2">
            {tips.principles.map((p) => (
              <div key={p.title} className="border-b-[1.5px] border-line py-3.5">
                <dt className="text-lg leading-snug font-bold">{p.title}</dt>
                <dd className="mt-0.5">{p.bodyBn}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="faq" className="scroll-mt-24">
          <h2 className={HEAD}>প্রশ্ন ও উত্তর</h2>
          <div className="mt-4 max-w-3xl border-t-[1.5px] border-line">
            {tips.faq.map((f) => (
              <details key={f.q} className="group border-b-[1.5px] border-line">
                <summary className="flex list-none items-start justify-between gap-3 py-3 text-lg leading-snug font-bold">
                  {f.q}
                  <Icon name="plus" className="mt-0.5 transition group-open:rotate-45" />
                </summary>
                <p className="pr-8 pb-4">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
