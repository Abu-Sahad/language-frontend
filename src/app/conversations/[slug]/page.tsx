import { notFound, redirect } from "next/navigation";
import { lessonPage } from "@/lib/outline";

/** A conversation has its page in its chapter: this is its old address. */
export default async function OldAddress({ params }: PageProps<"/conversations/[slug]">) {
  const { slug } = await params;
  const lesson = await lessonPage("conversation", slug);
  if (!lesson) notFound();
  redirect(lesson.href);
}
