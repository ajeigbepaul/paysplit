import { CloudCross, Danger, Refresh2 } from "iconsax-reactjs";

import { cn } from "@/lib/utils/cn";

import { Button } from "./button";

export interface ErrorStateProps {
  /**
   * `provider`: a banking partner is down (`PROVIDER_UNAVAILABLE`,
   * `BANK_LOOKUP_UNAVAILABLE`); copy reassures that nothing is lost.
   */
  variant?: "default" | "provider";
  title?: React.ReactNode;
  body?: React.ReactNode;
  /** Shows a "Try again" button. Use from client components. */
  onRetry?: () => void;
  retryLabel?: string;
  /** True while a retry is in flight. */
  retrying?: boolean;
  /** Custom action slot (e.g. a link) instead of, or next to, retry. */
  action?: React.ReactNode;
  headingLevel?: "h2" | "h3";
  className?: string;
}

const defaults = {
  default: {
    title: "Something went wrong",
    body: "We couldn't load this right now. Check your connection and try again.",
  },
  provider: {
    title: "Our banking partner is unavailable",
    body: "This is temporary and your money is safe. Please try again in a few minutes.",
  },
} as const;

/**
 * Inline error card (FIGMA-GAPS G-11), styled like the empty state. Announced
 * politely so users of assistive tech learn the load failed.
 */
export function ErrorState({
  variant = "default",
  title,
  body,
  onRetry,
  retryLabel = "Try again",
  retrying = false,
  action,
  headingLevel: Heading = "h3",
  className,
}: ErrorStateProps) {
  const IconComponent = variant === "provider" ? CloudCross : Danger;
  return (
    <div
      role="status"
      data-variant={variant}
      className={cn(
        "flex flex-col items-center justify-center gap-3 px-4 py-10 text-center",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "mb-1 flex size-16 items-center justify-center rounded-full",
          variant === "provider"
            ? "bg-warning-bg text-warning-text"
            : "bg-error-bg text-error-text",
        )}
      >
        <IconComponent size={32} variant="Bulk" />
      </span>
      <Heading className="text-lg font-semibold text-text">
        {title ?? defaults[variant].title}
      </Heading>
      <p className="max-w-sm text-sm text-text-muted">{body ?? defaults[variant].body}</p>
      {(onRetry || action) && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
          {onRetry && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onRetry}
              loading={retrying}
              leadingIcon={<Refresh2 size={18} aria-hidden="true" />}
            >
              {retryLabel}
            </Button>
          )}
          {action}
        </div>
      )}
    </div>
  );
}
