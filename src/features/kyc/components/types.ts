import type { KycStatus } from "@/features/kyc/status";

export type KycStepKey = "profile" | "identity" | "liveness";

export interface KycCheckView {
  status: string | null;
  failureReason: string | null;
  attemptsRemaining: number | null;
  retryAvailableAt: string | null;
}

/** What the KYC page needs from `GET /kyc/status`, normalised (see `toKycView`). */
export interface KycView {
  status: KycStatus;
  approved: boolean;
  /** The furthest step the user can work on now. */
  currentStep: KycStepKey;
  countryCode: string | null;
  phoneNumber: string | null;
  identityRegion: string | null;
  identityMethod: string | null;
  maskedIdNumber: string | null;
  identity: KycCheckView;
  liveness: KycCheckView;
}
