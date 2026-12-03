import "server-only";

import { banksSchema } from "@/features/beneficiaries/schemas";
import { beneficiaryPageSchema } from "@/features/beneficiaries/schemas";
import type { SetupChecklist } from "@/features/onboarding/schemas";
import { incomeResponseSchema } from "@/features/setup/schemas";
import { walletListSchema } from "@/features/wallets/schemas";
import { endpoints } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { getCategories } from "@/lib/api/reference";
import { serverFetch } from "@/lib/api/server-client";

import type { SetupData } from "./components/types";

/**
 * Reads what the setup checklist modal needs in parallel. The bank list can be down
 * (503 BANK_LOOKUP_UNAVAILABLE); the modal then explains that instead of failing.
 */
export async function getSetupData(checklist: SetupChecklist): Promise<SetupData> {
  const [income, categories, banks, wallets, beneficiaries] = await Promise.all([
    serverFetch(endpoints.setup.income(), { schema: incomeResponseSchema }),
    getCategories(),
    serverFetch(endpoints.banks.list(), { schema: banksSchema }).catch((error: unknown) => {
      if (error instanceof ApiError && error.status !== 401) return null;
      throw error;
    }),
    serverFetch(endpoints.wallets.list(), { schema: walletListSchema }),
    serverFetch(`${endpoints.beneficiaries.list()}?limit=100`, { schema: beneficiaryPageSchema }),
  ]);
  return { checklist, income, categories, banks, wallets, beneficiaries: beneficiaries.items };
}
