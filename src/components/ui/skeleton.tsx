import { cn } from "@/lib/utils/cn";

/**
 * Placeholder block that mirrors the footprint of the content it replaces
 * (FIGMA-GAPS G-10). Decorative: the surrounding region carries `aria-busy`
 * and a "Loading…" status for screen readers.
 */
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-md bg-ink-200 motion-reduce:animate-none", className)}
      {...props}
    />
  );
}
