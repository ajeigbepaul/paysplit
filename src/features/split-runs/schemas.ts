import { z } from "zod";
import { pageQuerySchema, pageSchema } from "@/lib/api/pagination";
import { idSchema, nullableKobo, optionalText } from "@/lib/api/schema-helpers";
import { transactionSchema } from "@/features/transactions/schemas";

/**
 * Split runs (api-analysis §4.6). Run Now and automatic runs share one shape. Status
 * values are undocumented except a leg's `processing` (A8, A22): see `status.ts`.
 * Amounts are always shown exactly as the server reports them (ADR-0004).
 */

/** A rule that didn't fit (insufficient balance, paused beneficiary, …). */
export const skippedRuleSchema = z.looseObject({
  ruleId: optionalText,
  name: optionalText,
  ruleName: optionalText,
  reason: optionalText,
  amount: nullableKobo,
});

/** One leg of a run: a wallet allocation or a beneficiary transfer. */
export const splitRunLegSchema = transactionSchema.extend({
  ruleId: optionalText,
  ruleName: optionalText,
  destinationType: z.string().optional(),
});

export const splitRunSchema = z.looseObject({
  id: idSchema,
  status: z.string().optional(),
  /** `automatic` (salary credit ≥ half the expected salary) or `manual` (Run Now). */
  trigger: z.string().optional(),
  type: z.string().optional(),
  startingBalance: nullableKobo,
  totalAllocated: nullableKobo,
  totalAmount: nullableKobo,
  remainder: nullableKobo,
  /** Live shape (A35): what went to wallets and to beneficiaries, and transfer fees. */
  baseAmount: nullableKobo,
  toWallets: nullableKobo,
  toBeneficiaries: nullableKobo,
  fees: nullableKobo,
  createdAt: z.string().optional(),
  completedAt: optionalText,
  transactionCount: z.number().int().optional(),
  skippedCount: z.number().int().optional(),
});

export type SplitRun = z.infer<typeof splitRunSchema>;

export const splitRunPageSchema = pageSchema(splitRunSchema);

/** `GET /split-runs/{id}` and the `POST /split-runs` result. */
export const splitRunDetailSchema = splitRunSchema.extend({
  transactions: z.array(splitRunLegSchema).optional(),
  skipped: z.array(skippedRuleSchema).optional(),
});

export type SplitRunDetail = z.infer<typeof splitRunDetailSchema>;
export type SplitRunLeg = z.infer<typeof splitRunLegSchema>;

/**
 * `POST /split-runs` has no documented 200 body. Accept the run itself or
 * `{ run | splitRun, ... }`; `undefined` if the API sends nothing.
 */
export const runNowResponseSchema = z.union([
  splitRunDetailSchema,
  z
    .looseObject({
      run: splitRunDetailSchema.optional(),
      splitRun: splitRunDetailSchema.optional(),
    })
    .transform((data) => data.run ?? data.splitRun ?? null),
  z.undefined(),
]);

export const splitRunsQuerySchema = pageQuerySchema;
export type SplitRunsQuery = z.infer<typeof splitRunsQuerySchema>;
