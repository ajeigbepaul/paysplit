"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import {
  beneficiarySchema,
  createBeneficiaryRequestSchema,
  resolveAccountRequestSchema,
  resolveAccountResponseSchema,
  type ResolvedAccount,
} from "@/features/beneficiaries/schemas";
import { upsertIncomeRequestSchema } from "@/features/setup/schemas";
import { createSplitRuleRequestSchema } from "@/features/split-rules/schemas";
import { createWalletRequestSchema, walletSchema } from "@/features/wallets/schemas";
import { createAction, type ActionResult } from "@/lib/api/action";
import { endpoints } from "@/lib/api/endpoints";
import { apiFetch } from "@/lib/api/http";
import { positiveKoboInput } from "@/lib/api/schema-helpers";
import { parseNairaToKobo, parsePercent } from "@/lib/money";

/**
 * The four "Configure your Salary Partitions" steps (Figma setup checklist; API-FINDINGS
 * A21). Each step is one API call. On success the dashboard re-reads `/auth/me`, whose
 * `onboarding.setupChecklist` ticks the step off. Amounts arrive as the naira the user
 * typed and are converted to kobo here (ADR-0004).
 */

const DASHBOARD = "/dashboard";

/** "₦850,000" / "850000.50" → kobo, or a field error. */
const nairaInput = z
  .string()
  .trim()
  .min(1, "Enter an amount")
  .transform((value, ctx) => {
    const kobo = parseNairaToKobo(value);
    if (kobo === null) {
      ctx.addIssue({ code: "custom", message: "Enter an amount like 850,000" });
      return z.NEVER;
    }
    return kobo as number;
  })
  .pipe(positiveKoboInput);

// ---------------------------------------------------------------------------
// Step 1: income
// ---------------------------------------------------------------------------

const incomeFormSchema = upsertIncomeRequestSchema.extend({ monthlyAmount: nairaInput });

export const saveIncomeAction = createAction(incomeFormSchema, async (input, { token }) => {
  await apiFetch(endpoints.setup.income(), { method: "PUT", json: input, token });
  revalidatePath(DASHBOARD);
});

// ---------------------------------------------------------------------------
// Step 2: wallet
// ---------------------------------------------------------------------------

const walletFormSchema = createWalletRequestSchema
  .omit({ targetAmount: true })
  .extend({ targetAmount: z.string().optional(), noTarget: z.boolean().optional() })
  .transform((data, ctx) => {
    const { noTarget, targetAmount, ...rest } = data;
    if (noTarget || !targetAmount?.trim()) return { ...rest, targetAmount: null };
    const parsed = nairaInput.safeParse(targetAmount);
    if (!parsed.success) {
      ctx.addIssue({
        code: "custom",
        path: ["targetAmount"],
        message: parsed.error.issues[0]?.message ?? "Enter an amount",
      });
      return z.NEVER;
    }
    return { ...rest, targetAmount: parsed.data };
  });

export const createWalletAction = createAction(walletFormSchema, async (input, { token }) => {
  const wallet = await apiFetch(endpoints.wallets.list(), {
    method: "POST",
    json: input,
    token,
    schema: walletSchema,
  });
  revalidatePath(DASHBOARD);
  return { id: wallet.id };
});

// ---------------------------------------------------------------------------
// Step 3: beneficiary
// ---------------------------------------------------------------------------

/** "Ali Dabbs ✓": called once the 10th digit is typed. */
export const resolveAccountAction: (input: {
  bankCode: string;
  accountNumber: string;
}) => Promise<ActionResult<ResolvedAccount>> = createAction(
  resolveAccountRequestSchema,
  async (input, { token }) =>
    apiFetch(endpoints.beneficiaries.resolve(), {
      method: "POST",
      json: input,
      token,
      schema: resolveAccountResponseSchema,
    }),
);

const beneficiaryFormSchema = createBeneficiaryRequestSchema.transform(({ narration, ...rest }) =>
  narration ? { ...rest, narration } : rest,
);

export const createBeneficiaryAction = createAction(
  beneficiaryFormSchema,
  async (input, { token }) => {
    const beneficiary = await apiFetch(endpoints.beneficiaries.list(), {
      method: "POST",
      json: input,
      token,
      schema: beneficiarySchema,
    });
    revalidatePath(DASHBOARD);
    return { id: beneficiary.id };
  },
);

// ---------------------------------------------------------------------------
// Step 4: split rule
// ---------------------------------------------------------------------------

const ruleFormSchema = z
  .looseObject({ method: z.enum(["fixed", "percentage"]), value: z.string() })
  .transform((data, ctx) => {
    const raw = data.value.trim();
    const value = data.method === "fixed" ? parseNairaToKobo(raw) : raw ? parsePercent(raw) : null;
    if (value === null) {
      ctx.addIssue({
        code: "custom",
        path: ["value"],
        message:
          data.method === "fixed"
            ? "Enter an amount like 30,000"
            : "Enter a percentage like 20 or 12.5",
      });
      return z.NEVER;
    }
    return { ...data, value: value as number };
  })
  .pipe(createSplitRuleRequestSchema);

export const createSplitRuleAction = createAction(ruleFormSchema, async (input, { token }) => {
  await apiFetch(endpoints.splitRules.list(), {
    method: "POST",
    json: { ...input, status: input.status ?? "active" },
    token,
  });
  revalidatePath(DASHBOARD);
});
