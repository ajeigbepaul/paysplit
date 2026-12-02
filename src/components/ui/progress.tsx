import { cn } from "@/lib/utils/cn";

const clamp = (n: number) => Math.min(100, Math.max(0, Number.isFinite(n) ? n : 0));

export interface ProgressBarProps {
  /** 0–100. */
  value: number;
  /** Accessible name, e.g. "Dec Trip Fund target progress". */
  label: string;
  /** Human value text, e.g. "₦120,000 of ₦400,000 (30%)". Defaults to "30%". */
  valueText?: string;
  /** Show the label and percentage above the bar. */
  showLabel?: boolean;
  tone?: "brand" | "success" | "warning" | "error";
  className?: string;
}

const barTones = {
  brand: "bg-brand-strong",
  success: "bg-success-text",
  warning: "bg-warning-text",
  error: "bg-error-text",
} as const;

/** Wallet target progress (Figma "Goal progress"). */
export function ProgressBar({
  value,
  label,
  valueText,
  showLabel = false,
  tone = "brand",
  className,
}: ProgressBarProps) {
  const pct = clamp(value);
  const text = valueText ?? `${Math.round(pct)}%`;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {showLabel && (
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="text-text-muted">{label}</span>
          <span className="font-medium text-text tabular-nums">{text}</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        aria-valuetext={text}
        className="h-2 w-full overflow-hidden rounded-full bg-ink-200"
      >
        <div
          className={cn("h-full rounded-full transition-[width] duration-500", barTones[tone])}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export interface ProgressRingProps {
  /** 0–100. */
  value: number;
  label: string;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

/** Onboarding completion ring (Figma "Complete your account setup", % in the middle). */
export function ProgressRing({
  value,
  label,
  size = 64,
  strokeWidth = 6,
  className,
}: ProgressRingProps) {
  const pct = clamp(value);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - pct / 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-valuetext={`${Math.round(pct)}% complete`}
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} aria-hidden="true" className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-ink-200"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="stroke-brand-strong transition-[stroke-dashoffset] duration-500"
        />
      </svg>
      <span aria-hidden="true" className="absolute text-sm font-semibold text-text tabular-nums">
        {Math.round(pct)}%
      </span>
    </div>
  );
}
