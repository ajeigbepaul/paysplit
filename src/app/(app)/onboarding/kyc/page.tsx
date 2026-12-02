import type { Metadata } from "next";
import type { Route } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { KycFlow } from "@/features/kyc/components/kyc-flow";
import { kycStatusSchema } from "@/features/kyc/schemas";
import { toKycView } from "@/features/kyc/view";
import { ApiError } from "@/lib/api/errors";
import { getCountries } from "@/lib/api/reference";
import { serverFetch } from "@/lib/api/server-client";
import { endpoints } from "@/lib/api/endpoints";
import { loginUrl } from "@/lib/auth-routes";

export const metadata: Metadata = { title: "Complete KYC" };

/** Figma "Complete KYC": page title, breadcrumbs and the KYC panel. */
export default function KycPage() {
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col">
      <PageHeader
        title="Complete KYC"
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Onboarding" }]}
        className="px-5 py-5 sm:px-9"
      />
      <div className="px-3 pb-8 sm:px-5">
        <Suspense fallback={<Skeleton className="h-[788px] rounded-panel" />}>
          <Kyc />
        </Suspense>
      </div>
    </main>
  );
}

async function Kyc() {
  const [status, countries] = await Promise.all([
    serverFetch(endpoints.kyc.status(), { schema: kycStatusSchema }).catch((error: unknown) => {
      if (error instanceof ApiError && error.status === 401) {
        redirect(loginUrl("/onboarding/kyc", { expired: true }) as Route);
      }
      throw error;
    }),
    getCountries(),
  ]);
  return <KycFlow view={toKycView(status)} countries={countries} />;
}
