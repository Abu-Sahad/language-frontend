"use client";

import { API_URL } from "@/lib/api";

/** Running on this computer (start.bat) rather than on the internet (Vercel). */
const LOCAL = /localhost|127\.0\.0\.1|192\.168\./.test(API_URL);

export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <div className="card mx-auto max-w-xl border-bad/30">
      <h1 className="text-2xl font-bold text-bad">পাতাটা লোড হয়নি</h1>
      {LOCAL ? (
        <p className="bn mt-2">
          সম্ভবত backend সার্ভার চালু নেই। <code className="rounded bg-paper px-1">F:\English\start.bat</code>-এ ডাবল-ক্লিক করুন
          (অথবা প্রজেক্ট ফোল্ডারে <code className="rounded bg-paper px-1">npm.cmd run dev</code> চালান), তারপর আবার চেষ্টা করুন।
        </p>
      ) : (
        <p className="bn mt-2">সার্ভারের সাথে যোগাযোগে সমস্যা হয়েছে। ইন্টারনেট সংযোগ দেখে একটু পরে আবার চেষ্টা করুন।</p>
      )}
      <p className="mt-2 text-sm text-muted">{error.message}</p>
      <button type="button" onClick={() => retry()} className="btn-primary mt-4">
        আবার চেষ্টা করুন
      </button>
    </div>
  );
}
