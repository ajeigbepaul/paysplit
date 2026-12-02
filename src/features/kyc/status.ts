import { createStatusMapper } from "@/lib/api/schema-helpers";

/**
 * KYC status and step mappers (API-FINDINGS A8). The API doesn't enumerate either, so
 * synonyms are mapped and anything else is `unknown` ("Status unavailable, refresh").
 * Fill in from recorded payloads.
 */

export const KYC_STATUSES = [
  "not_started",
  "in_progress",
  "pending_review",
  /** Seen live 2026-12-02 after a failed identity check ("try again"). */
  "action_required",
  "approved",
  "rejected",
] as const;
export type KycStatus = (typeof KYC_STATUSES)[number] | "unknown";

export const mapKycStatus = createStatusMapper<(typeof KYC_STATUSES)[number]>({
  not_started: ["none", "new", "unverified", "not_submitted"],
  in_progress: ["pending", "started", "incomplete"],
  pending_review: ["submitted", "under_review", "in_review", "review", "processing"],
  action_required: ["retry", "needs_action", "resubmit"],
  approved: ["verified", "complete", "completed", "passed", "success", "succeeded"],
  rejected: ["failed", "declined", "denied"],
});

export const KYC_STEPS = ["profile", "identity", "liveness", "complete"] as const;
export type KycStep = (typeof KYC_STEPS)[number] | "unknown";

const mapKycStepName = createStatusMapper<(typeof KYC_STEPS)[number]>({
  profile: ["profile_basics", "basics", "step1", "country"],
  identity: ["id", "identity_verification", "nigeria", "international", "document", "step2"],
  liveness: ["selfie", "biometric", "biometrics", "step3"],
  complete: ["done", "completed", "approved", "verified"],
});

/** `currentStep` as a stepper position. Accepts names or 1-based numbers. */
export function mapKycStep(raw: unknown): KycStep {
  if (typeof raw === "number") {
    return (
      (["profile", "identity", "liveness"] as const)[raw - 1] ?? (raw > 3 ? "complete" : "unknown")
    );
  }
  return mapKycStepName(raw);
}
