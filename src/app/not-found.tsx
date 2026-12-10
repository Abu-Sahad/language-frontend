import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card mx-auto max-w-xl text-center">
      <h1 className="text-2xl font-bold">পাতাটা পাওয়া যায়নি</h1>
      <p className="mt-2 text-muted">প্ল্যানে Day 1 থেকে Day 45 পর্যন্ত আছে।</p>
      <Link href="/plan" className="btn-primary mt-4">
        ৪৫ দিনের প্ল্যান দেখুন
      </Link>
    </div>
  );
}
