"use client";

import { Icon } from "@/components/Icon";
import { API_URL } from "@/lib/api";

/** Running on this computer (start.bat) rather than on the internet. */
const LOCAL = /localhost|127\.0\.0\.1|192\.168\./.test(API_URL);

export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <h1 className="text-3xl">পাতাটা আসেনি</h1>
      <p className="mt-2 text-lg">
        {LOCAL ? (
          <>
            সম্ভবত backend চালু নেই। <b>F:\English\start.bat</b> ফাইলে ডাবল-ক্লিক করুন, তারপর আবার চেষ্টা করুন।
          </>
        ) : (
          "সার্ভার পর্যন্ত পৌঁছানো যায়নি। ইন্টারনেট দেখে একটু পরে আবার চেষ্টা করুন।"
        )}
      </p>
      <button type="button" onClick={() => retry()} className="btn-primary mt-5">
        <Icon name="repeat" />
        আবার চেষ্টা করুন
      </button>
      <p className="mt-6 text-sm text-muted">{error.message}</p>
    </div>
  );
}
