import { describe, expect, it } from "vitest";

import { deriveEligibility } from "./eligibility";

describe("deriveEligibility", () => {
  it("allows configuration but blocks money movement before KYC", () => {
    const e = deriveEligibility({ kycStatus: "not_started", salaryAccountStatus: "not_issued" });
    expect(e.capabilities.configure.allowed).toBe(true);
    expect(e.capabilities.activateRules.allowed).toBe(false);
    expect(e.capabilities.runSplit).toMatchObject({
      allowed: false,
      nextStep: { href: "/onboarding/kyc" },
    });
  });

  it("explains a pending review without offering a next step", () => {
    const e = deriveEligibility({ kycStatus: "in_review" });
    expect(e.kycStatus).toBe("pending_review");
    expect(e.capabilities.runSplit).toMatchObject({ allowed: false, nextStep: null });
  });

  it("needs an active salary account once KYC is approved", () => {
    const pending = deriveEligibility({ kycStatus: "approved", salaryAccountStatus: "pending" });
    expect(pending.capabilities.activateRules.allowed).toBe(true);
    expect(pending.capabilities.runSplit.allowed).toBe(false);

    const active = deriveEligibility({ kycStatus: "approved", salaryAccountStatus: "active" });
    expect(active.capabilities.runSplit.allowed).toBe(true);
    expect(active.capabilities.moveFunds.allowed).toBe(true);
  });

  it("asks for BVN/NIN when the salary account requires it", () => {
    const e = deriveEligibility({
      kycStatus: "approved",
      salaryAccountStatus: "failed",
      salaryAccountAction: "add_bvn_or_nin",
    });
    expect(e.capabilities.runSplit).toMatchObject({
      allowed: false,
      nextStep: { label: "Add BVN or NIN" },
    });
  });

  it("treats unknown values conservatively", () => {
    const e = deriveEligibility({});
    expect(e.kycStatus).toBe("unknown");
    expect(e.capabilities.runSplit.allowed).toBe(false);
  });
});
