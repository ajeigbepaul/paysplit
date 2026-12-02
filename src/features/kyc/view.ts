import type { KycStatusResponse } from "@/features/kyc/schemas";
import { mapKycStatus, mapKycStep } from "@/features/kyc/status";

import type { KycCheckView, KycStepKey, KycView } from "./components/types";

type Check = {
  status?: string;
  failureReason?: string | null;
  attemptsRemaining?: number | null;
  retryAvailableAt?: string | null;
};

function check(raw: Check | undefined): KycCheckView {
  return {
    status: raw?.status ?? null,
    failureReason: raw?.failureReason ?? null,
    attemptsRemaining: raw?.attemptsRemaining ?? null,
    retryAvailableAt: raw?.retryAvailableAt ?? null,
  };
}

const PASSED = new Set(["passed", "approved", "verified", "completed", "success", "succeeded"]);

/**
 * Normalises `GET /kyc/status` (recorded live 2026-12-02) for the KYC page. The step comes
 * from `currentStep`; if that is missing or unknown it is derived from the per-step data,
 * so the page never shows a step the user can't act on.
 */
export function toKycView(raw: KycStatusResponse): KycView {
  const status = mapKycStatus(raw.status);
  const approved = status === "approved";
  const profile = raw.steps?.profile;
  const identity = raw.steps?.identity;

  const derived: KycStepKey = !profile?.completed
    ? "profile"
    : identity?.status && PASSED.has(identity.status.toLowerCase())
      ? "liveness"
      : "identity";
  const mapped = mapKycStep(raw.currentStep);
  const currentStep: KycStepKey =
    mapped === "profile" || mapped === "identity" || mapped === "liveness" ? mapped : derived;

  return {
    status,
    approved,
    currentStep: approved ? "liveness" : currentStep,
    countryCode: profile?.countryCode ?? null,
    phoneNumber: profile?.phoneNumber ?? null,
    identityRegion: identity?.region ?? null,
    identityMethod: identity?.method ?? null,
    maskedIdNumber: identity?.maskedIdNumber ?? null,
    identity: check(identity),
    liveness: check(raw.steps?.liveness),
  };
}
