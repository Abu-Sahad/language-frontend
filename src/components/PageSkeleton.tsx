/** Placeholder shown while a page's data streams in from the API. */
export function PageSkeleton({ blocks = 3 }: { blocks?: number }) {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="লোড হচ্ছে">
      <div className="h-10 w-2/3 animate-pulse rounded-xl bg-line" />
      {Array.from({ length: blocks }, (_, i) => (
        <div key={i} className="h-40 animate-pulse rounded-2xl bg-paper" />
      ))}
    </div>
  );
}
