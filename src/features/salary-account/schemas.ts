import { z } from "zod";
import {
  koboSchema,
  nullableKobo,
  optionalText,
  positiveKoboInput,
} from "@/lib/api/schema-helpers";

/**
 * Salary account (api-analysis §4.11). Status is documented
 * (`not_issued | pending | active | failed | closed`); field names are not (A6).
 * Account numbers are null until the account is active.
 */

export const fundingAccountSchema = z.looseObject({
  accountNumber: optionalText,
  accountName: optionalText,
  bankName: optionalText,
  bankCode: optionalText,
});

export const salaryAccountSchema = z.looseObject({
  status: z.string(),
  balance: nullableKobo,
  availableBalance: nullableKobo,
  accountNumber: optionalText,
  accountName: optionalText,
  bankName: optionalText,
  /** Some providers issue several funding accounts. */
  accounts: z.array(fundingAccountSchema).nullable().optional(),
  /** e.g. `add_bvn_or_nin` when the account needs a BVN/NIN to be issued. */
  actionRequired: z.string().nullable().optional(),
  updatedAt: optionalText,
});

export type SalaryAccount = z.infer<typeof salaryAccountSchema>;

/** `POST /salary-account/simulate-credit` (dev/QA only, A25). */
export const simulateCreditRequestSchema = z.object({
  amount: positiveKoboInput,
  senderName: z.string().trim().max(100).optional(),
  narration: z.string().trim().max(100).optional(),
});

export type SimulateCreditRequest = z.infer<typeof simulateCreditRequestSchema>;

export const simulateCreditResponseSchema = z
  .looseObject({ amount: koboSchema.optional(), splitRunId: optionalText })
  .or(z.undefined());

/** `POST /salary-account/identity` takes the KYC `NigeriaIdentityDto`. */
export { nigeriaIdentityRequestSchema as salaryAccountIdentityRequestSchema } from "@/features/kyc/schemas";
