import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils/cn";

export const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full font-medium whitespace-nowrap tabular-nums",
  {
    variants: {
      variant: {
        neutral: "bg-neutral-bg text-neutral-text",
        brand: "bg-primary-50 text-brand-strong",
        success: "bg-success-bg text-success-text",
        warning: "bg-warning-bg text-warning-text",
        error: "bg-error-bg text-error-text",
        outline: "border border-border-input text-text",
        /** Unread counter on the bell. White on the AA error shade (5.31:1). */
        count: "min-w-5 justify-center bg-error-text px-1.5 text-white",
      },
      size: {
        sm: "h-5 px-2 text-xs",
        md: "h-6 px-2.5 text-xs",
      },
    },
    defaultVariants: { variant: "neutral", size: "md" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

/** Small label: tier ("Tier 1"), "Expected", category, unread count. Not for statuses (use StatusPill). */
export function Badge({ className, variant, size, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, size }), className)} {...props} />;
}
