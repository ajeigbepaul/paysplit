import { z } from "zod";
import { koboSchema, positiveKoboInput } from "@/lib/api/schema-helpers";
import { onboardingSchema } from "@/features/onboarding/schemas";

/** Salary income source (api-analysis §4.1). Also edited from Profile & Settings. */

export const PAYDAY_MIN = 1;
/** 31 means "the last day" in short months (PRD FR-08). */
export const PAYDAY_MAX = 31;

export const paydayDaySchema = z.coerce
  .number()
  .int("Choose a day of the month")
  .min(PAYDAY_MIN, "Choose a day from 1 to 31")
  .max(PAYDAY_MAX, "Choose a day from 1 to 31");

/** `PUT /setup/income` (UpsertIncomeDto). `monthlyAmount` is kobo. */
export const upsertIncomeRequestSchema = z.object({
  employerName: z
    .string()
    .trim()
    .min(1, "Enter your employer's name")
    .max(120, "Use at most 120 characters"),
  monthlyAmount: positiveKoboInput,
  paydayDay: paydayDaySchema,
});

export type UpsertIncomeRequest = z.infer<typeof upsertIncomeRequestSchema>;

export const incomeSchema = z.looseObject({
  employerName: z.string(),
  monthlyAmount: koboSchema,
  paydayDay: z.number().int().min(PAYDAY_MIN).max(PAYDAY_MAX),
  nextPayday: z.string().nullable().optional(),
  updatedAt: z.string().nullable().optional(),
});

export type Income = z.infer<typeof incomeSchema>;

/**
 * `GET /setup/income`: `{ income: null }` until set (recorded 2026-12-02). A bare
 * income object or `null` is accepted too.
 */
export const incomeResponseSchema = z.preprocess(
  (raw) => (raw && typeof raw === "object" && "income" in raw ? raw.income : raw),
  incomeSchema.nullable(),
);

/** `PUT /setup/income` → `{ income, onboarding }`. */
export const upsertIncomeResponseSchema = z.looseObject({
  income: incomeSchema,
  onboarding: onboardingSchema.optional(),
});

export { setupProgressSchema } from "@/features/onboarding/schemas";
