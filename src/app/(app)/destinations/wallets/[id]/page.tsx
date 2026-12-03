import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { WalletDetailView } from "@/features/destinations/components/wallet-detail-view";
import { getCategories } from "@/lib/api/reference";

export const metadata: Metadata = { title: "Wallet" };

/** Figma wallet detail (Destinations → a wallet). */
export default function WalletPage({ params }: PageProps<"/destinations/wallets/[id]">) {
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
        <Wallet params={params} />
      </Suspense>
    </main>
  );
}

async function Wallet({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, categories] = await Promise.all([params, getCategories()]);
  return <WalletDetailView id={id} categories={categories} />;
}
