import { createStatusMapper } from "@/lib/api/schema-helpers";

/** Salary-account status (documented enum) with an `unknown` fallback. */
export const SALARY_ACCOUNT_STATUSES = [
  "not_issued",
  "pending",
  "active",
  "failed",
  "closed",
] as const;

export type SalaryAccountStatus = (typeof SALARY_ACCOUNT_STATUSES)[number] | "unknown";

export const mapSalaryAccountStatus = createStatusMapper<(typeof SALARY_ACCOUNT_STATUSES)[number]>({
  not_issued: ["not_created", "none"],
  pending: ["processing", "creating", "in_progress"],
  active: ["open", "issued"],
  failed: ["rejected", "error"],
  closed: ["inactive", "suspended"],
});

/** Poll while the account is being created (ADR-0005: every 15 s while `pending`). */
export function shouldPollSalaryAccount(status: SalaryAccountStatus): boolean {
  return status === "pending";
}

export const SALARY_ACCOUNT_ACTIONS = ["add_bvn_or_nin"] as const;
export type SalaryAccountAction = (typeof SALARY_ACCOUNT_ACTIONS)[number] | "unknown" | null;

export function mapSalaryAccountAction(raw: unknown): SalaryAccountAction {
  if (raw === null || raw === undefined || raw === "") return null;
  return raw === "add_bvn_or_nin" ? "add_bvn_or_nin" : "unknown";
}
