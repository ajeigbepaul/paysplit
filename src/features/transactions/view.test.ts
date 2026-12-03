import { describe, expect, it } from "vitest";

import { transactionSchema } from "./schemas";
import {
  categoryLabel,
  signedAmount,
  transactionDateTime,
  transactionKind,
  transactionName,
  transactionTimestamp,
} from "./view";

const tx = (raw: Record<string, unknown>) => transactionSchema.parse({ id: "t1", ...raw });

describe("transaction view helpers", () => {
  it("tells salary, wallet and beneficiary entries apart", () => {
    expect(transactionKind(tx({ type: "salary_credit", signedAmount: 85_000_000 }))).toBe("salary");
    expect(transactionKind(tx({ type: "allocation", walletId: "w1", signedAmount: -100 }))).toBe(
      "wallet",
    );
    expect(transactionKind(tx({ type: "transfer", beneficiaryId: "b1" }))).toBe("beneficiary");
    expect(transactionKind(tx({ destination: { type: "wallet", name: "Rent" } }))).toBe("wallet");
    expect(transactionKind(tx({ signedAmount: 500 }))).toBe("salary");
  });

  it("reads the live payout and credit shapes (recorded 2026-12-03)", () => {
    const credit = tx({
      type: "salary_credit",
      title: "Transfer from United Nations",
      direction: "in",
      signedAmount: 600_000_000,
      category: null,
      destination: { type: "salary_account", id: null, name: "Salary Account" },
    });
    expect(transactionKind(credit)).toBe("salary");
    expect(transactionName(credit)).toBe("Transfer from United Nations");
    expect(categoryLabel(credit)).toBe("Salary");
    const payout = tx({
      type: "beneficiary_payout",
      title: "Transfer to Funke Adebayo",
      signedAmount: -50_000_000,
      category: { id: "c", name: "Investment", slug: "investment" },
      destination: { type: "beneficiary", name: "Funke Adebayo" },
    });
    expect(transactionKind(payout)).toBe("beneficiary");
    expect(categoryLabel(payout)).toBe("Investment");
    expect(signedAmount(payout)).toBe("-₦500,000");
  });

  it("names the entry from its description, destination or reference", () => {
    expect(transactionName(tx({ description: "Transfer to Funke Adebayo" }))).toBe(
      "Transfer to Funke Adebayo",
    );
    expect(transactionName(tx({ destination: { name: "Dec Trip Fund" } }))).toBe("Dec Trip Fund");
    expect(transactionName(tx({ reference: "PAY-1" }))).toBe("PAY-1");
  });

  it("formats dates in Lagos like Figma", () => {
    expect(transactionDateTime("2025-11-21T11:00:00Z")).toEqual({
      date: "Nov 21, 2025",
      time: "12:00PM",
    });
    expect(transactionTimestamp("2026-10-25T08:00:00Z")).toBe("Oct 25, 2026 at 09:00 AM");
    expect(transactionDateTime(null)).toBeNull();
  });

  it("signs money leaving the salary account", () => {
    expect(signedAmount(tx({ signedAmount: -85_000_000 }))).toBe("-₦850,000");
    expect(signedAmount(tx({ signedAmount: 85_000_000 }))).toBe("₦850,000");
    expect(signedAmount(tx({ amount: 5_050, direction: "out" }))).toBe("-₦50.50");
  });
});
