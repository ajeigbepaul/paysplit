import { cn } from "@/lib/utils/cn";

export interface EmptyStateProps {
  /** Iconsax icon element (decorative), e.g. `<EmptyWallet size={32} variant="Bulk" />`. */
  icon?: React.ReactNode;
  title: React.ReactNode;
  body?: React.ReactNode;
  /** CTA slot (a Button, possibly gated). */
  action?: React.ReactNode;
  /** Heading level for the title. */
  headingLevel?: "h2" | "h3";
  className?: string;
}

/** "Nothing here yet" (Figma dashboard "No activity yet", FIGMA-GAPS G-12). */
export function EmptyState({
  icon,
  title,
  body,
  action,
  headingLevel: Heading = "h3",
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 px-4 py-10 text-center",
        className,
      )}
    >
      {icon && (
        <span
          aria-hidden="true"
          className="mb-1 flex size-16 items-center justify-center rounded-full bg-primary-50 text-brand-strong"
        >
          {icon}
        </span>
      )}
      <Heading className="text-lg font-semibold text-text">{title}</Heading>
      {body && <p className="max-w-sm text-sm text-text-muted">{body}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
