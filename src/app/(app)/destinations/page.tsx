import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { DestinationsView } from "@/features/destinations/components/destinations-view";
import { getCategories } from "@/lib/api/reference";

export const metadata: Metadata = { title: "Destinations" };

/** Figma "Destinations": Wallets and Beneficiary tabs (`?tab=beneficiaries`). */
export default function DestinationsPage() {
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col">
      <Suspense fallback={<PageSkeleton />}>
        <Destinations />
      </Suspense>
    </main>
  );
}

async function Destinations() {
  const categories = await getCategories();
  return <DestinationsView categories={categories} />;
}

function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="flex flex-col gap-5 px-5 py-5 sm:px-9">
      <Skeleton className="h-14 w-60" />
      <Skeleton className="h-[720px] rounded-[32px]" />
    </div>
  );
}
