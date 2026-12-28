import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card mx-auto max-w-xl text-center">
      <h1 className="text-2xl font-bold">পাতাটা পাওয়া যায়নি</h1>
      <p className="mt-2 text-muted">সূচিপত্র থেকে অধ্যায়টা খুঁজে নিন।</p>
      <Link href="/levels" className="btn-primary mt-4">
        সূচিপত্র খুলুন
      </Link>
    </div>
  );
}
