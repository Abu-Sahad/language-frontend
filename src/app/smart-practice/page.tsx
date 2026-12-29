import type { Metadata } from "next";
import { SmartPractice } from "@/components/SmartPractice";

export const metadata: Metadata = { title: "স্মার্ট অনুশীলন" };

export default async function SmartPracticePage({ searchParams }: PageProps<"/smart-practice">) {
  const { skill } = await searchParams;
  return <SmartPractice skill={typeof skill === "string" ? skill : undefined} />;
}
