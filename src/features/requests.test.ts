import { describe, expect, it } from "vitest";
import {
  changePasswordRequestSchema,
  loginRequestSchema,
  setPasswordRequestSchema,
  signupRequestSchema,
  verifyCodeRequestSchema,
} from "@/features/auth/schemas";
import {
  createBeneficiaryRequestSchema,
  resolveAccountRequestSchema,
  updateBeneficiaryRequestSchema,
} from "@/features/beneficiaries/schemas";
import { cashFlowQuerySchema } from "@/features/dashboard/schemas";
import {
  internationalIdentityRequestSchema,
  livenessRequestSchema,
  nigeriaIdentityRequestSchema,
} from "@/features/kyc/schemas";
import { notificationsQuerySchema } from "@/features/notifications/schemas";
import { profileImageRequestSchema } from "@/features/settings/schemas";
import { upsertIncomeRequestSchema } from "@/features/setup/schemas";
import {
  createSplitRuleRequestSchema,
  updateSplitRuleRequestSchema,
} from "@/features/split-rules/schemas";
import { transactionsQuerySchema } from "@/features/transactions/schemas";
import { createWalletRequestSchema, moveWalletFundsSchemaFor } from "@/features/wallets/schemas";
import { PASSWORD_RULES, passwordSchema } from "@/lib/api/schema-helpers";

const UUID = "748e79a9-dddf-4f0d-9a5f-2883f6a25083";
const STRONG = "Str0ng!pass";

const file = (type: string, bytes: number, name = "upload") =>
  new File([new Uint8Array(bytes)], name, { type });

describe("password rules (SetPasswordDto, ChangePasswordDto)", () => {
  it.each([
    ["short", "Ab1!"],
    ["no uppercase", "str0ng!pass"],
    ["no lowercase", "STR0NG!PASS"],
    ["no digit", "Strong!pass"],
    ["no special character", "Str0ngpass1"],
  ])("rejects a password with %s", (_case, password) => {
    expect(passwordSchema.safeParse(password).success).toBe(false);
  });

  it("accepts a password that meets every rule", () => {
    expect(passwordSchema.safeParse(STRONG).success).toBe(true);
    expect(PASSWORD_RULES.every((rule) => rule.test(STRONG))).toBe(true);
  });
});

describe("auth forms", () => {
  it("signup details are name and email only", () => {
    const parsed = signupRequestSchema.parse({
      firstName: "Ada",
      lastName: "Okafor",
      email: "ada@example.com",
      password: STRONG,
    });
    expect(parsed).toEqual({ firstName: "Ada", lastName: "Okafor", email: "ada@example.com" });
  });

  it("email verification needs a 6-digit code", () => {
    const email = "ada@example.com";
    expect(verifyCodeRequestSchema.safeParse({ email, code: "123456" }).success).toBe(true);
    expect(verifyCodeRequestSchema.safeParse({ email, code: "12345" }).success).toBe(false);
    expect(verifyCodeRequestSchema.safeParse({ email, code: "12345a" }).success).toBe(false);
  });

  it("create password requires matching, strong passwords", () => {
    expect(
      setPasswordRequestSchema.safeParse({ password: STRONG, confirmPassword: STRONG }).success,
    ).toBe(true);
    const mismatch = setPasswordRequestSchema.safeParse({
      password: STRONG,
      confirmPassword: "Other1!pass",
    });
    expect(mismatch.error?.issues[0]?.path).toEqual(["confirmPassword"]);
    expect(
      setPasswordRequestSchema.safeParse({ password: "weak", confirmPassword: "weak" }).success,
    ).toBe(false);
  });

  it("login defaults rememberMe to false and trims the email", () => {
    expect(loginRequestSchema.parse({ email: " ada@example.com ", password: "x" })).toEqual({
      email: "ada@example.com",
      password: "x",
      rememberMe: false,
    });
  });

  it("change password rejects reusing the current password", () => {
    const result = changePasswordRequestSchema.safeParse({
      currentPassword: STRONG,
      newPassword: STRONG,
      confirmPassword: STRONG,
    });
    expect(result.error?.issues.map((i) => i.path.join("."))).toContain("newPassword");
  });
});

describe("KYC requests", () => {
  it("BVN/NIN must be exactly 11 digits", () => {
    expect(
      nigeriaIdentityRequestSchema.safeParse({ method: "bvn", idNumber: "22345678901" }).success,
    ).toBe(true);
    expect(
      nigeriaIdentityRequestSchema.safeParse({ method: "nin", idNumber: "2234567890" }).success,
    ).toBe(false);
    expect(
      nigeriaIdentityRequestSchema.safeParse({ method: "passport", idNumber: "22345678901" })
        .success,
    ).toBe(false);
  });

  it("documents and selfies are PNG/JPG up to 2 MB", () => {
    const ok = file("image/jpeg", 1024);
    expect(
      internationalIdentityRequestSchema.safeParse({ documentType: "passport", front: ok }).success,
    ).toBe(true);
    expect(
      livenessRequestSchema.safeParse({ selfie: file("image/png", 2 * 1024 * 1024) }).success,
    ).toBe(true);
    expect(
      livenessRequestSchema.safeParse({ selfie: file("image/png", 2 * 1024 * 1024 + 1) }).success,
    ).toBe(false);
    expect(livenessRequestSchema.safeParse({ selfie: file("image/webp", 10) }).success).toBe(false);
    expect(livenessRequestSchema.safeParse({}).success).toBe(false);
  });

  it("avatars allow WebP and are capped at 4 MB (A27)", () => {
    expect(
      profileImageRequestSchema.safeParse({ image: file("image/webp", 4 * 1024 * 1024) }).success,
    ).toBe(true);
    expect(
      profileImageRequestSchema.safeParse({ image: file("image/webp", 4 * 1024 * 1024 + 1) })
        .success,
    ).toBe(false);
  });
});

describe("setup income", () => {
  it("accepts payday 1–31 and kobo amounts", () => {
    const ok = { employerName: "Konga", monthlyAmount: 85_000_000, paydayDay: "31" };
    expect(upsertIncomeRequestSchema.parse(ok).paydayDay).toBe(31);
    expect(upsertIncomeRequestSchema.safeParse({ ...ok, paydayDay: 32 }).success).toBe(false);
    expect(upsertIncomeRequestSchema.safeParse({ ...ok, paydayDay: 0 }).success).toBe(false);
    expect(upsertIncomeRequestSchema.safeParse({ ...ok, monthlyAmount: 850.5 }).success).toBe(
      false,
    );
    expect(
      upsertIncomeRequestSchema.safeParse({ ...ok, employerName: "x".repeat(121) }).success,
    ).toBe(false);
  });
});

describe("wallets", () => {
  const base = { name: "Emergency", categoryId: UUID, accentColor: "green" };

  it("validates name length, category and colour", () => {
    expect(createWalletRequestSchema.safeParse(base).success).toBe(true);
    expect(createWalletRequestSchema.safeParse({ ...base, targetAmount: null }).success).toBe(true);
    expect(createWalletRequestSchema.safeParse({ ...base, name: "x".repeat(61) }).success).toBe(
      false,
    );
    expect(createWalletRequestSchema.safeParse({ ...base, categoryId: "nope" }).success).toBe(
      false,
    );
    expect(createWalletRequestSchema.safeParse({ ...base, accentColor: "black" }).success).toBe(
      false,
    );
    expect(createWalletRequestSchema.safeParse({ ...base, targetAmount: 0 }).success).toBe(false);
  });

  it("move amount must fit the available balance (A24)", () => {
    const schema = moveWalletFundsSchemaFor(5_000);
    expect(schema.safeParse({ amount: 5_000 }).success).toBe(true);
    expect(schema.safeParse({ amount: 5_001 }).success).toBe(false);
    expect(schema.safeParse({ amount: 0 }).success).toBe(false);
  });
});

describe("beneficiaries", () => {
  it("account numbers are 10-digit NUBANs", () => {
    expect(
      resolveAccountRequestSchema.safeParse({ bankCode: "058", accountNumber: "0123452345" })
        .success,
    ).toBe(true);
    expect(
      resolveAccountRequestSchema.safeParse({ bankCode: "058", accountNumber: "012345234" })
        .success,
    ).toBe(false);
  });

  it("narration is at most 100 characters and the account name is never sent", () => {
    const base = { bankCode: "058", accountNumber: "0123452345", categoryId: UUID };
    expect(
      createBeneficiaryRequestSchema.safeParse({ ...base, narration: "x".repeat(101) }).success,
    ).toBe(false);
    const parsed = createBeneficiaryRequestSchema.parse({ ...base, accountName: "Injected" });
    expect(parsed).not.toHaveProperty("accountName");
  });

  it("only category, narration and status are editable", () => {
    const parsed = updateBeneficiaryRequestSchema.parse({
      status: "paused",
      narration: null,
      accountNumber: "1",
    });
    expect(parsed).toEqual({ status: "paused", narration: null });
  });
});

describe("split rules", () => {
  const wallet = { name: "Emergency", priority: 1, destinationType: "wallet", walletId: UUID };

  it("priority is 1–100 (A16)", () => {
    const ok = { ...wallet, method: "percentage", value: 20 };
    expect(createSplitRuleRequestSchema.safeParse({ ...ok, priority: 100 }).success).toBe(true);
    expect(createSplitRuleRequestSchema.safeParse({ ...ok, priority: 0 }).success).toBe(false);
    expect(createSplitRuleRequestSchema.safeParse({ ...ok, priority: 101 }).success).toBe(false);
    expect(createSplitRuleRequestSchema.safeParse({ ...ok, priority: 1.5 }).success).toBe(false);
  });

  it("requires the id that matches the destination type", () => {
    const result = createSplitRuleRequestSchema.safeParse({
      ...wallet,
      walletId: undefined,
      method: "fixed",
      value: 100,
    });
    expect(result.error?.issues.map((i) => i.path.join("."))).toContain("walletId");
    const both = createSplitRuleRequestSchema.safeParse({
      ...wallet,
      beneficiaryId: UUID,
      method: "fixed",
      value: 1,
    });
    expect(both.success).toBe(false);
  });

  it("fixed values are positive whole kobo; percentages are 0–100 with ≤2 dp", () => {
    const check = (method: string, value: number) =>
      createSplitRuleRequestSchema.safeParse({ ...wallet, method, value }).success;
    expect(check("fixed", 5_000_000)).toBe(true);
    expect(check("fixed", 50.5)).toBe(false);
    expect(check("fixed", 0)).toBe(false);
    expect(check("percentage", 12.5)).toBe(true);
    expect(check("percentage", 100)).toBe(true);
    expect(check("percentage", 12.345)).toBe(false);
    expect(check("percentage", 0)).toBe(false);
    expect(check("percentage", 100.01)).toBe(false);
  });

  it("updates send method and value together", () => {
    expect(updateSplitRuleRequestSchema.safeParse({ status: "paused" }).success).toBe(true);
    expect(updateSplitRuleRequestSchema.safeParse({ method: "fixed", value: 100 }).success).toBe(
      true,
    );
    expect(updateSplitRuleRequestSchema.safeParse({ value: 100 }).success).toBe(false);
    expect(updateSplitRuleRequestSchema.safeParse({ method: "percentage" }).success).toBe(false);
  });
});

describe("list queries", () => {
  it("transactions: defaults, date format and order", () => {
    expect(transactionsQuerySchema.parse({})).toEqual({
      page: 1,
      limit: 10,
      type: "all",
      direction: "all",
    });
    expect(transactionsQuerySchema.parse({ page: "2", limit: "100" })).toMatchObject({
      page: 2,
      limit: 100,
    });
    expect(transactionsQuerySchema.safeParse({ limit: 101 }).success).toBe(false);
    expect(transactionsQuerySchema.safeParse({ from: "2026-02-30" }).success).toBe(false);
    expect(
      transactionsQuerySchema.safeParse({ from: "2026-03-01", to: "2026-02-01" }).success,
    ).toBe(false);
  });

  it("cash flow needs both dates or neither", () => {
    expect(cashFlowQuerySchema.safeParse({}).success).toBe(true);
    expect(cashFlowQuerySchema.safeParse({ from: "2026-01-01" }).success).toBe(false);
    expect(cashFlowQuerySchema.safeParse({ from: "2026-01-01", to: "2026-02-01" }).success).toBe(
      true,
    );
  });

  it("notifications parse unreadOnly from the URL", () => {
    expect(notificationsQuerySchema.parse({ unreadOnly: "true" }).unreadOnly).toBe(true);
    expect(notificationsQuerySchema.parse({}).unreadOnly).toBe(false);
  });
});
