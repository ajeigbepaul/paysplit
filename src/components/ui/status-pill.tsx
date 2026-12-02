import {
  ArrowRotateLeft,
  ClipboardTick,
  Clock,
  CloseCircle,
  Edit2,
  Forward,
  PauseCircle,
  Record,
  Refresh2,
  SearchStatus,
  ShieldTick,
  TickCircle,
  Warning2,
  type Icon,
} from "iconsax-reactjs";

import { cn } from "@/lib/utils/cn";

export type Status =
  | "success"
  | "pending"
  | "processing"
  | "failed"
  | "reversed"
  | "skipped"
  | "active"
  | "paused"
  | "draft"
  | "not_started"
  | "in_review"
  | "action_required"
  | "approved"
  | "rejected";

export type StatusTone = "success" | "warning" | "error" | "info" | "neutral";

const toneClasses: Record<StatusTone, string> = {
  success: "bg-success-bg text-success-text",
  warning: "bg-warning-bg text-warning-text",
  error: "bg-error-bg text-error-text",
  info: "bg-info-bg text-info-text",
  neutral: "bg-neutral-bg text-neutral-text",
};

/** Label, tone and icon for every status the API returns (Figma: Success green, Pending orange, Failed red). */
export const statusConfig: Record<Status, { label: string; tone: StatusTone; icon: Icon }> = {
  success: { label: "Success", tone: "success", icon: TickCircle },
  approved: { label: "Approved", tone: "success", icon: ShieldTick },
  active: { label: "Active", tone: "success", icon: Record },
  pending: { label: "Pending", tone: "warning", icon: Clock },
  in_review: { label: "In review", tone: "warning", icon: SearchStatus },
  action_required: { label: "Action required", tone: "warning", icon: Warning2 },
  processing: { label: "Processing", tone: "info", icon: Refresh2 },
  failed: { label: "Failed", tone: "error", icon: CloseCircle },
  rejected: { label: "Rejected", tone: "error", icon: CloseCircle },
  reversed: { label: "Reversed", tone: "neutral", icon: ArrowRotateLeft },
  skipped: { label: "Skipped", tone: "neutral", icon: Forward },
  paused: { label: "Paused", tone: "neutral", icon: PauseCircle },
  draft: { label: "Draft", tone: "neutral", icon: Edit2 },
  not_started: { label: "Not started", tone: "neutral", icon: ClipboardTick },
};

export interface StatusPillProps extends React.HTMLAttributes<HTMLSpanElement> {
  status: Status;
  /** Override the default label (e.g. "Completed"); the tone and icon stay. */
  label?: string;
}

/**
 * Status is always icon + text, never colour alone (WCAG 1.4.1). Text shades
 * are the AA-derived `*-text` tokens (≥4.5:1 on their tints, FIGMA-GAPS G-14).
 */
export function StatusPill({ status, label, className, ...props }: StatusPillProps) {
  const config = statusConfig[status];
  const IconComponent = config.icon;
  return (
    <span
      data-status={status}
      className={cn(
        // Figma "Badge": 12/140% medium, padding 4 × 6, radius 20.
        "inline-flex items-center gap-1 rounded-[20px] px-1.5 py-1 text-xs leading-[1.4] font-medium whitespace-nowrap",
        toneClasses[config.tone],
        className,
      )}
      {...props}
    >
      <IconComponent size={14} variant="Bold" aria-hidden="true" className="shrink-0" />
      {label ?? config.label}
    </span>
  );
}
