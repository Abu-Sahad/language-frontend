import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";

export const metadata: Metadata = { title: "পাতাটা নেই" };

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <p className="ruled text-3xl font-bold sm:text-5xl">
        <span className="writes inline-block">
          This page is <span className="hl">not</span> here.
        </span>
      </p>
      <h1 className="mt-4 text-2xl">এই পাতাটা নেই</h1>
      <p className="mt-1 text-lg">ঠিকানাটা বদলে গিয়ে থাকতে পারে। সূচিপত্র থেকে অধ্যায়টা খুঁজে নিন।</p>
      <Link href="/levels" className="btn-primary mt-5">
        সব অধ্যায় দেখুন
        <Icon name="arrow-right" />
      </Link>
    </div>
  );
}
