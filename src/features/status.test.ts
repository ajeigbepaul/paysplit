import { describe, expect, it } from "vitest";
import { countryRegion } from "@/features/kyc/schemas";
import { mapKycStatus, mapKycStep } from "@/features/kyc/status";
import { nextSetupStep, setupChecklistSchema } from "@/features/onboarding/schemas";
import { incomeResponseSchema } from "@/features/setup/schemas";
import { isNotificationRead } from "@/features/notifications/schemas";
import {
  mapSalaryAccountAction,
  mapSalaryAccountStatus,
  shouldPollSalaryAccount,
} from "@/features/salary-account/status";
import {
  isSplitRunSettled,
  mapSplitLegStatus,
  mapSplitRunStatus,
  mapSplitTrigger,
} from "@/features/split-runs/status";
import { mapDirection, mapTransactionStatus } from "@/features/transactions/status";
import { canDeleteWallet } from "@/features/wallets/schemas";
import { cashFlowBucketKey } from "@/features/dashboard/schemas";
import * as finance from "@/mocks/fixtures/finance";

describe("status mappers fall back to unknown (A8)", () => {
  it.each([
    [mapKycStatus, "APPROVED", "approved"],
    [mapKycStatus, "under-review", "pending_review"],
    [mapKycStatus, "failed", "rejected"],
    [mapKycStatus, "pending", "in_progress"],
    [mapKycStatus, "action_required", "action_required"],
    [mapKycStatus, "something_new", "unknown"],
    [mapKycStatus, undefined, "unknown"],
    [mapSalaryAccountStatus, "not_issued", "not_issued"],
    [mapSalaryAccountStatus, "Active", "active"],
    [mapSalaryAccountStatus, "frozen", "unknown"],
    [mapSplitRunStatus, "completed", "completed"],
    [mapSplitRunStatus, "in progress", "processing"],
    [mapSplitRunStatus, 42, "unknown"],
    [mapTransactionStatus, "successful", "success"],
    [mapTransactionStatus, "reversed", "reversed"],
    [mapTransactionStatus, "", "unknown"],
  ] as const)("%o(%j) → %s", (mapper, raw, expected) => {
    expect(mapper(raw)).toBe(expected);
  });

  it("maps KYC steps by name or 1-based number", () => {
    expect(mapKycStep("liveness")).toBe("liveness");
    expect(mapKycStep("profile_basics")).toBe("profile");
    expect(mapKycStep(2)).toBe("identity");
    expect(mapKycStep(4)).toBe("complete");
    expect(mapKycStep(0)).toBe("unknown");
    expect(mapKycStep(null)).toBe("unknown");
  });

  it("split legs: pending reads as processing; skipped is its own state", () => {
    expect(mapSplitLegStatus("pending")).toBe("processing");
    expect(mapSplitLegStatus("processing")).toBe("processing");
    expect(mapSplitLegStatus("Skipped")).toBe("skipped");
    expect(mapSplitLegStatus("success")).toBe("success");
    expect(mapSplitLegStatus("??")).toBe("unknown");
  });

  it("split triggers", () => {
    expect(mapSplitTrigger("automatic")).toBe("automatic");
    expect(mapSplitTrigger("RUN_NOW")).toBe("manual");
    expect(mapSplitTrigger("other")).toBe("unknown");
    expect(mapSplitTrigger(undefined)).toBe("unknown");
  });

  it("salary account helpers", () => {
    expect(shouldPollSalaryAccount("pending")).toBe(true);
    expect(shouldPollSalaryAccount("active")).toBe(false);
    expect(mapSalaryAccountAction("add_bvn_or_nin")).toBe("add_bvn_or_nin");
    expect(mapSalaryAccountAction(null)).toBeNull();
    expect(mapSalaryAccountAction("upload_selfie")).toBe("unknown");
  });
});

describe("split run polling (A22)", () => {
  it("keeps polling while a leg is processing", () => {
    expect(isSplitRunSettled(finance.splitRunDetail)).toBe(false);
  });

  it("stops once every leg has settled", () => {
    const settled = {
      ...finance.splitRunDetail,
      status: "completed",
      transactions: finance.splitRunDetail.transactions.map((leg) => ({
        ...leg,
        status: "success",
      })),
    };
    expect(isSplitRunSettled(settled)).toBe(true);
    expect(isSplitRunSettled({ status: "completed" })).toBe(true);
    expect(isSplitRunSettled({ status: "processing", transactions: [] })).toBe(false);
  });
});

describe("small domain helpers", () => {
  it("direction falls back to the sign of signedAmount", () => {
    expect(mapDirection("in")).toBe("in");
    expect(mapDirection("debit")).toBe("out");
    expect(mapDirection(undefined, -500)).toBe("out");
    expect(mapDirection(undefined, 500)).toBe("in");
    expect(mapDirection(undefined, 0)).toBe("unknown");
  });

  it("country region picks the KYC branch", () => {
    expect(countryRegion({ region: "nigeria" })).toBe("nigeria");
    expect(countryRegion({ region: "international" })).toBe("international");
    expect(countryRegion({ region: "mars" })).toBe("international");
  });

  it("next setup step follows income → wallet → beneficiary → rule", () => {
    expect(nextSetupStep(undefined)).toBe("income");
    expect(nextSetupStep({ income: true, wallet: false })).toBe("wallet");
    expect(
      nextSetupStep({ income: true, wallet: true, beneficiary: true, splitRule: true }),
    ).toBeNull();
  });

  it("reads the live setup checklist keys (recorded 2026-12-02)", () => {
    const live = {
      salaryDateSet: true,
      hasWallet: false,
      hasBeneficiary: false,
      hasSplitRule: false,
      completed: false,
    };
    const checklist = setupChecklistSchema.parse(live);
    expect(checklist).toEqual({
      income: true,
      wallet: false,
      beneficiary: false,
      splitRule: false,
      completed: false,
    });
    expect(nextSetupStep(checklist)).toBe("wallet");
    expect(setupChecklistSchema.parse({}).completed).toBe(false);
  });

  it("unwraps GET /setup/income ({ income: null } until set)", () => {
    expect(incomeResponseSchema.parse({ income: null })).toBeNull();
    expect(
      incomeResponseSchema.parse({
        income: { employerName: "Talent Nation", monthlyAmount: 85_000_000, paydayDay: 28 },
      }),
    ).toMatchObject({ paydayDay: 28 });
  });

  it("wallets can only be deleted when empty (A24)", () => {
    expect(canDeleteWallet({ balance: 0 })).toBe(true);
    expect(canDeleteWallet({ balance: null })).toBe(true);
    expect(canDeleteWallet({ balance: 1 })).toBe(false);
  });

  it("notification read state from any field", () => {
    expect(isNotificationRead({ id: "1", read: true })).toBe(true);
    expect(isNotificationRead({ id: "1", isRead: false })).toBe(false);
    expect(isNotificationRead({ id: "1", readAt: "2026-01-01" })).toBe(true);
    expect(isNotificationRead({ id: "1" })).toBe(false);
  });

  it("cash-flow bucket key from whichever field is present", () => {
    expect(cashFlowBucketKey({ period: "2026-04" })).toBe("2026-04");
    expect(cashFlowBucketKey({ date: "2026-04-05" })).toBe("2026-04-05");
    expect(cashFlowBucketKey({})).toBeUndefined();
  });
});
