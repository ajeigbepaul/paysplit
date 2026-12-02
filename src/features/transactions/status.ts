import { createStatusMapper } from "@/lib/api/schema-helpers";
import type { TRANSACTION_STATUSES } from "./schemas";

/**
 * Transaction status (filter enum documented; response values assumed to match) with an
 * `unknown` fallback. Pending and failed amounts must never read as balances (PRD FR-21).
 */
export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number] | "unknown";

export const mapTransactionStatus = createStatusMapper<(typeof TRANSACTION_STATUSES)[number]>({
  pending: ["processing", "in_progress", "queued", "initiated"],
  success: ["successful", "succeeded", "completed", "complete", "settled", "paid"],
  failed: ["failure", "error", "declined", "rejected"],
  reversed: ["refunded", "reversal", "returned"],
});

export type Direction = "in" | "out" | "unknown";

/** Direction from the API field, falling back to the sign of `signedAmount`. */
export function mapDirection(raw: unknown, signedAmount?: number | null): Direction {
  if (raw === "in" || raw === "credit" || raw === "inflow") return "in";
  if (raw === "out" || raw === "debit" || raw === "outflow") return "out";
  if (typeof signedAmount === "number" && signedAmount !== 0)
    return signedAmount > 0 ? "in" : "out";
  return "unknown";
}
