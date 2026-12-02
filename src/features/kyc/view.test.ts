import { describe, expect, it } from "vitest";

import { kycStatusSchema } from "@/features/kyc/schemas";

import { toKycView } from "./view";

/** `GET /kyc/status` for a new account, recorded from the sandbox on 2026-12-02. */
const live = {
  kycStatus: "not_started",
  currentStep: "profile",
  steps: {
    profile: { completed: false, countryCode: null, phoneNumber: null, currencyCode: null },
    identity: {
      status: "not_started",
      region: null,
      method: null,
      maskedIdNumber: null,
      failureReason: null,
      attemptsRemaining: 3,
      retryAvailableAt: null,
    },
    liveness: {
      status: "not_started",
      failureReason: null,
      attemptsRemaining: 5,
      retryAvailableAt: null,
    },
  },
  onboarding: { kycStatus: "not_started" },
};

const view = (raw: unknown) => toKycView(kycStatusSchema.parse(raw));

describe("toKycView", () => {
  it("reads the live payload: profile first, attempts per check", () => {
    const v = view(live);
    expect(v).toMatchObject({
      status: "not_started",
      approved: false,
      currentStep: "profile",
      countryCode: null,
      identity: { attemptsRemaining: 3 },
      liveness: { attemptsRemaining: 5 },
    });
  });

  it("follows currentStep as the user moves through the steps", () => {
    const afterProfile = {
      ...live,
      currentStep: "identity",
      steps: {
        ...live.steps,
        profile: { completed: true, countryCode: "NG", phoneNumber: "+2348034567890" },
      },
    };
    expect(view(afterProfile)).toMatchObject({ currentStep: "identity", countryCode: "NG" });
    expect(view({ ...afterProfile, currentStep: "liveness" }).currentStep).toBe("liveness");
  });

  it("derives the step from the per-step data when currentStep is missing", () => {
    const { currentStep: _omit, ...noStep } = live;
    expect(view(noStep).currentStep).toBe("profile");
    expect(
      view({
        ...noStep,
        steps: {
          ...live.steps,
          profile: { completed: true },
          identity: { ...live.steps.identity, status: "passed", method: "bvn" },
        },
      }),
    ).toMatchObject({ currentStep: "liveness", identityMethod: "bvn" });
  });

  it("marks the whole flow done once KYC is approved", () => {
    expect(view({ ...live, kycStatus: "approved", currentStep: "complete" })).toMatchObject({
      approved: true,
      currentStep: "liveness",
    });
  });
});
