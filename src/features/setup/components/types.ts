import type { Beneficiary, Bank } from "@/features/beneficiaries/schemas";
import type { Category } from "@/features/categories/schemas";
import type { SetupChecklist } from "@/features/onboarding/schemas";
import type { Income } from "@/features/setup/schemas";
import type { Wallet } from "@/features/wallets/schemas";

/** Everything the setup checklist modal needs, read on the server. */
export type SetupData = {
  checklist: SetupChecklist;
  income: Income | null;
  categories: Category[];
  /** `null` when `GET /banks` is unavailable (503 BANK_LOOKUP_UNAVAILABLE). */
  banks: Bank[] | null;
  wallets: Wallet[];
  beneficiaries: Beneficiary[];
};
