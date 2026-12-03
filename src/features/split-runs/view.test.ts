import { describe, expect, it } from "vitest";

import type { Kobo } from "@/lib/money";

import { skipReasonLabel, summarizeRun } from "./view";

const k = (n: number) => n as Kobo;

const leg = (id: string, status: string, amount: number, title = `Leg ${id}`) => ({
  id,
  status,
  amount: k(amount),
  title,
});

describe("summarizeRun", () => {
  it("is completed when every leg succeeded and nothing was skipped", () => {
    const summary = summarizeRun({
      id: "r1",
      status: "completed",
      totalAllocated: k(300_000_00),
      transactions: [leg("a", "success", 200_000_00), leg("b", "success", 100_000_00)],
    });
    expect(summary.outcome).toBe("completed");
    expect(summary.totalAllocated).toBe(300_000_00);
    expect(summary.legs.map((l) => l.name)).toEqual(["Leg a", "Leg b"]);
  });

  it("is processing while a beneficiary transfer is still in flight", () => {
    const summary = summarizeRun({
      id: "r2",
      transactions: [leg("a", "success", 10_00), leg("b", "processing", 20_00)],
    });
    expect(summary.outcome).toBe("processing");
    // No total from the API: sum the legs.
    expect(summary.totalAllocated).toBe(30_00);
  });

  it("is partial when a rule was skipped", () => {
    const summary = summarizeRun({
      id: "r3",
      status: "completed",
      transactions: [leg("a", "success", 10_00)],
      skipped: [{ ruleId: "x", ruleName: "Mum", reason: "INSUFFICIENT_BALANCE" }],
    });
    expect(summary.outcome).toBe("partial");
    expect(summary.skipped).toEqual([{ key: "x", name: "Mum", reason: "INSUFFICIENT_BALANCE" }]);
  });

  it("uses the live toWallets + toBeneficiaries total and fees (A35)", () => {
    const summary = summarizeRun({
      id: "r6",
      status: "completed",
      toWallets: k(500_000_00),
      toBeneficiaries: k(1_179_972_00),
      fees: k(100_00),
      transactions: [leg("a", "success", 500_000_00, "House rent Wallet")],
    });
    expect(summary.totalAllocated).toBe(1_679_972_00);
    expect(summary.fees).toBe(100_00);
  });

  it("is failed when nothing went through", () => {
    expect(summarizeRun({ id: "r4", transactions: [leg("a", "failed", 10_00)] }).outcome).toBe(
      "failed",
    );
    expect(summarizeRun({ id: "r5", status: "failed" }).outcome).toBe("failed");
  });
});

describe("skipReasonLabel", () => {
  it("turns codes into copy and keeps sentences", () => {
    expect(skipReasonLabel("INSUFFICIENT_BALANCE")).toBe("Not enough balance left");
    expect(skipReasonLabel("RULE_LIMIT_REACHED")).toBe("Rule limit reached");
    expect(skipReasonLabel("Beneficiary account is closed")).toBe("Beneficiary account is closed");
    expect(skipReasonLabel(null)).toBe("Skipped");
  });
});
