import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Quiz } from "@/components/Quiz";
import { ApiError, getTest } from "@/lib/api";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "টেস্ট" };

export default async function TestPage({ params }: PageProps<"/test/[id]">) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();

  let data;
  try {
    data = await getTest(id);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
  const { test, questions } = data;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        path="/test"
        parent={{ href: "/plan", label: "৪৫ দিনের পাঠ" }}
        title={test.title}
        sub={<>Day {test.day} · শব্দ: Day {test.coversDays[0]}–{test.coversDays[1]}</>}
        intro="সঠিক অর্থ বেছে নিন। ৮০% বা তার বেশি পেলে পরের সপ্তাহে যান; কম হলে ভুল শব্দগুলো আবার দেখে আরেকবার দিন।"
      />
      {/* A new key per question set resets the quiz after router.refresh(). */}
      <Quiz key={questions.map((q) => q.prompt).join("|")} test={test} questions={questions} />
    </div>
  );
}
