import { z } from "zod";

/**
 * `onboarding` comes back from login, password/set, `/auth/me`, `PUT /setup/income`,
 * `POST /split-rules` and `/dashboard/summary` (API-FINDINGS A21). Its keys are
 * undocumented (A6): everything is optional until recorded from the sandbox.
 */

export const setupChecklistSchema = z.looseObject({
  income: z.boolean().optional(),
  wallet: z.boolean().optional(),
  beneficiary: z.boolean().optional(),
  splitRule: z.boolean().optional(),
});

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
  checklist: z.infer<typeof setupChecklistSchema> | undefined,
): SetupStep | null {
  if (!checklist) return SETUP_STEPS[0];
  return SETUP_STEPS.find((step) => checklist[step] !== true) ?? null;
}
