import { z } from "zod";
import { MAX_KOBO, parsePercent } from "@/lib/money";
import { pageQuerySchema, pageSchema } from "@/lib/api/pagination";
import { idSchema, nullableKobo, optionalText, uuidSchema } from "@/lib/api/schema-helpers";
import { onboardingSchema } from "@/features/onboarding/schemas";

/** Split rules (api-analysis §4.5; A15, A16, A17; ADR-0004). */

export const DESTINATION_TYPES = ["wallet", "beneficiary"] as const;
export const ALLOCATION_METHODS = ["fixed", "percentage"] as const;
export const RULE_STATUSES = ["active", "paused"] as const;
export const RULE_STATUS_FILTERS = ["all", ...RULE_STATUSES] as const;

/** The API accepts 1–100 (A16). The UI suggests 1–10 but accepts the full range. */
export const PRIORITY_MIN = 1;
export const PRIORITY_MAX = 100;
export const SUGGESTED_PRIORITIES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

// ---------------------------------------------------------------------------
// Responses
// ---------------------------------------------------------------------------

export const ruleDestinationSchema = z.looseObject({
  id: idSchema.optional(),
  type: z.string().optional(),
  name: z.string().optional(),
  /** Live: "House rent (wallet)" / "Name (Bank)" (A33). */
  label: optionalText,
  /** Live: the wallet's hex, null for beneficiaries (A33). */
  color: optionalText,
  accentColor: z.string().optional(),
  paused: z.boolean().optional(),
  accountNumber: optionalText,
  bankName: optionalText,
});

export const splitRuleSchema = z.looseObject({
  id: idSchema,
  name: z.string(),
  priority: z.number().int(),
  destinationType: z.string(),
  walletId: optionalText,
  beneficiaryId: optionalText,
  destination: ruleDestinationSchema.nullable().optional(),
  method: z.string(),
  /** Kobo when `fixed`; percent (≤ 2 dp) when `percentage`. */
  value: z.number(),
  /** Live: "₦500,000.00" or "20%" (A33). */
  displayValue: optionalText,
  status: z.string(),
  /** Amount at the current baseline (live `plannedAmount`, A33). */
  plannedAmount: nullableKobo,
  projectedAmount: nullableKobo,
  /** Live: kobo split by this rule this calendar month (A33). */
  allocatedThisMonth: nullableKobo,
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export type SplitRule = z.infer<typeof splitRuleSchema>;

export const splitRulePageSchema = pageSchema(splitRuleSchema);

/** One segment of the allocation bar. */
export const allocationSegmentSchema = z.looseObject({
  ruleId: optionalText,
  name: z.string().optional(),
  /** Live: the wallet or beneficiary name, shown in the legend (A33). */
  destinationName: optionalText,
  amount: nullableKobo,
  percent: z.number().nullable().optional(),
  /** Live `color` (hex or null); documented `accentColor`. */
  color: optionalText,
  accentColor: optionalText,
  destinationType: z.string().optional(),
});

/**
 * `GET /split-rules/summary`: baseline, total allocated, remainder, allocation bar. Live
 * names the baseline `baselineSalary` and adds `remainderPercent`, `overAllocated`,
 * `toWallets` and `toBeneficiaries` (A33); the documented `monthlySalary` / `baseline`
 * are folded into `baselineSalary`.
 */
export const splitRulesSummarySchema = z
  .looseObject({
    baselineSalary: nullableKobo,
    monthlySalary: nullableKobo,
    baseline: nullableKobo,
    totalAllocated: nullableKobo,
    remainder: nullableKobo,
    allocatedPercent: z.number().nullable().optional(),
    remainderPercent: z.number().nullable().optional(),
    overAllocated: z.boolean().optional(),
    toWallets: nullableKobo,
    toBeneficiaries: nullableKobo,
    segments: z.array(allocationSegmentSchema).optional(),
    activeRules: z.number().int().optional(),
  })
  .transform((data) => ({
    ...data,
    baselineSalary: data.baselineSalary ?? data.baseline ?? data.monthlySalary ?? null,
  }));

export type SplitRulesSummary = z.infer<typeof splitRulesSummarySchema>;

/** `POST /split-rules` → `{ rule, onboarding }`. */
export const createSplitRuleResponseSchema = z.looseObject({
  rule: splitRuleSchema,
  onboarding: onboardingSchema.optional(),
});

// ---------------------------------------------------------------------------
// Requests
// ---------------------------------------------------------------------------

type RuleValueInput = { method?: (typeof ALLOCATION_METHODS)[number]; value?: number };

/** `value` must match its unit: whole positive kobo, or a 0–100 percent with ≤ 2 dp. */
function checkRuleValue(data: RuleValueInput, ctx: z.RefinementCtx) {
  if (data.method === undefined || data.value === undefined) return;
  if (data.method === "fixed") {
    if (!Number.isSafeInteger(data.value) || data.value <= 0 || data.value > MAX_KOBO) {
      ctx.addIssue({
        code: "custom",
        path: ["value"],
        message: "Enter an amount greater than zero",
      });
    }
    return;
  }
  const percent = parsePercent(data.value);
  if (percent === null || percent <= 0) {
    ctx.addIssue({
      code: "custom",
      path: ["value"],
      message: "Enter a percentage above 0 and up to 100, with at most 2 decimal places",
    });
  }
}

const ruleFields = {
  name: z.string().trim().min(1, "Enter a rule name").max(80, "Use at most 80 characters"),
  /** Lower runs first. */
  priority: z.coerce
    .number()
    .int("Priority is a whole number")
    .min(PRIORITY_MIN, "Priority is 1 to 100")
    .max(PRIORITY_MAX, "Priority is 1 to 100"),
  destinationType: z.enum(DESTINATION_TYPES),
  walletId: uuidSchema.optional(),
  beneficiaryId: uuidSchema.optional(),
  method: z.enum(ALLOCATION_METHODS),
  value: z.number({ error: "Enter a value" }),
  status: z.enum(RULE_STATUSES).optional(),
};

/** `POST /split-rules` (CreateSplitRuleDto). One rule per destination (409 `DESTINATION_HAS_RULE`). */
export const createSplitRuleRequestSchema = z.object(ruleFields).superRefine((data, ctx) => {
  if (data.destinationType === "wallet" && !data.walletId) {
    ctx.addIssue({ code: "custom", path: ["walletId"], message: "Choose a wallet" });
  }
  if (data.destinationType === "beneficiary" && !data.beneficiaryId) {
    ctx.addIssue({ code: "custom", path: ["beneficiaryId"], message: "Choose a beneficiary" });
  }
  if (data.walletId && data.beneficiaryId) {
    ctx.addIssue({ code: "custom", path: ["destinationType"], message: "Choose one destination" });
  }
  checkRuleValue(data, ctx);
});

/**
 * `PATCH /split-rules/{id}` (UpdateSplitRuleDto). All optional, but `method` and `value`
 * travel together when the allocation changes.
 */
export const updateSplitRuleRequestSchema = z
  .object({
    name: ruleFields.name.optional(),
    priority: ruleFields.priority.optional(),
    destinationType: ruleFields.destinationType.optional(),
    walletId: ruleFields.walletId,
    beneficiaryId: ruleFields.beneficiaryId,
    method: ruleFields.method.optional(),
    value: ruleFields.value.optional(),
    status: ruleFields.status,
  })
  .superRefine((data, ctx) => {
    if ((data.method === undefined) !== (data.value === undefined)) {
      ctx.addIssue({
        code: "custom",
        path: [data.method === undefined ? "method" : "value"],
        message: "Send the method and value together",
      });
    }
    checkRuleValue(data, ctx);
  });

export const splitRulesQuerySchema = pageQuerySchema.extend({
  status: z.enum(RULE_STATUS_FILTERS).default("all"),
  search: z.string().trim().max(100).optional(),
});

export type CreateSplitRuleRequest = z.infer<typeof createSplitRuleRequestSchema>;
export type UpdateSplitRuleRequest = z.infer<typeof updateSplitRuleRequestSchema>;
export type SplitRulesQuery = z.infer<typeof splitRulesQuerySchema>;
