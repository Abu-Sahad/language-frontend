import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListeningPlayer } from "@/components/Listening";
import { ApiError, getListeningItem } from "@/lib/api";
import type { ListeningItem } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";

async function load(id: string): Promise<ListeningItem> {
  try {
    return await getListeningItem(id);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
}

export async function generateMetadata({ params }: PageProps<"/listening/[id]">): Promise<Metadata> {
  const x = await load((await params).id);
  return { title: `${x.title} — শুনে বোঝা` };
}

export default async function ListeningItemPage({ params }: PageProps<"/listening/[id]">) {
  const x = await load((await params).id);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        path="/listening"
        parent={{ href: "/listening", label: "শুনে বোঝা" }}
        icon={x.icon}
        title={x.title}
        sub={<>{x.titleBn} · লেভেল {x.level} · {x.kind === "dialogue" ? "কথোপকথন" : "একজনের কথা"}</>}
      />
      <ListeningPlayer item={x} />
    </div>
  );
}
