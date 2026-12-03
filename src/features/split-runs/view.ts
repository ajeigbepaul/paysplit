import { transactionName } from "@/features/transactions/view";

import type { SplitRunDetail } from "./schemas";
import { mapSplitLegStatus, mapSplitRunStatus, type SplitLegStatus } from "./status";

export type RunLegView = {
  id: string;
  name: string;
  amount: number | null;
  status: SplitLegStatus;
  rawStatus: string | undefined;
};

export type RunSkipView = { key: string; name: string; reason: string | null };

export type RunSummary = {
  /** What the result screen leads with. */
  outcome: "completed" | "processing" | "partial" | "failed";
  totalAllocated: number | null;
  fees: number | null;
  legs: RunLegView[];
  skipped: RunSkipView[];
};

/** Turns a Run Now result into what the result screen shows. */
export function summarizeRun(run: SplitRunDetail): RunSummary {
  const legs: RunLegView[] = (run.transactions ?? []).map((leg) => ({
    id: leg.id,
    name: leg.title ?? leg.destination?.name ?? leg.ruleName ?? transactionName(leg),
    amount: leg.amount ?? null,
    status: mapSplitLegStatus(leg.status),
    rawStatus: leg.status,
  }));
  const skipped: RunSkipView[] = (run.skipped ?? []).map((rule, i) => ({
    key: rule.ruleId ?? `skipped-${i}`,
    name: rule.ruleName ?? rule.name ?? "A rule",
    reason: rule.reason ?? null,
  }));

  const reportedSplit =
    run.toWallets != null || run.toBeneficiaries != null
      ? (run.toWallets ?? 0) + (run.toBeneficiaries ?? 0)
      : null;
  const totalAllocated =
    run.totalAllocated ??
    run.totalAmount ??
    reportedSplit ??
    (legs.length > 0 ? legs.reduce((sum, leg) => sum + (leg.amount ?? 0), 0) : null);

  const runStatus = mapSplitRunStatus(run.status);
  const anyProcessing = legs.some((leg) => leg.status === "processing");
  const anyFailed = legs.some((leg) => leg.status === "failed");
  const anyDone = legs.some((leg) => leg.status === "success");

  let outcome: RunSummary["outcome"];
  if (runStatus === "failed" || (legs.length > 0 && !anyDone && !anyProcessing && anyFailed)) {
    outcome = "failed";
  } else if (runStatus === "processing" || anyProcessing) {
    outcome = "processing";
  } else if (runStatus === "partial" || anyFailed || skipped.length > 0) {
    outcome = "partial";
  } else {
    outcome = "completed";
  }
  return { outcome, totalAllocated, fees: run.fees ?? null, legs, skipped };
}

/** Readable copy for the API's skip reasons (codes or sentences). */
export function skipReasonLabel(reason: string | null): string {
  if (!reason) return "Skipped";
  const code = reason.trim().toUpperCase();
  if (code === "INSUFFICIENT_BALANCE" || code === "INSUFFICIENT_FUNDS")
    return "Not enough balance left";
  if (code === "BENEFICIARY_PAUSED" || code === "DESTINATION_PAUSED")
    return "Destination is paused";
  if (/^[A-Z_]+$/.test(code)) {
    const words = code.toLowerCase().replace(/_/g, " ");
    return words.charAt(0).toUpperCase() + words.slice(1);
  }
  return reason;
}
