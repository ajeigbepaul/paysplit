"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createAction } from "@/lib/api/action";
import { endpoints } from "@/lib/api/endpoints";
import { apiFetch } from "@/lib/api/http";
import { uuidSchema } from "@/lib/api/schema-helpers";
import { parseNairaToKobo, parsePercent } from "@/lib/money";

import { RULE_STATUSES, updateSplitRuleRequestSchema } from "./schemas";

/**
 * Split-rule mutations from the Split Rules page: edit (reconfigure), pause / resume and
 * delete. Creation reuses the setup action. Amounts arrive as the naira the user typed
 * and are converted to kobo here (ADR-0004). Deleting a rule keeps its history (PRD FR-17).
 */

function refresh(id?: string) {
  revalidatePath("/split-rules");
  revalidatePath("/dashboard");
  revalidatePath("/destinations");
  if (id) revalidatePath(`/split-rules/${id}`);
}

const editSchema = z
  .looseObject({
    id: uuidSchema,
    method: z.enum(["fixed", "percentage"]),
    value: z.string(),
  })
  .transform((data, ctx) => {
    const raw = data.value.trim();
    const value = data.method === "fixed" ? parseNairaToKobo(raw) : raw ? parsePercent(raw) : null;
    if (value === null) {
      ctx.addIssue({
        code: "custom",
        path: ["value"],
        message:
          data.method === "fixed"
            ? "Enter an amount like 30,000"
            : "Enter a percentage like 20 or 12.5",
      });
      return z.NEVER;
    }
    const parsed = updateSplitRuleRequestSchema.safeParse({ ...data, value });
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        ctx.addIssue({ code: "custom", path: issue.path, message: issue.message });
      }
      return z.NEVER;
    }
    return { id: data.id, ...parsed.data };
  });

/** `PATCH /split-rules/{id}`: name, priority, destination and allocation. */
export const updateSplitRuleAction = createAction(
  editSchema,
  async ({ id, ...json }, { token }) => {
    await apiFetch(endpoints.splitRules.detail(id), { method: "PATCH", json, token });
    refresh(id);
  },
);

/** `PATCH /split-rules/{id}` with `status`: pause stops future runs; resume restarts them. */
export const setSplitRuleStatusAction = createAction(
  z.object({ id: uuidSchema, status: z.enum(RULE_STATUSES) }),
  async ({ id, status }, { token }) => {
    await apiFetch(endpoints.splitRules.detail(id), { method: "PATCH", json: { status }, token });
    refresh(id);
  },
);

/** `DELETE /split-rules/{id}`. Past runs and transactions stay. */
export const deleteSplitRuleAction = createAction(
  z.object({ id: uuidSchema }),
  async ({ id }, { token }) => {
    await apiFetch(endpoints.splitRules.detail(id), { method: "DELETE", token });
    refresh(id);
  },
);
