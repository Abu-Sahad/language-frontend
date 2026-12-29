import { PartStrip } from "@/components/chapter/PartStrip";
import { loadChapter } from "@/lib/chapter";

/** Every page of a chapter, in the colour of its level; on a phone with the chapter's pages as numbers on top. */
export default async function ChapterLayout({ params, children }: LayoutProps<"/chapter/[n]">) {
  const c = await loadChapter((await params).n);
  return (
    <div data-l={c.level}>
      <PartStrip n={c.n} />
      {children}
    </div>
  );
}
