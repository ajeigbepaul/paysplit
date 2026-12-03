"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createAction } from "@/lib/api/action";
import { endpoints } from "@/lib/api/endpoints";
import { apiFetch } from "@/lib/api/http";
import { uuidSchema } from "@/lib/api/schema-helpers";

import { BENEFICIARY_STATUSES } from "./schemas";

/**
 * Beneficiary mutations from Destinations: edit category / narration, pause or resume
 * (paused = skipped by splits), and delete (its split rule goes too). Bank and account
 * can't change: delete and add again. Creation reuses the setup action.
 */

function refresh(id?: string) {
  revalidatePath("/destinations");
  revalidatePath("/dashboard");
  if (id) revalidatePath(`/destinations/beneficiaries/${id}`);
}

const updateSchema = z.object({
  id: uuidSchema,
  categoryId: uuidSchema.optional(),
  narration: z.string().trim().max(100, "Use at most 100 characters").optional(),
  status: z.enum(BENEFICIARY_STATUSES).optional(),
});

/** `PATCH /beneficiaries/{id}`. An empty narration clears it. */
export const updateBeneficiaryAction = createAction(
  updateSchema,
  async ({ id, narration, ...input }, { token }) => {
    const json = {
      ...input,
      ...(narration === undefined ? {} : { narration: narration || null }),
    };
    await apiFetch(endpoints.beneficiaries.detail(id), { method: "PATCH", json, token });
    refresh(id);
  },
);

/** `DELETE /beneficiaries/{id}`. */
export const deleteBeneficiaryAction = createAction(
  z.object({ id: uuidSchema }),
  async ({ id }, { token }) => {
    await apiFetch(endpoints.beneficiaries.detail(id), { method: "DELETE", token });
    refresh();
  },
);
