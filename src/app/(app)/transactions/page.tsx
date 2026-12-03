import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { TransactionsView } from "@/features/transactions/components/transactions-view";

export const metadata: Metadata = { title: "Transactions" };

/**
 * Figma "Transactions": the full ledger (PRD FR-22) with search, type tabs, status and
 * date filters, pagination and the "Transaction Details" receipt (FR-23). Filters and
 * the open transaction (`?tx=`) live in the URL.
 */
export default function TransactionsPage() {
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col">
      <Suspense fallback={<TransactionsSkeleton />}>
        <TransactionsView />
      </Suspense>
    </main>
  );
}

function TransactionsSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading transactions"
      className="flex flex-col gap-5 px-5 py-5 sm:px-9"
    >
      <div className="flex justify-between">
        <Skeleton className="h-14 w-60" />
        <Skeleton className="h-15 w-52 rounded-lg" />
      </div>
      <Skeleton className="h-[668px] rounded-[32px]" />
    </div>
  );
}
