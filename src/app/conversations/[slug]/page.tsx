import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DialoguePlayer } from "@/components/DialoguePlayer";
import { Shadowing } from "@/components/Shadowing";
import { ApiError, getConversation } from "@/lib/api";
import type { Conversation } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";

async function load(slug: string): Promise<Conversation> {
  try {
    return await getConversation(slug);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
}

export async function generateMetadata({ params }: PageProps<"/conversations/[slug]">): Promise<Metadata> {
  const c = await load((await params).slug);
  return { title: `${c.titleBn} — কথোপকথন` };
}

export default async function ConversationPage({ params }: PageProps<"/conversations/[slug]">) {
  const c = await load((await params).slug);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        path="/conversations"
        parent={{ href: "/conversations", label: "কথোপকথন" }}
        icon={c.icon}
        title={c.titleBn}
        sub={<>{c.title}{c.level ? ` · লেভেল ${c.level}` : ""}</>}
      />

      <DialoguePlayer key={c.slug} c={c} />

      <div id="shadow" className="scroll-mt-24">
        <Shadowing
          key={`sh-${c.slug}`}
          storeKey={`conv-${c.slug}`}
          lines={c.lines.map(([who, en, bnText]) => ({ en, bn: bnText, who: c.roles[who] }))}
          doneKind="conversation"
          doneSlug={c.slug}
        />
      </div>

      <nav className="flex justify-between gap-3" aria-label="অন্য কথোপকথন">
        {c.prev ? (
          <Link href={`/conversations/${c.prev.slug}`} className="btn-ghost">
            ← {c.prev.titleBn}
          </Link>
        ) : (
          <span />
        )}
        {c.next ? (
          <Link href={`/conversations/${c.next.slug}`} className="btn-primary">
            {c.next.titleBn} →
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
}
