import type { Metadata } from "next";
import Link from "next/link";
import { hubExtra, SkillIndex } from "@/components/Hub";
import { PageHeader } from "@/components/PageHeader";
import { getOverview } from "@/lib/api";

export const metadata: Metadata = { title: "অনুশীলন: বলা, শোনা, পড়া, লেখা, শব্দ, Grammar" };

/** All six skills on one page: the menu for everything outside the ordered course. */
export default async function SkillsIndexPage() {
  const extra = hubExtra(await getOverview().catch(() => null));
  return (
    <>
      <PageHeader
        path="/skill"
        title="অনুশীলন"
        intro={
          <>
            কোনো একটা দিক আলাদা করে বাড়াতে চাইলে এখানে আসুন। কোনটার পর কোনটা পড়বেন, সেটা{" "}
            <Link href="/levels" className="link">
              অধ্যায়গুলোতেই
            </Link>{" "}
            সাজানো আছে; আর আজ কী করবেন, তা বলে দেয়{" "}
            <Link href="/session" className="link">
              আজকের সেশন
            </Link>
            ।
          </>
        }
      />
      <div className="-mt-7">
        <SkillIndex extra={extra} />
      </div>
    </>
  );
}
