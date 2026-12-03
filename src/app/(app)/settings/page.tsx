import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { SettingsView } from "@/features/settings/components/settings-view";
import { env } from "@/lib/env";

export const metadata: Metadata = { title: "Profile & Setting" };

/** Figma "Profile & Setting": profile, account, wallets, details, income, notifications. */
export default function SettingsPage() {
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
            <Skeleton className="h-[900px] rounded-[32px]" />
          </div>
        }
      >
        <SettingsView supportUrl={env.SUPPORT_URL} />
      </Suspense>
    </main>
  );
}
