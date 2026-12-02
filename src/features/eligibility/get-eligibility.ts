import "server-only";

import * as React from "react";

import { meResponseSchema } from "@/features/auth/schemas";
import { kycStatusSchema } from "@/features/kyc/schemas";
import { salaryAccountSchema } from "@/features/salary-account/schemas";
import { endpoints } from "@/lib/api/endpoints";
import { serverFetch } from "@/lib/api/server-client";

import { deriveEligibility, type Eligibility } from "./eligibility";

/**
 * Server loader for eligibility, memoised per request. Reads `/auth/me` (onboarding),
 * `/kyc/status` and `/salary-account` in parallel; any failure degrades to "unknown",
 * which blocks money movement but never configuration.
 */
export const getEligibility = React.cache(async (): Promise<Eligibility> => {
  const [me, kyc, account] = await Promise.allSettled([
    serverFetch(endpoints.auth.me(), { schema: meResponseSchema }),
    serverFetch(endpoints.kyc.status(), { schema: kycStatusSchema }),
    serverFetch(endpoints.salaryAccount.get(), { schema: salaryAccountSchema }),
  ]);

  const onboarding = me.status === "fulfilled" ? me.value.onboarding : undefined;
  const kycValue = kyc.status === "fulfilled" ? kyc.value : undefined;
  const accountValue = account.status === "fulfilled" ? account.value : undefined;

  return deriveEligibility({
    kycStatus: kycValue?.status ?? onboarding?.kycStatus,
    salaryAccountStatus: accountValue?.status ?? onboarding?.salaryAccountStatus,
    salaryAccountAction: accountValue?.actionRequired,
  });
});
