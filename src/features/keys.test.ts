import { describe, expect, it } from "vitest";
import { authKeys, authTags } from "@/features/auth/keys";
import { bankKeys, beneficiaryKeys, beneficiaryTags } from "@/features/beneficiaries/keys";
import { categoryKeys, categoryTags } from "@/features/categories/keys";
import { dashboardKeys, dashboardTags } from "@/features/dashboard/keys";
import { kycKeys, kycTags } from "@/features/kyc/keys";
import { notificationKeys, notificationTags } from "@/features/notifications/keys";
import { onboardingKeys, onboardingTags } from "@/features/onboarding/keys";
import { salaryAccountKeys, salaryAccountTags } from "@/features/salary-account/keys";
import { settingsKeys, settingsTags } from "@/features/settings/keys";
import { setupKeys, setupTags } from "@/features/setup/keys";
import { splitRuleKeys, splitRuleTags } from "@/features/split-rules/keys";
import { splitRunKeys, splitRunTags } from "@/features/split-runs/keys";
import { transactionKeys, transactionTags } from "@/features/transactions/keys";
import { walletKeys, walletTags } from "@/features/wallets/keys";

const USER = "u1";
const ID = "x1";
const page = { page: 1, limit: 10 } as const;

/** Every query key a feature exposes, built with sample arguments. */
const keys = [
  authKeys.me(),
  onboardingKeys.current(),
  onboardingKeys.setupProgress(),
  setupKeys.income(),
  kycKeys.status(),
  kycKeys.countries(),
  categoryKeys.all,
  salaryAccountKeys.detail(),
  walletKeys.list(),
  walletKeys.accentColors(),
  walletKeys.activity({ ...page, direction: "all" }),
  walletKeys.detail(ID),
  walletKeys.transactions(ID, { ...page, filter: "all" }),
  bankKeys.all,
  bankKeys.resolve({ bankCode: "058", accountNumber: "0123452345" }),
  beneficiaryKeys.list({ ...page, status: "all" }),
  beneficiaryKeys.detail(ID),
  beneficiaryKeys.transactions(ID, page),
  splitRuleKeys.summary(),
  splitRuleKeys.list({ ...page, status: "all" }),
  splitRuleKeys.detail(ID),
  splitRunKeys.list(page),
  splitRunKeys.detail(ID),
  transactionKeys.list({ ...page, type: "all", direction: "all" }),
  transactionKeys.recent(),
  transactionKeys.detail(ID),
  dashboardKeys.summary(),
  dashboardKeys.cashFlow({}),
  notificationKeys.list({ ...page, unreadOnly: false }),
  notificationKeys.unreadCount(),
  settingsKeys.profile(),
  settingsKeys.notificationPreferences(),
];

/** Every per-user cache tag. */
const userTags = [
  authTags.me(USER),
  onboardingTags.current(USER),
  onboardingTags.setupProgress(USER),
  setupTags.income(USER),
  setupTags.progress(USER),
  kycTags.status(USER),
  salaryAccountTags.detail(USER),
  walletTags.all(USER),
  walletTags.detail(USER, ID),
  beneficiaryTags.all(USER),
  beneficiaryTags.detail(USER, ID),
  splitRuleTags.all(USER),
  splitRuleTags.detail(USER, ID),
  splitRunTags.all(USER),
  splitRunTags.detail(USER, ID),
  transactionTags.all(USER),
  transactionTags.detail(USER, ID),
  dashboardTags.summary(USER),
  dashboardTags.cashFlow(USER),
  notificationTags.all(USER),
  settingsTags.profile(USER),
  settingsTags.notificationPreferences(USER),
];

describe("query keys and cache tags (ADR-0005)", () => {
  it("query keys are unique", () => {
    const serialised = keys.map((key) => JSON.stringify(key));
    expect(new Set(serialised).size).toBe(serialised.length);
  });

  it("nested keys share their feature prefix, so one invalidation covers them", () => {
    expect(walletKeys.transactions(ID, { ...page, filter: "all" }).slice(0, 3)).toEqual(
      walletKeys.detail(ID),
    );
    expect(transactionKeys.list({ ...page, type: "all", direction: "all" }).slice(0, 2)).toEqual(
      transactionKeys.lists(),
    );
    expect(setupKeys.progress().slice(0, 1)).toEqual(onboardingKeys.all);
  });

  it("every per-user tag is scoped to the user", () => {
    for (const tag of userTags) expect(tag).toMatch(/^user:u1:/);
    expect(new Set(userTags.filter((t) => t !== authTags.me(USER))).size).toBeGreaterThan(15);
  });

  it("shared reference tags carry no user identity", () => {
    expect(categoryTags.all).toBe("ref:categories");
    expect(kycTags.countries).toBe("ref:countries");
  });
});
