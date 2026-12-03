import { z } from "zod";

/**
 * `onboarding` comes back from login, password/set, `/auth/me`, `PUT /setup/income`,
 * `POST /split-rules` and `/dashboard/summary` (API-FINDINGS A21). Its keys are
 * undocumented (A6): everything is optional until recorded from the sandbox.
 */

/**
 * The live API names the checklist keys `salaryDateSet`, `hasWallet`, `hasBeneficiary`,
 * `hasSplitRule` and `completed` (recorded 2026-12-02); the older `income`/`wallet`/…
 * names are still accepted. Normalised to the four step names below plus `completed`.
 */
export const setupChecklistSchema = z
  .looseObject({
    income: z.boolean().optional(),
    wallet: z.boolean().optional(),
    beneficiary: z.boolean().optional(),
    splitRule: z.boolean().optional(),
    salaryDateSet: z.boolean().optional(),
    hasWallet: z.boolean().optional(),
    hasBeneficiary: z.boolean().optional(),
    hasSplitRule: z.boolean().optional(),
    completed: z.boolean().optional(),
  })
  .transform((raw) => {
    const income = raw.income ?? raw.salaryDateSet ?? false;
    const wallet = raw.wallet ?? raw.hasWallet ?? false;
    const beneficiary = raw.beneficiary ?? raw.hasBeneficiary ?? false;
    const splitRule = raw.splitRule ?? raw.hasSplitRule ?? false;
    return {
      income,
      wallet,
      beneficiary,
      splitRule,
      completed: raw.completed ?? (income && wallet && beneficiary && splitRule),
    };
  });

export type SetupChecklist = z.output<typeof setupChecklistSchema>;

export const onboardingSchema = z.looseObject({
  kycStatus: z.string().optional(),
  kycCompleted: z.boolean().optional(),
  setupCompleted: z.boolean().optional(),
  setupChecklist: setupChecklistSchema.optional(),
  progress: z.looseObject({ percent: z.number().min(0).max(100).optional() }).optional(),
  salaryAccountStatus: z.string().optional(),
  nextStep: z.string().nullable().optional(),
});

export type Onboarding = z.infer<typeof onboardingSchema>;

/** `GET /setup/progress`: drives the 4-step setup modal and the progress card. */
export const setupProgressSchema = z.looseObject({
  setupChecklist: setupChecklistSchema.optional(),
  progress: z
    .looseObject({
      percent: z.number().min(0).max(100).optional(),
      completed: z.number().int().min(0).optional(),
      total: z.number().int().min(0).optional(),
    })
    .optional(),
  onboarding: onboardingSchema.optional(),
});

export type SetupProgress = z.infer<typeof setupProgressSchema>;

/** The four setup steps, in order (setup income → wallet → beneficiary → rule). */
export const SETUP_STEPS = ["income", "wallet", "beneficiary", "splitRule"] as const;
export type SetupStep = (typeof SETUP_STEPS)[number];

/** The first incomplete setup step, or `null` when everything is done. */
export function nextSetupStep(
  checklist: Partial<Record<SetupStep, boolean>> | undefined,
): SetupStep | null {
  if (!checklist) return SETUP_STEPS[0];
  return SETUP_STEPS.find((step) => checklist[step] !== true) ?? null;
}
