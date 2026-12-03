"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createAction } from "@/lib/api/action";
import { endpoints } from "@/lib/api/endpoints";
import { apiFetch } from "@/lib/api/http";

import { runNowResponseSchema, type SplitRunDetail } from "./schemas";

/**
 * `POST /split-runs` (no body): "Run Now" splits the current salary-account balance by the
 * active rules, in priority order (api-analysis §4.6). Never retried: the API has no
 * idempotency keys (A13), so the button is disabled while this runs and the user confirms
 * first. Known failures (`SALARY_ACCOUNT_NOT_ACTIVE`, `NO_ACTIVE_RULES`,
 * `NOTHING_TO_SPLIT`) come back as their mapped copy.
 */
export const runSplitNowAction = createAction(
  z.object({}),
  async (_input, { token }): Promise<SplitRunDetail | null> => {
    const run = await apiFetch(endpoints.splitRuns.list(), {
      method: "POST",
      token,
      schema: runNowResponseSchema,
    });
    for (const path of ["/split-rules", "/dashboard", "/transactions", "/destinations"]) {
      revalidatePath(path);
    }
    return run ?? null;
  },
);
