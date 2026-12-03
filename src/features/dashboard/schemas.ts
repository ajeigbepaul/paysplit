import { z } from "zod";
import { nullableKobo, optionalText } from "@/lib/api/schema-helpers";
import { apiDateSchema } from "@/lib/api/schema-helpers";
import { onboardingSchema } from "@/features/onboarding/schemas";

/**
 * Dashboard (api-analysis §4.8). Prose only upstream: "balance, split allocation, wallets
 * total, next split run, partition, onboarding". Every key is a guess until recorded (A6),
 * so everything is optional and the UI must render a section only when its data parses.
 */

const salaryAccountSummarySchema = z.looseObject({
  status: optionalText,
  accountNumber: optionalText,
  maskedAccountNumber: optionalText,
  accountName: optionalText,
  bankName: optionalText,
  accounts: z
    .array(
      z.looseObject({
        bankName: optionalText,
        accountNumber: optionalText,
        accountName: optionalText,
      }),
    )
    .nullable()
    .optional(),
  actionRequired: optionalText,
  balance: nullableKobo,
});

/**
 * `GET /dashboard/summary`, recorded from the sandbox 2026-12-03 (A30): salary account,
 * income, split allocation, wallets total, next split run, partition and onboarding.
 */
export const dashboardSummarySchema = z.looseObject({
  firstName: optionalText,
  tier: z.number().int().nullable().optional(),
  salaryAccount: salaryAccountSummarySchema.nullable().optional(),
  income: z
    .looseObject({
      employerName: optionalText,
      monthlyAmount: nullableKobo,
      paydayDay: z.number().int().nullable().optional(),
      paydayLabel: optionalText,
      nextPayday: optionalText,
    })
    .nullable()
    .optional(),
  splitAllocation: z
    .looseObject({
      amount: nullableKobo,
      activeRules: z.number().int().nullable().optional(),
      percentOfSalary: z.number().nullable().optional(),
    })
    .nullable()
    .optional(),
  wallets: z
    .looseObject({
      total: nullableKobo,
      activeCount: z.number().int().nullable().optional(),
      withTargetCount: z.number().int().nullable().optional(),
    })
    .nullable()
    .optional(),
  nextSplitRun: z
    .looseObject({ date: optionalText, fundStatus: optionalText })
    .nullable()
    .optional(),
  partition: z
    .looseObject({
      baselineSalary: nullableKobo,
      toWallets: nullableKobo,
      toBeneficiaries: nullableKobo,
      remaining: nullableKobo,
      remainingPercent: z.number().nullable().optional(),
    })
    .nullable()
    .optional(),
  unreadNotifications: z.number().int().nullable().optional(),
  onboarding: onboardingSchema.optional(),
});

export type DashboardSummary = z.infer<typeof dashboardSummarySchema>;

/**
 * One cash-flow bucket: `YYYY-MM` (monthly) or `YYYY-MM-DD` (daily) (A20). Live keys:
 * `inflow`, `toWallets`, `toBeneficiaries`, `movedBack` (kobo).
 */
export const cashFlowBucketSchema = z.looseObject({
  period: z.string().optional(),
  date: z.string().optional(),
  month: z.string().optional(),
  label: z.string().optional(),
  inflow: nullableKobo,
  toWallets: nullableKobo,
  toBeneficiaries: nullableKobo,
  movedBack: nullableKobo,
  salary: nullableKobo,
  allocated: nullableKobo,
  outflow: nullableKobo,
});

export type CashFlowBucket = z.infer<typeof cashFlowBucketSchema>;

/**
 * `GET /dashboard/cash-flow`. Accepts a bare bucket array or `{ buckets | data, granularity? }`,
 * normalised to `{ granularity?, buckets, totals?, monthOverMonth? }`.
 */
export const cashFlowSchema = z.preprocess(
  (raw) => (Array.isArray(raw) ? { buckets: raw } : raw),
  z
    .looseObject({
      granularity: z.string().optional(),
      buckets: z.array(cashFlowBucketSchema).optional(),
      data: z.array(cashFlowBucketSchema).optional(),
      from: optionalText,
      to: optionalText,
      totals: cashFlowBucketSchema.nullable().optional(),
      monthOverMonth: z
        .looseObject({
          current: nullableKobo,
          previous: nullableKobo,
          changePercent: z.number().nullable().optional(),
        })
        .nullable()
        .optional(),
    })
    .transform(({ granularity, buckets, data, from, to, totals, monthOverMonth }) => ({
      granularity,
      from,
      to,
      buckets: buckets ?? data ?? [],
      totals: totals ?? null,
      monthOverMonth: monthOverMonth ?? null,
    })),
);

export type CashFlow = z.infer<typeof cashFlowSchema>;

/** The key a bucket is plotted on, whichever field the API uses. */
export function cashFlowBucketKey(bucket: CashFlowBucket): string | undefined {
  return bucket.period ?? bucket.date ?? bucket.month ?? bucket.label;
}

/** Both or neither; inclusive Lagos dates. Daily buckets when the range is ≤ 62 days. */
export const cashFlowQuerySchema = z
  .object({ from: apiDateSchema.optional(), to: apiDateSchema.optional() })
  .refine((q) => (q.from === undefined) === (q.to === undefined), {
    message: "Choose both a start and an end date",
    path: ["to"],
  })
  .refine((q) => !q.from || !q.to || q.from <= q.to, {
    message: "The start date must be on or before the end date",
    path: ["to"],
  });

export type CashFlowQuery = z.infer<typeof cashFlowQuerySchema>;
