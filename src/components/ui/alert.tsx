import { CloseCircle, InfoCircle, TickCircle, Warning2, type Icon } from "iconsax-reactjs";

import { cn } from "@/lib/utils/cn";

type AlertVariant = "info" | "warning" | "error" | "success";

const variants: Record<AlertVariant, { classes: string; icon: Icon; srLabel: string }> = {
  info: {
    classes: "border-info-border bg-info-bg text-info-text",
    icon: InfoCircle,
    srLabel: "Information",
  },
  warning: {
    classes: "border-warning-border bg-warning-bg text-warning-text",
    icon: Warning2,
    srLabel: "Warning",
  },
  error: {
    classes: "border-error-border bg-error-bg text-error-text",
    icon: CloseCircle,
    srLabel: "Error",
  },
  success: {
    classes: "border-success-border bg-success-bg text-success-text",
    icon: TickCircle,
    srLabel: "Success",
  },
};

export interface AlertProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  variant?: AlertVariant;
  title?: React.ReactNode;
  /** Optional action (button or link) on the right / below on phones. */
  action?: React.ReactNode;
  /**
   * Announce on render. Use for messages that appear in response to an action
   * (e.g. a failed submit); static page banners should stay silent.
   */
  live?: boolean;
}

/** Inline banner: KYC errors, "Complete onboarding", provider notices (FIGMA-GAPS G-18). */
export function Alert({
  variant = "info",
  title,
  action,
  live = false,
  className,
  children,
  ...props
}: AlertProps) {
  const config = variants[variant];
  const IconComponent = config.icon;
  return (
    <div
      role={live ? (variant === "error" ? "alert" : "status") : undefined}
      data-variant={variant}
      className={cn(
        "flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-start",
        config.classes,
        className,
      )}
      {...props}
    >
      <div className="flex flex-1 gap-3">
        <IconComponent size={20} variant="Bold" aria-hidden="true" className="mt-0.5 shrink-0" />
        <div className="flex flex-col gap-1">
          <span className="sr-only">{config.srLabel}: </span>
          {title && <p className="text-sm font-semibold">{title}</p>}
          {children && <div className="text-sm text-text">{children}</div>}
        </div>
      </div>
      {action && <div className="shrink-0 pl-8 sm:pl-0">{action}</div>}
    </div>
  );
}
