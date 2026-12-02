import { mapKycStatus, type KycStatus } from "@/features/kyc/status";
import {
  mapSalaryAccountAction,
  mapSalaryAccountStatus,
  type SalaryAccountAction,
  type SalaryAccountStatus,
} from "@/features/salary-account/status";

/**
 * Eligibility gating (API-FINDINGS A11, PRD FR-06).
 *
 * The API enforces every restriction; the UI only explains it. Configuration (wallets,
 * beneficiaries, draft/paused rules, income) is always allowed after email verification.
 * Money movement needs approved KYC and an active salary account.
 */

export type Capability =
  | "configure" // create/edit wallets, beneficiaries, rules, income
  | "activateRules" // set a rule to active
  | "runSplit" // Run Now
  | "moveFunds" // wallet → salary account
  | "receiveSalary"; // salary account details are usable

export type CapabilityState =
  | { allowed: true }
  | {
      allowed: false;
      /** One sentence: why it's blocked. */
      reason: string;
      /** What to do next, and where. */
      nextStep: { label: string; href: "/onboarding/kyc" | "/settings" | "/dashboard" } | null;
    };

export type Eligibility = {
  kycStatus: KycStatus;
  salaryAccountStatus: SalaryAccountStatus;
  salaryAccountAction: SalaryAccountAction;
  capabilities: Record<Capability, CapabilityState>;
};

export type EligibilityInput = {
  kycStatus?: unknown;
  salaryAccountStatus?: unknown;
  salaryAccountAction?: unknown;
};

const ALLOWED: CapabilityState = { allowed: true };

function kycBlock(kyc: KycStatus): CapabilityState {
  switch (kyc) {
    case "approved":
      return ALLOWED;
    case "pending_review":
      return {
        allowed: false,
        reason: "Your identity verification is being reviewed.",
        nextStep: null,
      };
    case "action_required":
      return {
        allowed: false,
        reason: "Your identity check needs another try.",
        nextStep: { label: "Continue KYC", href: "/onboarding/kyc" },
      };
    case "rejected":
      return {
        allowed: false,
        reason: "Your identity verification was not approved.",
        nextStep: { label: "Review verification", href: "/onboarding/kyc" },
      };
    default:
      return {
        allowed: false,
        reason: "Verify your identity to move money.",
        nextStep: { label: "Complete KYC", href: "/onboarding/kyc" },
      };
  }
}

function salaryAccountBlock(
  status: SalaryAccountStatus,
  action: SalaryAccountAction,
): CapabilityState {
  if (action === "add_bvn_or_nin") {
    return {
      allowed: false,
      reason: "Add your BVN or NIN so we can issue your salary account.",
      nextStep: { label: "Add BVN or NIN", href: "/settings" },
    };
  }
  switch (status) {
    case "active":
      return ALLOWED;
    case "pending":
      return {
        allowed: false,
        reason: "Your salary account is being created. This usually takes a few minutes.",
        nextStep: null,
      };
    case "failed":
      return {
        allowed: false,
        reason: "We couldn't create your salary account.",
        nextStep: { label: "See details", href: "/settings" },
      };
    case "closed":
      return { allowed: false, reason: "Your salary account is closed.", nextStep: null };
    default:
      return {
        allowed: false,
        reason: "Your salary account is issued after identity verification.",
        nextStep: { label: "Complete KYC", href: "/onboarding/kyc" },
      };
  }
}

/** Pure: raw API values in, capabilities out. Unit-tested. */
export function deriveEligibility(input: EligibilityInput): Eligibility {
  const kycStatus = mapKycStatus(input.kycStatus);
  const salaryAccountStatus = mapSalaryAccountStatus(input.salaryAccountStatus);
  const salaryAccountAction = mapSalaryAccountAction(input.salaryAccountAction);

  const kyc = kycBlock(kycStatus);
  const account = kyc.allowed ? salaryAccountBlock(salaryAccountStatus, salaryAccountAction) : kyc;

  return {
    kycStatus,
    salaryAccountStatus,
    salaryAccountAction,
    capabilities: {
      configure: ALLOWED,
      activateRules: kyc,
      runSplit: account,
      moveFunds: account,
      receiveSalary: account,
    },
  };
}
