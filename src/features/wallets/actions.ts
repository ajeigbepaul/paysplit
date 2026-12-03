"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createAction } from "@/lib/api/action";
import { endpoints } from "@/lib/api/endpoints";
import { apiFetch } from "@/lib/api/http";
import { positiveKoboInput, uuidSchema } from "@/lib/api/schema-helpers";
import { parseNairaToKobo } from "@/lib/money";

import { ACCENT_COLORS } from "./schemas";

/**
 * Wallet mutations from Destinations (API-FINDINGS A24, A32): edit, move money back to
 * the salary account, and delete an empty wallet. Creation reuses the setup action.
 */

function refresh(id?: string) {
  revalidatePath("/destinations");
  revalidatePath("/dashboard");
  if (id) revalidatePath(`/destinations/wallets/${id}`);
}

/** "₦850,000" → kobo, or a field error on `field`. */
const naira = z
  .string()
  .trim()
  .min(1, "Enter an amount")
  .transform((value, ctx) => {
    const kobo = parseNairaToKobo(value);
    if (kobo === null) {
      ctx.addIssue({ code: "custom", message: "Enter an amount like 50,000" });
      return z.NEVER;
    }
    return kobo as number;
  })
  .pipe(positiveKoboInput);

const updateSchema = z
  .object({
    id: uuidSchema,
    name: z.string().trim().min(1, "Enter a wallet name").max(60, "Use at most 60 characters"),
    categoryId: uuidSchema,
    accentColor: z.enum(ACCENT_COLORS, "Choose a colour"),
    targetAmount: z.string().optional(),
    noTarget: z.boolean().optional(),
  })
  .transform((data, ctx) => {
    const { noTarget, targetAmount, ...rest } = data;
    if (noTarget || !targetAmount?.trim()) return { ...rest, targetAmount: null };
    const parsed = naira.safeParse(targetAmount);
    if (!parsed.success) {
      ctx.addIssue({
        code: "custom",
        path: ["targetAmount"],
        message: parsed.error.issues[0]?.message ?? "Enter an amount",
      });
      return z.NEVER;
    }
    return { ...rest, targetAmount: parsed.data };
  });

/** `PATCH /wallets/{id}`: name, category, colour and target ("No targeted amount" = null). */
export const updateWalletAction = createAction(
  updateSchema,
  async ({ id, ...input }, { token }) => {
    await apiFetch(endpoints.wallets.detail(id), { method: "PATCH", json: input, token });
    refresh(id);
    return { id };
  },
);

const moveSchema = z.object({ id: uuidSchema, amount: naira });

/** `POST /wallets/{id}/move`: back to the salary account (422 INSUFFICIENT_BALANCE). */
export const moveWalletFundsAction = createAction(moveSchema, async ({ id, amount }, { token }) => {
  await apiFetch(endpoints.wallets.move(id), { method: "POST", json: { amount }, token });
  refresh(id);
});

/** `DELETE /wallets/{id}`: only an empty wallet; its split rule goes too (409 WALLET_NOT_EMPTY). */
export const deleteWalletAction = createAction(
  z.object({ id: uuidSchema }),
  async ({ id }, { token }) => {
    await apiFetch(endpoints.wallets.detail(id), { method: "DELETE", token });
    refresh();
  },
);
