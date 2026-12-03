import { statusConfig } from "@/components/ui/status-pill";
import { cn } from "@/lib/utils/cn";

import { mapTransactionStatus } from "../status";
import type { TransactionKind } from "../view";

/**
 * Figma ledger colours: salary in #0F9523, wallet allocations Primary 500, beneficiary
 * transfers #C65948. The icon tile is the same colour at 5 %.
 */
export const KIND_TONE: Record<TransactionKind, { text: string; tile: string }> = {
  salary: { text: "text-amount-credit", tile: "bg-amount-credit/5" },
  wallet: { text: "text-brand", tile: "bg-brand/5" },
  beneficiary: { text: "text-amount-debit", tile: "bg-amount-debit/5" },
  other: { text: "text-brand", tile: "bg-brand/5" },
};

/** Figma "Merchant logo": a 20 px tile with the coin-and-arrow glyph, tinted by kind. */
export function DestinationIcon({ kind }: { kind: TransactionKind }) {
  const tone = KIND_TONE[kind];
  return (
    <span
      aria-hidden="true"
      className={cn("flex size-5 shrink-0 items-center justify-center rounded-[3px]", tone.tile)}
    >
      <svg
        viewBox="100 1224 20 20"
        width="20"
        height="20"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={tone.text}
      >
        <path d="M108.542 1235.02C108.542 1235.59 108.979 1236.04 109.516 1236.04H110.612C111.079 1236.04 111.458 1235.64 111.458 1235.15C111.458 1234.62 111.225 1234.43 110.881 1234.3L109.125 1233.69C108.781 1233.57 108.548 1233.38 108.548 1232.84C108.548 1232.35 108.927 1231.95 109.393 1231.95H110.49C111.027 1231.95 111.464 1232.41 111.464 1232.97" />
        <path d="M110 1231.38V1236.62" />
        <path d="M115.833 1234C115.833 1237.22 113.22 1239.83 110 1239.83C106.78 1239.83 104.167 1237.22 104.167 1234C104.167 1230.78 106.78 1228.17 110 1228.17" />
        <path d="M115.833 1230.5V1228.17H113.5" />
        <path d="M112.917 1231.08L115.833 1228.17" />
      </svg>
    </span>
  );
}

const BADGE_TONES: Record<string, string> = {
  success: "bg-success-bg text-success-text",
  warning: "bg-warning-bg text-warning-text",
  error: "bg-error-bg text-error-text",
  info: "bg-info-bg text-info-text",
  neutral: "bg-neutral-bg text-neutral-text",
};

/** Figma table badge: text only, 12/140 % medium, padding 4 × 6, radius 20. */
export function StatusBadge({ status: raw }: { status: string | null | undefined }) {
  const status = mapTransactionStatus(raw);
  if (status === "unknown") return <span className="text-text-muted">{raw ?? "—"}</span>;
  const config = statusConfig[status];
  return (
    <span
      className={cn(
        "inline-flex rounded-[20px] px-1.5 py-1 font-switzer text-xs leading-[1.4] font-medium whitespace-nowrap",
        BADGE_TONES[config.tone],
      )}
    >
      {config.label}
    </span>
  );
}

/** Figma "Category": #F9F9F9 chip, 1 px #E4E4E4, radius 8, 5 × 12, 14 px black. */
export function CategoryChip({ name }: { name: string | null | undefined }) {
  if (!name) return <span className="text-text-muted">—</span>;
  return (
    <span className="inline-flex rounded-[8px] border border-card-border-soft bg-tab-track px-3 py-[5px] text-sm leading-[17px] whitespace-nowrap text-black">
      {name}
    </span>
  );
}
