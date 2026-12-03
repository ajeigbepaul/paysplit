import { z } from "zod";
import { listSchema, pageQuerySchema, pageSchema } from "@/lib/api/pagination";
import {
  idSchema,
  nullableKobo,
  optionalText,
  positiveKoboInput,
  uuidSchema,
} from "@/lib/api/schema-helpers";
import { embeddedCategorySchema } from "@/features/categories/schemas";
import { DIRECTION_FILTERS, transactionSchema } from "@/features/transactions/schemas";

/** Wallets (api-analysis §4.3, A15, A24). */

export const ACCENT_COLORS = [
  "green",
  "orange",
  "purple",
  "blue",
  "red",
  "yellow",
  "teal",
  "pink",
] as const;
export type AccentColor = (typeof ACCENT_COLORS)[number];

export const WALLET_TX_FILTERS = ["all", "allocated", "moved"] as const;

/** A wallet's linked split rule, embedded in wallet responses (one per destination, A15). */
export const linkedRuleSchema = z.looseObject({
  id: idSchema,
  name: z.string().optional(),
  method: z.string().optional(),
  value: z.number().optional(),
  /** Pre-formatted by the API, e.g. "₦500,000.00" or "20%" (recorded 2026-12-03, A32). */
  displayValue: z.string().optional(),
  status: z.string().optional(),
  priority: z.number().int().optional(),
  updatedAt: z.string().optional(),
});

export const walletSchema = z.looseObject({
  id: idSchema,
  name: z.string(),
  categoryId: optionalText,
  category: embeddedCategorySchema.nullable().optional(),
  accentColor: z.string().optional(),
  balance: nullableKobo,
  /** `null` = "No targeted amount". */
  targetAmount: nullableKobo,
  /** Hex for the accent, e.g. "#F5B82A" (live). */
  accentHex: optionalText,
  /** Goal progress, 0–100 when a target is set. Live name `progressPercent` (A32). */
  goalProgress: z.number().nullable().optional(),
  progressPercent: z.number().nullable().optional(),
  rule: linkedRuleSchema.nullable().optional(),
  linkedRule: linkedRuleSchema.nullable().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export type Wallet = z.infer<typeof walletSchema>;

/** `GET /wallets`: unpaginated bare array (A19). */
export const walletListSchema = listSchema(walletSchema);

/** `GET /wallets/{id}`: available balance, total allocated, total moved back, linked rule. */
export const walletDetailSchema = walletSchema
  .extend({
    availableBalance: nullableKobo,
    totalAllocated: nullableKobo,
    totalMovedBack: nullableKobo,
    /** Live: the three totals sit under `stats` (A32). */
    stats: z
      .looseObject({
        availableBalance: nullableKobo,
        totalAllocated: nullableKobo,
        totalMovedBack: nullableKobo,
      })
      .nullable()
      .optional(),
  })
  .transform(({ stats, ...wallet }) => ({
    ...wallet,
    availableBalance: wallet.availableBalance ?? stats?.availableBalance ?? wallet.balance ?? null,
    totalAllocated: wallet.totalAllocated ?? stats?.totalAllocated ?? null,
    totalMovedBack: wallet.totalMovedBack ?? stats?.totalMovedBack ?? null,
    rule: wallet.rule ?? wallet.linkedRule ?? null,
  }));

export type WalletDetail = z.infer<typeof walletDetailSchema>;

/**
 * `GET /wallets/accent-colors`: the documented enum. The item shape is undocumented, so
 * bare strings and `{ value | name | color, hex? }` objects are both accepted.
 */
export const accentColorOptionSchema = z.union([
  z.string(),
  z.looseObject({
    value: z.string().optional(),
    name: z.string().optional(),
    color: z.string().optional(),
    hex: z.string().optional(),
  }),
]);

export const accentColorsSchema = listSchema(accentColorOptionSchema);

/** One wallet ledger entry (allocation in, or move back out). */
export const walletTransactionSchema = transactionSchema.extend({
  walletName: z.string().optional(),
  wallet: z
    .looseObject({ id: idSchema.optional(), name: z.string().optional() })
    .nullable()
    .optional(),
});

export const walletTransactionPageSchema = pageSchema(walletTransactionSchema);

// ---------------------------------------------------------------------------
// Requests
// ---------------------------------------------------------------------------

const walletNameSchema = z
  .string()
  .trim()
  .min(1, "Enter a wallet name")
  .max(60, "Use at most 60 characters");

/** `POST /wallets` (CreateWalletDto). `targetAmount` in kobo, or `null` for no target. */
export const createWalletRequestSchema = z.object({
  name: walletNameSchema,
  categoryId: uuidSchema,
  accentColor: z.enum(ACCENT_COLORS, "Choose a colour"),
  targetAmount: positiveKoboInput.nullable().optional(),
});

/** `PATCH /wallets/{id}` (UpdateWalletDto): all optional, same constraints. */
export const updateWalletRequestSchema = createWalletRequestSchema.partial();

/** `POST /wallets/{id}/move`: back to the salary account. No idempotency key (A13). */
export const moveWalletFundsRequestSchema = z.object({ amount: positiveKoboInput });

/** Move amount must also fit the available balance (A24). */
export function moveWalletFundsSchemaFor(availableKobo: number) {
  return moveWalletFundsRequestSchema.refine((data) => data.amount <= availableKobo, {
    message: "The amount is more than this wallet's available balance",
    path: ["amount"],
  });
}

export const walletActivityQuerySchema = pageQuerySchema.extend({
  direction: z.enum(DIRECTION_FILTERS).default("all"),
  search: z.string().trim().max(100).optional(),
});

export const walletTransactionsQuerySchema = pageQuerySchema.extend({
  filter: z.enum(WALLET_TX_FILTERS).default("all"),
  search: z.string().trim().max(100).optional(),
});

export type CreateWalletRequest = z.infer<typeof createWalletRequestSchema>;
export type UpdateWalletRequest = z.infer<typeof updateWalletRequestSchema>;
export type WalletActivityQuery = z.infer<typeof walletActivityQuerySchema>;
export type WalletTransactionsQuery = z.infer<typeof walletTransactionsQuerySchema>;

/** Wallet delete needs an empty wallet (409 `WALLET_NOT_EMPTY`, A24). */
export function canDeleteWallet(wallet: { balance?: number | null }): boolean {
  return (wallet.balance ?? 0) === 0;
}

/** Goal progress 0–100, whichever field the API sends; null without a target. */
export function walletProgress(
  wallet: Pick<Wallet, "targetAmount" | "balance" | "progressPercent" | "goalProgress">,
): number | null {
  if (!wallet.targetAmount) return null;
  const sent = wallet.progressPercent ?? wallet.goalProgress;
  if (typeof sent === "number") return Math.max(0, Math.min(100, sent));
  return Math.max(0, Math.min(100, ((wallet.balance ?? 0) / wallet.targetAmount) * 100));
}
