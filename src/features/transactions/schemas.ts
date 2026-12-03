import { z } from "zod";
import { pageQuerySchema, pageSchema } from "@/lib/api/pagination";
import {
  apiDateSchema,
  idSchema,
  koboSchema,
  nullableKobo,
  optionalText,
} from "@/lib/api/schema-helpers";
import { embeddedCategorySchema } from "@/features/categories/schemas";

/** Transactions and statements (api-analysis §4.7, A18, A20). */

export const TRANSACTION_TYPE_FILTERS = ["all", "wallet", "beneficiary", "salary"] as const;
export const DIRECTION_FILTERS = ["all", "in", "out"] as const;
export const TRANSACTION_STATUSES = ["pending", "success", "failed", "reversed"] as const;

/** Where the money went (or came from). Shape undocumented: loose. */
export const counterpartySchema = z.looseObject({
  /** `null` for the salary account itself (recorded 2026-12-03). */
  id: idSchema.nullable().optional(),
  type: z.string().optional(),
  name: z.string().optional(),
  accountNumber: optionalText,
  bankName: optionalText,
});

/**
 * One ledger entry. Used by `/transactions`, wallet activity and wallet / beneficiary
 * histories. `signedAmount` is negative for money leaving the salary account.
 */
export const transactionSchema = z.looseObject({
  id: idSchema,
  reference: optionalText,
  type: z.string().optional(),
  direction: z.string().optional(),
  status: z.string().optional(),
  amount: nullableKobo,
  signedAmount: nullableKobo,
  fee: nullableKobo,
  narration: optionalText,
  /** Display line, e.g. "Transfer from United Nations" (recorded 2026-12-03, A31). */
  title: optionalText,
  description: optionalText,
  category: embeddedCategorySchema.nullable().optional(),
  destination: counterpartySchema.nullable().optional(),
  source: counterpartySchema.nullable().optional(),
  walletId: optionalText,
  beneficiaryId: optionalText,
  splitRunId: optionalText,
  createdAt: z.string().optional(),
  completedAt: optionalText,
});

export type Transaction = z.infer<typeof transactionSchema>;

export const transactionPageSchema = pageSchema(transactionSchema);

/** `GET /transactions/{id}`: the receipt view (JSON only; no file, A18). */
export const transactionDetailSchema = transactionSchema.extend({
  balanceAfter: nullableKobo,
  amount: koboSchema.optional(),
});

export type TransactionDetail = z.infer<typeof transactionDetailSchema>;

// ---------------------------------------------------------------------------
// Queries (URL-synced filters)
// ---------------------------------------------------------------------------

const filtersShape = {
  type: z.enum(TRANSACTION_TYPE_FILTERS).default("all"),
  direction: z.enum(DIRECTION_FILTERS).default("all"),
  /** No "all" upstream: omit the param for every status. */
  status: z.enum(TRANSACTION_STATUSES).optional(),
  search: z.string().trim().max(100).optional(),
  from: apiDateSchema.optional(),
  to: apiDateSchema.optional(),
};

const fromNotAfterTo = (data: { from?: string; to?: string }) =>
  !data.from || !data.to || data.from <= data.to;
const rangeIssue = { message: "The start date must be on or before the end date", path: ["to"] };

/** `GET /transactions`. Dates are inclusive Lagos `YYYY-MM-DD`. */
export const transactionsQuerySchema = pageQuerySchema
  .extend(filtersShape)
  .refine(fromNotAfterTo, rangeIssue);

/** `GET /transactions/export`: same filters, no pagination (≤ 5,000 rows, CSV). */
export const transactionsExportQuerySchema = z
  .object(filtersShape)
  .refine(fromNotAfterTo, rangeIssue);

export type TransactionsQuery = z.infer<typeof transactionsQuerySchema>;
export type TransactionsExportQuery = z.infer<typeof transactionsExportQuerySchema>;
