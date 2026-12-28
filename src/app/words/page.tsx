import type { Metadata } from "next";
import { bnNum } from "@/lib/bn";
import { Dictionary } from "@/components/Dictionary";
import { getDictionary } from "@/lib/api";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "শব্দভান্ডার (ডিকশনারি)" };

export default async function WordsPage({ searchParams }: PageProps<"/words">) {
  const [entries, sp] = await Promise.all([getDictionary(), searchParams]);
  const q = typeof sp.q === "string" ? sp.q.slice(0, 60) : "";

  return (
    <div className="space-y-6">
      <PageHeader
        path="/words"
        title="শব্দভান্ডার (ডিকশনারি)"
        intro={<>এই সাইটের সব {bnNum(entries.length)}টা শব্দ এক জায়গায়: পাঠের শব্দ, ১০০টা জরুরি verb (past form সহ), শব্দের প্যাক আর রোজকার শব্দ। ইংরেজি বা বাংলা যেকোনোটা লিখে খুঁজুন।</>}
      />
      <Dictionary key={q} entries={entries} initialQuery={q} />
    </div>
  );
}
