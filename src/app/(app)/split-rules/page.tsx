import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { SplitRulesView } from "@/features/split-rules/components/split-rules-view";

export const metadata: Metadata = { title: "Split Rules" };

/** Figma "Split Rules": allocation summary and All Salary Rules (`?rule=<id>` edits one). */
export default function SplitRulesPage() {
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col">
      <Suspense
        fallback={
          <div
            aria-busy="true"
            aria-label="Loading"
            className="flex flex-col gap-5 px-5 py-5 sm:px-9"
          >
            <Skeleton className="h-14 w-60" />
            <Skeleton className="h-[600px] rounded-[32px]" />
          </div>
        }
      >
        <SplitRulesView />
      </Suspense>
    </main>
  );
}
