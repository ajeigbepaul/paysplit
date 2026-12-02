import { Warning2 } from "iconsax-reactjs";
import { useId } from "react";

import { cn } from "@/lib/utils/cn";

/** Wallet accent enum from the API, plus brand/neutral for non-wallet rows. */
export type AccentColor =
  "green" | "orange" | "purple" | "blue" | "red" | "yellow" | "teal" | "pink" | "brand" | "neutral";

/** Solid segment fills. Literal class names so Tailwind can see them. */
export const accentFill: Record<AccentColor, string> = {
  green: "bg-wallet-green",
  orange: "bg-wallet-orange",
  purple: "bg-wallet-purple",
  blue: "bg-wallet-blue",
  red: "bg-wallet-red",
  yellow: "bg-wallet-yellow",
  teal: "bg-wallet-teal",
  pink: "bg-wallet-pink",
  brand: "bg-brand",
  neutral: "bg-ink-400",
};

export interface AllocationSegment {
  id: string;
  label: string;
  /** Share of the salary, 0–100. */
  percent: number;
  color?: AccentColor;
}

export interface AllocationBarProps {
  segments: AllocationSegment[];
  /** Accessible name and visible heading, e.g. "Split allocation". */
  label: string;
  /** Hide the visible heading (it stays the group's name). */
  hideLabel?: boolean;
  /** Label for the unallocated remainder (PRD: "Salary remaining", FIGMA-GAPS I-04). */
  remainderLabel?: string;
  className?: string;
}

const pctFormat = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 2 });
const formatPct = (n: number) => `${pctFormat.format(n)}%`;
const palette: AccentColor[] = [
  "blue",
  "green",
  "orange",
  "purple",
  "teal",
  "pink",
  "yellow",
  "red",
];

/**
 * Segmented allocation bar with a legend (Figma Split Rules / dashboard).
 * The bar is decorative; the legend is a real list with text percentages, so
 * nothing depends on colour. Over 100% the bar is scaled to fit, outlined in
 * the error colour and the overage is stated in text.
 */
export function AllocationBar({
  segments,
  label,
  hideLabel = false,
  remainderLabel = "Salary remaining",
  className,
}: AllocationBarProps) {
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.percent), 0);
  const over = total > 100;
  const remainder = Math.max(0, 100 - total);
  const scale = over ? 100 / total : 1;
  const headingId = `allocation-${useId()}`;
  const colored = segments.map((s, i) => ({
    ...s,
    color: s.color ?? palette[i % palette.length] ?? "brand",
  }));

  return (
    <div
      role="group"
      aria-labelledby={headingId}
      data-over-allocated={over || undefined}
      className={cn("flex flex-col gap-3", className)}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p id={headingId} className={cn("text-md font-medium text-text", hideLabel && "sr-only")}>
          {label}
        </p>
        <p className={cn("text-sm tabular-nums", over ? "text-error-text" : "text-text-muted")}>
          {formatPct(total)} allocated
        </p>
      </div>

      <div
        aria-hidden="true"
        className={cn(
          "flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-ink-100",
          over && "outline-2 outline-offset-2 outline-error-text",
        )}
      >
        {colored.map((s) =>
          s.percent > 0 ? (
            <div
              key={s.id}
              className={cn("h-full first:rounded-l-full last:rounded-r-full", accentFill[s.color])}
              style={{ width: `${s.percent * scale}%` }}
            />
          ) : null,
        )}
      </div>

      {over && (
        <p className="flex items-center gap-1.5 text-sm font-medium text-error-text">
          <Warning2 size={16} variant="Bold" aria-hidden="true" />
          Over-allocated by {formatPct(total - 100)}. Reduce a rule so the total is 100% or less.
        </p>
      )}

      <ul className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
        {colored.map((s) => (
          <li key={s.id} className="flex items-center gap-2 text-sm">
            <span
              aria-hidden="true"
              className={cn("size-2.5 shrink-0 rounded-full", accentFill[s.color])}
            />
            <span className="flex-1 truncate text-text">{s.label}</span>
            <span className="font-medium text-text tabular-nums">{formatPct(s.percent)}</span>
          </li>
        ))}
        {!over && remainder > 0 && (
          <li className="flex items-center gap-2 text-sm">
            <span
              aria-hidden="true"
              className="size-2.5 shrink-0 rounded-full border border-ink-400 bg-ink-100"
            />
            <span className="flex-1 truncate text-text-muted">{remainderLabel}</span>
            <span className="font-medium text-text tabular-nums">{formatPct(remainder)}</span>
          </li>
        )}
      </ul>
    </div>
  );
}
