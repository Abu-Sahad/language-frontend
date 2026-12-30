import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Examples } from "@/components/lesson/GrammarLesson";
import { WordTable } from "@/components/lesson/WordTable";
import { PageHeader } from "@/components/PageHeader";
import { SpeakButton } from "@/components/SpeakButton";
import { getStarter } from "@/lib/api";

export const metadata: Metadata = { title: "জরুরি ১০০ verb আর শুরুর সবকিছু" };

const SECTIONS = [
  ["golden-rule", "বাক্যের গঠন"],
  ["pronouns", "Pronoun"],
  ["be-have-do", "be, have, do"],
  ["questions", "প্রশ্নের শব্দ"],
  ["formulas", "আটটা ছাঁচ"],
  ["verbs", "১০০ verb"],
  ["glue", "ছোট জরুরি শব্দ"],
];

export default async function StarterPage() {
  const s = await getStarter();
  return (
    <>
      <PageHeader path="/starter" title="শুরুর সবকিছু এক জায়গায়" intro="শুরুর অধ্যায়গুলোতে যা বারবার লাগে: pronoun, be / have / do, প্রশ্নের শব্দ আর সবচেয়ে জরুরি ১০০টা verb। verb রোজ দশটা করে শিখুন।">
        <nav className="mt-4 flex flex-wrap gap-2" aria-label="এই পাতায়">
          {SECTIONS.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="flag px-2.5 py-0.5 hover:brightness-95">
              {label}
            </a>
          ))}
        </nav>
      </PageHeader>

      <div className="space-y-14">
        <Part id="golden-rule" title="ইংরেজি বাক্য কীভাবে সাজে">
          <div className="grid gap-px overflow-hidden rounded-xl border-[1.5px] border-ink bg-ink sm:grid-cols-2">
            <div className="bg-white px-4 py-3.5">
              <p className="text-xl font-bold">{s.goldenRule.bn.sentence}</p>
              <p className="text-muted">{s.goldenRule.bn.pattern}</p>
            </div>
            <div className="bg-soft px-4 py-3.5">
              <p className="flex items-center gap-1 text-xl font-bold">
                {s.goldenRule.en.sentence} <SpeakButton text={s.goldenRule.en.sentence} className="-my-1" />
              </p>
              <p className="font-bold text-deep">{s.goldenRule.en.pattern}</p>
            </div>
          </div>
          <p className="mt-3 max-w-3xl">{s.goldenRule.tipBn}</p>
        </Part>

        <Part id="pronouns" title="Pronoun: নামের বদলে যা বসে">
          <div className="thin-scrollbar overflow-x-auto">
            <table className="table-plain min-w-[44rem]">
              <thead>
                <tr>
                  <th>কে (subject)</th>
                  <th>কাকে (object)</th>
                  <th>কার</th>
                  <th>কার, একা বসলে</th>
                  <th>বাক্যে</th>
                </tr>
              </thead>
              <tbody>
                {s.pronouns.map((p) => (
                  <tr key={p.subject}>
                    <td>
                      <b>{p.subject}</b> <span className="text-muted">{p.subjectBn}</span>
                    </td>
                    <td>
                      <b>{p.object}</b> <span className="text-muted">{p.objectBn}</span>
                    </td>
                    <td>
                      <b>{p.possessive}</b> <span className="text-muted">{p.possessiveBn}</span>
                    </td>
                    <td>
                      <b>{p.own}</b>
                    </td>
                    <td>
                      <span className="flex items-start justify-between gap-2">
                        <span>
                          <b className="block">{p.example}</b>
                          <span className="text-sm text-muted">{p.exampleBn}</span>
                        </span>
                        <SpeakButton text={p.example} className="-my-1" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Part>

        <Part id="be-have-do" title="তিনটা verb সবার আগে: be, have, do">
          <div className="grid gap-x-10 gap-y-8 md:grid-cols-3">
            {s.beHaveDo.map((v) => (
              <div key={v.verb}>
                <h3 className="text-2xl">
                  <span className="hl">{v.verb}</span>
                </h3>
                <p className="mt-1">{v.meaningBn}</p>
                <p className="mt-1 mb-3 text-sm">
                  এখন: <b>{v.present}</b>
                  <br />
                  আগে: <b>{v.past}</b>
                </p>
                <Examples rows={v.examples.map((e) => [e.en, e.bn])} />
              </div>
            ))}
          </div>
        </Part>

        <Part id="questions" title="প্রশ্ন শুরু হয় যেসব শব্দে">
          <ul className="grid gap-x-10 border-t-[1.5px] border-line md:grid-cols-2">
            {s.questionWords.map((q) => (
              <li key={q.word} className="grid grid-cols-[7.5rem_minmax(0,1fr)_auto] items-start gap-3 border-b-[1.5px] border-line py-2.5">
                <span>
                  <b className="block text-lg leading-snug">{q.word}</b>
                  <span className="text-sm text-muted">{q.bn}</span>
                </span>
                <span>
                  <b className="block leading-snug">{q.example}</b>
                  <span className="text-sm text-muted">{q.exampleBn}</span>
                </span>
                <SpeakButton text={q.example} className="-mr-2" />
              </li>
            ))}
          </ul>
        </Part>

        <Part id="formulas" title="আটটা ছাঁচ, যা দিয়ে বেশির ভাগ কথা চলে">
          <ul className="border-t-[1.5px] border-line">
            {s.formulas.map((f) => (
              <li key={f.id} className="grid items-start gap-x-8 border-b-[1.5px] border-line py-3 md:grid-cols-2">
                <p className="font-bold text-deep">{f.formula}</p>
                <div className="flex items-start justify-between gap-2">
                  <p>
                    <b className="block text-lg leading-snug">{f.en}</b>
                    <span className="text-muted">{f.bn}</span>
                  </p>
                  <SpeakButton text={f.en} className="-mr-2" />
                </div>
              </li>
            ))}
          </ul>
        </Part>

        <Part id="verbs" title="সবচেয়ে জরুরি ১০০টা verb" intro="প্রথমটা এখনকার রূপ, পরেরটা অতীতের। অতীতের রূপ লাগবে Chapter 16 থেকে।">
          <div className="max-w-3xl">
            <WordTable words={s.verbs.map((v) => ({ en: `${v.present}, ${v.past}`, bn: v.bn, example: v.example }))} />
          </div>
        </Part>

        <Part id="glue" title="ছোট কিন্তু জরুরি শব্দ">
          <div className="grid gap-x-10 gap-y-7 md:grid-cols-2">
            {s.glueWords.map((g) => (
              <div key={g.group}>
                <h3 className="text-lg">
                  {g.group} <span className="font-normal text-muted">{g.groupBn}</span>
                </h3>
                <ul className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 border-t-[1.5px] border-line pt-2">
                  {g.items.map(([en, bn]) => (
                    <li key={en}>
                      <b>{en}</b> {bn}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <h3 className="mt-9 mb-2 text-lg">আটকে গেলে যে বাক্যগুলো বাঁচায়</h3>
          <div className="max-w-3xl">
            <Examples rows={s.survivalPhrases.map((p) => [p.en, p.bn])} />
          </div>
        </Part>
      </div>
    </>
  );
}

function Part({ id, title, intro, children }: { id: string; title: string; intro?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="text-2xl sm:text-[1.875rem]">{title}</h2>
      {intro ? <p className="mt-1 text-muted">{intro}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}
