import { z } from "zod";
import { nullableKobo, optionalText } from "@/lib/api/schema-helpers";
import { apiDateSchema } from "@/lib/api/schema-helpers";
import { onboardingSchema } from "@/features/onboarding/schemas";

/**
 * Dashboard (api-analysis §4.8). Prose only upstream: "balance, split allocation, wallets
 * total, next split run, partition, onboarding". Every key is a guess until recorded (A6),
 * so everything is optional and the UI must render a section only when its data parses.
 */

export const partitionSliceSchema = z.looseObject({
  name: z.string().optional(),
  label: z.string().optional(),
  destinationType: z.string().optional(),
  amount: nullableKobo,
  percent: z.number().nullable().optional(),
  accentColor: optionalText,
});

export const nextSplitRunSchema = z.looseObject({
  date: optionalText,
  expectedAmount: nullableKobo,
  paydayDay: z.number().int().min(1).max(31).nullable().optional(),
});

export const dashboardSummarySchema = z.looseObject({
  balance: nullableKobo,
  salaryAccountStatus: optionalText,
  splitAllocation: z
    .looseObject({
      totalAllocated: nullableKobo,
      monthlySalary: nullableKobo,
      remainder: nullableKobo,
      percent: z.number().nullable().optional(),
    })
    .nullable()
    .optional(),
  walletsTotal: nullableKobo,
  walletCount: z.number().int().optional(),
  nextSplitRun: nextSplitRunSchema.nullable().optional(),
  partition: z.array(partitionSliceSchema).optional(),
  onboarding: onboardingSchema.optional(),
});

export type DashboardSummary = z.infer<typeof dashboardSummarySchema>;

/** One cash-flow bucket: `YYYY-MM` (monthly) or `YYYY-MM-DD` (daily) (A20). */
export const cashFlowBucketSchema = z.looseObject({
  period: z.string().optional(),
  date: z.string().optional(),
  month: z.string().optional(),
  label: z.string().optional(),
  salary: nullableKobo,
  inflow: nullableKobo,
  allocated: nullableKobo,
  outflow: nullableKobo,
});

export type CashFlowBucket = z.infer<typeof cashFlowBucketSchema>;

/**
 * `GET /dashboard/cash-flow`. Accepts a bare bucket array or `{ buckets | data, granularity? }`,
 * normalised to `{ granularity?, buckets }`.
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
    })
    .transform(({ granularity, buckets, data, from, to }) => ({
      granularity,
      from,
      to,
      buckets: buckets ?? data ?? [],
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
