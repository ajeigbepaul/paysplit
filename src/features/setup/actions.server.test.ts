import { beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";

import { API_BASE } from "@/mocks/handlers";
import { server } from "@/mocks/server";
import { resetCookies } from "@/test/next-headers";

import {
  createSplitRuleAction,
  createWalletAction,
  resolveAccountAction,
  saveIncomeAction,
} from "./actions";

vi.mock("next/headers", () => import("@/test/next-headers"));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const WALLET_ID = "8f14e45f-ceea-467f-a0e6-7f1f3c1d2e3a";
const CATEGORY_ID = "c4ca4238-a0b9-4382-8dcc-509a6f75849b";

beforeEach(() => resetCookies({ ps_session: "jwt" }));

function capture(method: "put" | "post", path: string, response: object, status = 200) {
  const seen: { body?: unknown } = {};
  server.use(
    http[method](`${API_BASE}${path}`, async ({ request }) => {
      seen.body = await request.json();
      return HttpResponse.json(response, { status });
    }),
  );
  return seen;
}

describe("setup checklist Server Actions", () => {
  it("saves income with the typed naira converted to kobo", async () => {
    const seen = capture("put", "/setup/income", {
      income: { employerName: "Talent Nation", monthlyAmount: 85_000_000, paydayDay: 28 },
    });
    const result = await saveIncomeAction({
      employerName: " Talent Nation ",
      monthlyAmount: "₦850,000",
      paydayDay: "28",
    });
    expect(result.ok).toBe(true);
    expect(seen.body).toEqual({
      employerName: "Talent Nation",
      monthlyAmount: 85_000_000,
      paydayDay: 28,
    });
  });

  it("rejects an unreadable salary before calling the API", async () => {
    const result = await saveIncomeAction({
      employerName: "Talent Nation",
      monthlyAmount: "lots",
      paydayDay: "28",
    });
    expect(result).toMatchObject({
      ok: false,
      error: { fieldErrors: { monthlyAmount: [expect.stringMatching(/amount/i)] } },
    });
  });

  it("sends targetAmount: null for “No Targeted Amount”", async () => {
    const seen = capture("post", "/wallets", { id: WALLET_ID, name: "School fees" }, 201);
    const result = await createWalletAction({
      name: "School fees",
      categoryId: CATEGORY_ID,
      accentColor: "green",
      targetAmount: "1,500,000",
      noTarget: true,
    });
    expect(result).toEqual({ ok: true, data: { id: WALLET_ID } });
    expect(seen.body).toEqual({
      name: "School fees",
      categoryId: CATEGORY_ID,
      accentColor: "green",
      targetAmount: null,
    });
  });

  it("sends a wallet target in kobo", async () => {
    const seen = capture("post", "/wallets", { id: WALLET_ID, name: "School fees" }, 201);
    await createWalletAction({
      name: "School fees",
      categoryId: CATEGORY_ID,
      accentColor: "blue",
      targetAmount: "₦1,500,000",
    });
    expect(seen.body).toMatchObject({ targetAmount: 150_000_000 });
  });

  it("resolves an account name for the 10-digit number", async () => {
    capture("post", "/beneficiaries/resolve", {
      bankCode: "044",
      bankName: "Access bank",
      accountNumber: "0123456789",
      accountName: "Ali Dabbs",
    });
    const result = await resolveAccountAction({ bankCode: "044", accountNumber: "0123456789" });
    expect(result).toMatchObject({ ok: true, data: { accountName: "Ali Dabbs" } });
  });

  it("creates an active rule: fixed in kobo, percentage as a percent", async () => {
    const fixed = capture("post", "/split-rules", { rule: {} }, 201);
    await createSplitRuleAction({
      name: "Rent",
      priority: "10",
      destinationType: "wallet",
      walletId: WALLET_ID,
      method: "fixed",
      value: "₦30,000",
    });
    expect(fixed.body).toEqual({
      name: "Rent",
      priority: 10,
      destinationType: "wallet",
      walletId: WALLET_ID,
      method: "fixed",
      value: 3_000_000,
      status: "active",
    });

    const percent = capture("post", "/split-rules", { rule: {} }, 201);
    await createSplitRuleAction({
      name: "Rent",
      priority: "1",
      destinationType: "wallet",
      walletId: WALLET_ID,
      method: "percentage",
      value: "12.5",
    });
    expect(percent.body).toMatchObject({ method: "percentage", value: 12.5 });
  });

  it("explains a missing rule value inline", async () => {
    const result = await createSplitRuleAction({
      name: "Rent",
      priority: "10",
      destinationType: "wallet",
      walletId: WALLET_ID,
      method: "percentage",
      value: "",
    });
    expect(result).toMatchObject({
      ok: false,
      error: { fieldErrors: { value: [expect.any(String)] } },
    });
  });
});
