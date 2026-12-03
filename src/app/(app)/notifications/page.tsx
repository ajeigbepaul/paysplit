import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { NotificationsView } from "@/features/notifications/components/notifications-view";

export const metadata: Metadata = { title: "Notifications" };

/** The full notifications list (G-05): All / Unread, mark read, links to each item. */
export default function NotificationsPage() {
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
        <NotificationsView />
      </Suspense>
    </main>
  );
}
