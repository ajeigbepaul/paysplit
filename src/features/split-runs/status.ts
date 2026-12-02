import { createStatusMapper } from "@/lib/api/schema-helpers";
import { mapTransactionStatus } from "@/features/transactions/status";
import type { SplitRunDetail } from "./schemas";

/**
 * Split-run status mappers (A8, A22). Only a leg's `processing` is documented; the rest
 * are reasonable synonyms until recorded, with `unknown` as the fallback.
 */

export const SPLIT_RUN_STATUSES = ["completed", "partial", "processing", "failed"] as const;
export type SplitRunStatus = (typeof SPLIT_RUN_STATUSES)[number] | "unknown";

export const mapSplitRunStatus = createStatusMapper<(typeof SPLIT_RUN_STATUSES)[number]>({
  completed: ["complete", "success", "successful", "succeeded", "done", "settled"],
  partial: ["partially_completed", "partial_success", "completed_with_skips"],
  processing: ["pending", "in_progress", "running", "queued"],
  failed: ["failure", "error"],
});

export const SPLIT_LEG_STATUSES = [
  "success",
  "processing",
  "failed",
  "reversed",
  "skipped",
] as const;
export type SplitLegStatus = (typeof SPLIT_LEG_STATUSES)[number] | "unknown";

/** A leg is a transaction (`pending` there means `processing` here), or `skipped`. */
export function mapSplitLegStatus(raw: unknown): SplitLegStatus {
  if (typeof raw === "string" && raw.trim().toLowerCase() === "skipped") return "skipped";
  const status = mapTransactionStatus(raw);
  return status === "pending" ? "processing" : status;
}

export type SplitTrigger = "automatic" | "manual" | "unknown";

export function mapSplitTrigger(raw: unknown): SplitTrigger {
  if (typeof raw !== "string") return "unknown";
  const value = raw.toLowerCase();
  if (["automatic", "auto", "salary", "salary_credit", "scheduled"].includes(value))
    return "automatic";
  if (["manual", "run_now", "runnow", "user"].includes(value)) return "manual";
  return "unknown";
}

/**
 * Poll the run's detail every 5 s while any leg is still `processing` (ADR-0005 §3).
 * An unknown run status also keeps polling only if a leg is processing.
 */
export function isSplitRunSettled(run: {
  status?: SplitRunDetail["status"];
  transactions?: readonly { status?: string }[];
}): boolean {
  if (mapSplitRunStatus(run.status) === "processing") return false;
  return !(run.transactions ?? []).some((leg) => mapSplitLegStatus(leg.status) === "processing");
}
