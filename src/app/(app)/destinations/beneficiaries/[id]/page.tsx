import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { BeneficiaryDetailView } from "@/features/destinations/components/beneficiary-detail-view";

export const metadata: Metadata = { title: "Beneficiary" };

/** Figma beneficiary detail (Destinations → Beneficiary → a recipient). */
export default function BeneficiaryPage({ params }: PageProps<"/destinations/beneficiaries/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col">
      <Suspense
        fallback={
          <div aria-busy="true" className="flex flex-col gap-5 px-5 py-5 sm:px-9">
            <Skeleton className="h-14 w-60" />
            <Skeleton className="h-[720px] rounded-[32px]" />
          </div>
        }
      >
        <Beneficiary params={params} />
      </Suspense>
    </main>
  );
}

async function Beneficiary({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BeneficiaryDetailView id={id} />;
}
