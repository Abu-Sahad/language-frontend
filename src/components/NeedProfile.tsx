import Link from "next/link";
import { Icon } from "./Icon";

/** On a page that only works with a profile: why, and the way to make one. */
export function NeedProfile({ why }: { why: string }) {
  return (
    <section className="max-w-xl rounded-2xl bg-soft p-5 sm:p-6">
      <h2 className="text-xl">আগে আপনার নামটা দিন</h2>
      <p className="mt-1">{why} পাসওয়ার্ড লাগে না।</p>
      <Link href="/#start" className="btn-primary mt-4">
        নাম দিয়ে শুরু করুন
        <Icon name="arrow-right" />
      </Link>
    </section>
  );
}
