import { describe, expect, it } from "vitest";
import type { z } from "zod";
import * as account from "@/mocks/fixtures/account";
import * as finance from "@/mocks/fixtures/finance";
import * as reference from "@/mocks/fixtures/reference";
import { meResponseSchema, sessionResponseSchema } from "@/features/auth/schemas";
import {
  banksSchema,
  beneficiaryDetailSchema,
  beneficiaryPageSchema,
  beneficiaryTransactionPageSchema,
  resolveAccountResponseSchema,
} from "@/features/beneficiaries/schemas";
import { categoriesSchema } from "@/features/categories/schemas";
import { cashFlowSchema, dashboardSummarySchema } from "@/features/dashboard/schemas";
import { countriesSchema, kycStatusSchema } from "@/features/kyc/schemas";
import { notificationPageSchema } from "@/features/notifications/schemas";
import { setupProgressSchema } from "@/features/onboarding/schemas";
import { salaryAccountSchema } from "@/features/salary-account/schemas";
import { notificationPreferencesSchema, profileSchema } from "@/features/settings/schemas";
import { incomeResponseSchema } from "@/features/setup/schemas";
import {
  splitRulePageSchema,
  splitRuleSchema,
  splitRulesSummarySchema,
} from "@/features/split-rules/schemas";
import { splitRunDetailSchema, splitRunPageSchema } from "@/features/split-runs/schemas";
import { transactionDetailSchema, transactionPageSchema } from "@/features/transactions/schemas";
import {
  accentColorsSchema,
  walletDetailSchema,
  walletListSchema,
  walletTransactionPageSchema,
} from "@/features/wallets/schemas";

/**
 * Every GET fixture must parse with the schema its endpoint is read with (ADR-0006, ADR-0009).
 * When real sandbox payloads replace the synthetic fixtures, this is the test that tells us
 * which schemas need to change.
 */
const contracts: [endpoint: string, schema: z.ZodType, fixture: unknown][] = [
  ["GET /categories (real)", categoriesSchema, reference.categories],
  ["GET /kyc/countries (real)", countriesSchema, reference.countries],
  ["GET /banks", banksSchema, reference.banks],
  ["GET /wallets/accent-colors", accentColorsSchema, reference.accentColors],
  ["GET /auth/me", meResponseSchema, account.me],
  ["POST /auth/login", sessionResponseSchema, account.sessionResponse],
  ["GET /kyc/status", kycStatusSchema, account.kycStatus],
  ["GET /salary-account", salaryAccountSchema, account.salaryAccount],
  ["GET /setup/income", incomeResponseSchema, account.income],
  ["GET /setup/income (unset)", incomeResponseSchema, null],
  ["GET /setup/progress", setupProgressSchema, account.setupProgress],
  ["GET /users/me/profile", profileSchema, account.profile],
  [
    "GET /users/me/notification-preferences",
    notificationPreferencesSchema,
    account.notificationPreferences,
  ],
  ["GET /wallets", walletListSchema, finance.wallets],
  ["GET /wallets/{id}", walletDetailSchema, finance.walletDetail],
  ["GET /wallets/activity", walletTransactionPageSchema, finance.walletActivity],
  ["GET /wallets/{id}/transactions", walletTransactionPageSchema, finance.walletTransactions],
  ["GET /beneficiaries", beneficiaryPageSchema, finance.beneficiaries],
  ["GET /beneficiaries/{id}", beneficiaryDetailSchema, finance.beneficiaryDetail],
  [
    "GET /beneficiaries/{id}/transactions",
    beneficiaryTransactionPageSchema,
    finance.beneficiaryTransactions,
  ],
  ["POST /beneficiaries/resolve", resolveAccountResponseSchema, finance.resolvedAccount],
  ["GET /split-rules/summary", splitRulesSummarySchema, finance.splitRulesSummary],
  ["GET /split-rules", splitRulePageSchema, finance.splitRules],
  ["GET /split-rules/{id}", splitRuleSchema, finance.ruleEmergency],
  ["GET /split-runs", splitRunPageSchema, finance.splitRuns],
  ["GET /split-runs/{id}", splitRunDetailSchema, finance.splitRunDetail],
  ["GET /transactions", transactionPageSchema, finance.transactions],
  ["GET /transactions/{id}", transactionDetailSchema, finance.transactionDetail],
  [
    "GET /dashboard/summary",
    dashboardSummarySchema,
    { ...finance.dashboardSummary, onboarding: account.onboarding },
  ],
  ["GET /dashboard/cash-flow", cashFlowSchema, finance.cashFlow],
  ["GET /notifications", notificationPageSchema, finance.notifications],
];

describe("fixtures match their response schemas", () => {
  it.each(contracts)("%s", (_endpoint, schema, fixture) => {
    const result = schema.safeParse(fixture);
    expect(result.error?.issues ?? []).toEqual([]);
  });
});

describe("response normalisation", () => {
  it("normalises the login token key", () => {
    for (const key of ["accessToken", "token", "access_token"]) {
      const parsed = sessionResponseSchema.parse({ [key]: "t0k3n", user: account.user });
      expect(parsed.token).toBe("t0k3n");
    }
    expect(sessionResponseSchema.safeParse({ user: account.user }).success).toBe(false);
  });

  it("accepts /auth/me with the user flat at the top level", () => {
    const parsed = meResponseSchema.parse({ ...account.user, onboarding: account.onboarding });
    expect(parsed.user.email).toBe(account.user.email);
    expect(parsed.onboarding?.progress?.percent).toBe(100);
  });

  it("lifts unreadCount onto the notifications page, from the top level or meta", () => {
    expect(notificationPageSchema.parse(finance.notifications).unreadCount).toBe(1);
    const inMeta = { data: [], meta: { page: 1, limit: 10, total: 0, unreadCount: 4 } };
    expect(notificationPageSchema.parse(inMeta).unreadCount).toBe(4);
  });

  it("normalises cash flow from a bare array", () => {
    const parsed = cashFlowSchema.parse([{ date: "2026-11-01", salary: 100 }]);
    expect(parsed.buckets).toHaveLength(1);
    expect(parsed.granularity).toBeUndefined();
  });

  it("rejects float money: amounts must be integer kobo", () => {
    const result = salaryAccountSchema.safeParse({ ...account.salaryAccount, balance: 125000.5 });
    expect(result.success).toBe(false);
  });

  it("keeps unknown keys (tolerant parsing)", () => {
    const parsed = walletDetailSchema.parse({ ...finance.walletDetail, somethingNew: 1 });
    expect(parsed).toHaveProperty("somethingNew", 1);
  });
});
