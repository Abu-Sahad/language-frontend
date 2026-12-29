/** How far along something is: a bar filled to a share of 0–1. */
export function Bar({ value, label, fill = "bg-ink", className = "h-2.5" }: { value: number; label: string; fill?: string; className?: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div className={`overflow-hidden rounded-full border-[1.5px] border-ink bg-white ${className}`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={label}>
      <div className={`h-full ${fill} grow-x transition-[width] duration-500`} style={{ width: `${pct}%` }} />
    </div>
  );
}
