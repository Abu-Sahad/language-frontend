import { notFound, redirect } from "next/navigation";
import { lessonPage } from "@/lib/outline";

/** A grammar lesson has its page in its chapter: this is its old address. */
export default async function OldAddress({ params }: PageProps<"/grammar/[slug]">) {
  const { slug } = await params;
  const lesson = await lessonPage("grammar", slug);
  if (!lesson) notFound();
  redirect(lesson.href);
}
