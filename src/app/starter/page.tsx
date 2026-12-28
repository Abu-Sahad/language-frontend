import type { Metadata } from "next";
import { SpeakButton } from "@/components/SpeakButton";
import { WordLine } from "@/components/WordLine";
import { getStarter } from "@/lib/api";
import { bnNum } from "@/lib/bn";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "Starter Kit" };

export default async function StarterPage() {
  const s = await getStarter();

  return (
    <div className="space-y-8">
      <PageHeader
        path="/starter"
        title="Starter Kit"
        intro="শুরুর অধ্যায়গুলোতে যা যা লাগবে, এক পাতায়: pronoun, be / have / do, প্রশ্নের শব্দ আর ১০০টা জরুরি verb। একবারে সব না, রোজ ১০টা করে verb শিখুন।"
      />

      <section className="card" id="golden-rule">
        <h2 className="text-2xl font-semibold">১. Sentence-এর মূল কাঠামো</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-paper p-4">
            <p className="text-sm text-muted">বাংলা</p>
            <p className="bn text-xl font-semibold">{s.goldenRule.bn.sentence}</p>
            <p className="text-muted">{s.goldenRule.bn.pattern}</p>
          </div>
          <div className="rounded-xl bg-brand-soft p-4">
            <p className="text-sm text-muted">English</p>
            <p className="flex items-center gap-1 text-xl font-semibold">
              {s.goldenRule.en.sentence} <SpeakButton text={s.goldenRule.en.sentence} />
            </p>
            <p className="font-semibold text-brand">{s.goldenRule.en.pattern}</p>
          </div>
        </div>
        <p className="bn mt-3">{s.goldenRule.tipBn}</p>
      </section>

      <section className="card" id="pronouns">
        <h2 className="text-2xl font-semibold">২. Pronouns (সর্বনাম)</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="table-plain">
            <thead>
              <tr>
                <th>Subject (কর্তা)</th>
                <th>Object (কর্ম)</th>
                <th>Possessive (এর)</th>
                <th>Own</th>
                <th>Example</th>
              </tr>
            </thead>
            <tbody>
              {s.pronouns.map((p) => (
                <tr key={p.subject}>
                  <td>
                    <strong>{p.subject}</strong> <span className="bn text-muted">({p.subjectBn})</span>
                  </td>
                  <td>
                    {p.object} <span className="bn text-muted">({p.objectBn})</span>
                  </td>
                  <td>
                    {p.possessive} <span className="bn text-muted">({p.possessiveBn})</span>
                  </td>
                  <td>{p.own}</td>
                  <td>
                    <span className="flex items-center gap-1">
                      {p.example} <SpeakButton text={p.example} />
                    </span>
                    <span className="bn text-sm text-muted">{p.exampleBn}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card" id="be-have-do">
        <h2 className="text-2xl font-semibold">৩. সবচেয়ে জরুরি তিন verb: Be, Have, Do</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {s.beHaveDo.map((v) => (
            <div key={v.verb} className="rounded-xl border border-line p-4">
              <p className="text-2xl font-bold text-brand">{v.verb}</p>
              <p className="bn text-muted">{v.meaningBn}</p>
              <p className="mt-2 text-sm">
                <strong>Present:</strong> {v.present}
              </p>
              <p className="text-sm">
                <strong>Past:</strong> {v.past}
              </p>
              <ul className="mt-3 space-y-1">
                {v.examples.map((e) => (
                  <li key={e.en}>
                    <span className="flex items-center gap-1 font-medium">
                      {e.en} <SpeakButton text={e.en} />
                    </span>
                    <span className="bn text-sm text-muted">{e.bn}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="card" id="questions">
        <h2 className="text-2xl font-semibold">৪. Question words (প্রশ্নবোধক শব্দ)</h2>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {s.questionWords.map((q) => (
            <div key={q.word} className="rounded-xl border border-line p-3">
              <p>
                <strong className="text-lg">{q.word}</strong> <span className="bn text-muted">= {q.bn}</span>
              </p>
              <p className="flex items-center gap-1">
                {q.example} <SpeakButton text={q.example} />
              </p>
              <p className="bn text-sm text-muted">{q.exampleBn}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="card" id="formulas">
        <h2 className="text-2xl font-semibold">৫. ৮টা Sentence Formula</h2>
        <p className="bn mt-1 text-muted">এগুলো দিয়েই ৮০% কথা বলা যায়।</p>
        <ol className="mt-4 space-y-3">
          {s.formulas.map((f) => (
            <li key={f.id} className="rounded-xl border border-line p-3">
              <p className="font-mono text-sm font-semibold text-brand">
                {bnNum(f.id)}. {f.formula}
              </p>
              <p className="mt-1 flex items-center gap-1 text-lg">
                {f.en} <SpeakButton text={f.en} />
              </p>
              <p className="bn text-muted">{f.bn}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="card" id="verbs">
        <h2 className="text-2xl font-semibold">৬. ১০০টা সবচেয়ে জরুরি Verb</h2>
        <p className="bn mt-1 text-muted">Present – Past – বাংলা। Past form দরকার হবে পাঠ ১৮–১৯ থেকে।</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {s.verbs.map((v) => (
            <div key={v.n} className="rounded-lg border border-line px-3 py-1.5">
              <WordLine say={`${v.present}, ${v.past}`} example={v.example}>
                <span className="mr-1 text-xs text-muted">{bnNum(v.n)}</span>
                <strong>{v.present}</strong> – {v.past} <span className="bn text-sm text-muted">({v.bn})</span>
              </WordLine>
            </div>
          ))}
        </div>
      </section>

      <section className="card" id="glue">
        <h2 className="text-2xl font-semibold">৭. ছোট কিন্তু জরুরি শব্দ</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {s.glueWords.map((g) => (
            <div key={g.group}>
              <h3 className="font-semibold">
                {g.group} <span className="bn font-normal text-muted">— {g.groupBn}</span>
              </h3>
              <ul className="mt-2 flex flex-wrap gap-2">
                {g.items.map(([en, bn]) => (
                  <li key={en} className="rounded-lg bg-paper px-2 py-1 text-sm">
                    <strong>{en}</strong> <span className="bn text-muted">{bn}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <h3 className="mt-6 font-semibold">বিপদে কাজে লাগার বাক্য (Survival phrases)</h3>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          {s.survivalPhrases.map((p) => (
            <li key={p.en} className="flex items-center justify-between rounded-xl border border-line px-3 py-2">
              <span>
                <span className="font-medium">{p.en}</span>
                <span className="bn block text-sm text-muted">{p.bn}</span>
              </span>
              <SpeakButton text={p.en} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
