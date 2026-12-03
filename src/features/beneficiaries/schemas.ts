import { z } from "zod";
import { listSchema, pageQuerySchema, pageSchema } from "@/lib/api/pagination";
import {
  idSchema,
  nubanSchema,
  nullableKobo,
  optionalText,
  uuidSchema,
} from "@/lib/api/schema-helpers";
import { embeddedCategorySchema } from "@/features/categories/schemas";
import { transactionSchema } from "@/features/transactions/schemas";
import { linkedRuleSchema } from "@/features/wallets/schemas";

/** Banks and beneficiaries (api-analysis §4.4, A23). */

export const BENEFICIARY_STATUSES = ["active", "paused"] as const;
export const BENEFICIARY_STATUS_FILTERS = ["all", ...BENEFICIARY_STATUSES] as const;

// ---------------------------------------------------------------------------
// Banks (Bearer, same for every user; TanStack `staleTime: 24h`)
// ---------------------------------------------------------------------------

export const bankSchema = z.looseObject({
  code: z.string().min(1),
  name: z.string().min(1),
});

/** `GET /banks`: `[{ code, name }]` sorted by name. */
export const banksSchema = listSchema(bankSchema);
export type Bank = z.infer<typeof bankSchema>;

// ---------------------------------------------------------------------------
// Account-name resolve (called on the 10th digit; cached 30 min upstream)
// ---------------------------------------------------------------------------

export const resolveAccountRequestSchema = z.object({
  bankCode: z.string().trim().min(1, "Choose a bank"),
  accountNumber: nubanSchema,
});

export const resolveAccountResponseSchema = z.looseObject({
  bankCode: z.string(),
  bankName: z.string(),
  accountNumber: z.string(),
  accountName: z.string().min(1),
});

export type ResolveAccountRequest = z.infer<typeof resolveAccountRequestSchema>;
export type ResolvedAccount = z.infer<typeof resolveAccountResponseSchema>;

// ---------------------------------------------------------------------------
// Beneficiaries
// ---------------------------------------------------------------------------

export const beneficiarySchema = z.looseObject({
  id: idSchema,
  accountName: z.string().optional(),
  accountNumber: z.string().optional(),
  /** "*****5454" in lists (live, A32). */
  maskedAccountNumber: optionalText,
  /** Next expected split, e.g. "2026-12-27" (live). */
  nextSplitDate: optionalText,
  bankCode: z.string().optional(),
  bankName: z.string().optional(),
  categoryId: optionalText,
  category: embeddedCategorySchema.nullable().optional(),
  narration: optionalText,
  status: z.string().optional(),
  totalAllocated: nullableKobo,
  rule: linkedRuleSchema.nullable().optional(),
  linkedRule: linkedRuleSchema.nullable().optional(),
  createdAt: z.string().optional(),
});

export type Beneficiary = z.infer<typeof beneficiarySchema>;

export const beneficiaryPageSchema = pageSchema(beneficiarySchema);

/** `GET /beneficiaries/{id}`: account, total allocated, linked rule. */
export const beneficiaryDetailSchema = beneficiarySchema.extend({
  lastTransferAt: optionalText,
});

export const beneficiaryTransactionPageSchema = pageSchema(transactionSchema);

/** `POST /beneficiaries`. The account name is resolved server-side: never send it. */
export const createBeneficiaryRequestSchema = z.object({
  bankCode: z.string().trim().min(1, "Choose a bank"),
  accountNumber: nubanSchema,
  categoryId: uuidSchema,
  narration: z.string().trim().max(100, "Use at most 100 characters").optional(),
});

/** `PATCH /beneficiaries/{id}`: bank and account are not editable (delete and re-add). */
export const updateBeneficiaryRequestSchema = z.object({
  categoryId: uuidSchema.optional(),
  narration: z.string().trim().max(100, "Use at most 100 characters").nullable().optional(),
  status: z.enum(BENEFICIARY_STATUSES).optional(),
});

export const beneficiariesQuerySchema = pageQuerySchema.extend({
  status: z.enum(BENEFICIARY_STATUS_FILTERS).default("all"),
  search: z.string().trim().max(100).optional(),
});

export const beneficiaryTransactionsQuerySchema = pageQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
});

export type CreateBeneficiaryRequest = z.infer<typeof createBeneficiaryRequestSchema>;
export type UpdateBeneficiaryRequest = z.infer<typeof updateBeneficiaryRequestSchema>;
export type BeneficiariesQuery = z.infer<typeof beneficiariesQuerySchema>;
export type BeneficiaryTransactionsQuery = z.infer<typeof beneficiaryTransactionsQuerySchema>;
