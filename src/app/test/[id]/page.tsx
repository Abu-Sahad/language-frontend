import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { Quiz } from "@/components/Quiz";
import { getTest } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { orNotFound } from "@/lib/chapter";
import { lessonPage } from "@/lib/outline";

export const metadata: Metadata = { title: "টেস্ট" };

/** The word test of a revision lesson (lessons 7, 14 … 45). */
export default async function TestPage({ params }: PageProps<"/test/[id]">) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  const { test, questions } = await orNotFound(getTest(id));
  const lesson = await lessonPage("plan", String(test.day));
  const back = { href: lesson?.href ?? "/levels", label: lesson ? `পাঠ: ${lesson.labelBn}` : "সূচিপত্র" };
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        path="/test"
        parent={back}
        title={test.title}
        intro={`ঠিক মানেটা বেছে নিন। ${bn(questions.length)}টা প্রশ্ন; ৮০% বা বেশি পেলে এগিয়ে যান, কম হলে ভুল শব্দগুলো দেখে আবার দিন।`}
      />
      {/* A new key per question set starts the test over after router.refresh(). */}
      <Quiz key={questions.map((q) => q.prompt).join("|")} test={test} questions={questions} back={back} />
    </div>
  );
}
