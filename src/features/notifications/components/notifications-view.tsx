"use client";

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { PageHeader } from "@/components/layout/page-header";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { LedgerTabs } from "@/features/transactions/components/ledger";
import { endpoints } from "@/lib/api/endpoints";
import { bffFetch } from "@/lib/query/browser-fetch";

import { notificationKeys } from "../keys";
import { notificationPageSchema, notificationsQuerySchema } from "../schemas";
import { MarkAllReadButton, NotificationRow, useOpenNotification } from "./notification-list";

const PAGE_SIZE = 10;
/** No realtime channel upstream: poll (API-FINDINGS A22). */
const POLL_MS = 60_000;
const TABS = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
] as const;

/**
 * `/notifications` (not drawn in Figma, G-05): the page shell and 24 px-radius list panel
 * of the other pages, All / Unread tabs, "Mark all as read", and one row per
 * notification that marks it read and opens what it points to.
 */
export function NotificationsView() {
  const [tab, setTab] = useState<"all" | "unread">("all");
  const [page, setPage] = useState(1);
  const query = notificationsQuerySchema.parse({
    page,
    limit: PAGE_SIZE,
    unreadOnly: tab === "unread",
  });
  const { data, isPending, isError, isFetching } = useQuery({
    queryKey: notificationKeys.list(query),
    queryFn: ({ signal }) =>
      bffFetch(endpoints.notifications.list(), {
        query: { page, limit: PAGE_SIZE, unreadOnly: tab === "unread" || undefined },
        schema: notificationPageSchema,
        signal,
      }),
    placeholderData: keepPreviousData,
    refetchInterval: POLL_MS,
  });
  const open = useOpenNotification();
  const rows = data?.items ?? [];
  const unread = data?.unreadCount ?? 0;

  return (
    <>
      <PageHeader
        title="Notifications"
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Notifications" }]}
        className="px-5 py-5 sm:px-9"
      />
      <div className="mx-3 mb-6 rounded-[32px] border border-card-border-soft bg-white px-3 pt-3 pb-4 sm:mx-5 sm:px-4 sm:pt-4 sm:pb-5">
        <section
          aria-labelledby="notifications-title"
          className="flex flex-col gap-2.5 rounded-[24px] border border-card-border-soft bg-tab-track p-2"
        >
          <div className="flex min-h-10 flex-wrap items-center justify-between gap-3 px-2 sm:px-4">
            <h2 id="notifications-title" className="text-lg leading-[22px] text-text">
              All Notifications
              {unread > 0 && (
                <span className="ml-2 text-sm text-text-table-header tabular-nums">
                  {unread} unread
                </span>
              )}
            </h2>
            <div className="flex flex-wrap items-center gap-4">
              <MarkAllReadButton disabled={unread === 0} />
              <LedgerTabs
                label="Show"
                options={TABS}
                value={tab}
                onChange={(v) => {
                  setTab(v);
                  setPage(1);
                }}
              />
            </div>
          </div>

          <div
            aria-busy={isFetching}
            className="overflow-hidden rounded-[20px] border border-card-border-soft bg-white"
          >
            {isPending ? (
              <div className="flex flex-col gap-3 p-5" aria-label="Loading notifications">
                {Array.from({ length: 4 }, (_, i) => (
                  <Skeleton key={i} className="h-16 rounded-[12px]" />
                ))}
              </div>
            ) : rows.length > 0 ? (
              <ul className="divide-y divide-card-border-soft">
                {rows.map((n) => (
                  <li key={n.id}>
                    <NotificationRow notification={n} onOpen={(item) => void open(item)} />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex flex-col items-center gap-1 px-6 py-14 text-center">
                <p className="text-xl leading-7 text-text">
                  {isError
                    ? "We couldn’t load your notifications"
                    : tab === "unread"
                      ? "You’re all caught up"
                      : "No notifications yet"}
                </p>
                <p className="text-md text-text">
                  {isError
                    ? "Please refresh to try again."
                    : tab === "unread"
                      ? "New salary, split and transfer updates will show here."
                      : "Salary arrivals, splits and account updates will show here."}
                </p>
              </div>
            )}
          </div>
          {data && data.total > 0 && (
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              total={data.total}
              itemLabel="notifications"
              onPageChange={setPage}
              className="px-2.5 py-1.5"
            />
          )}
        </section>
      </div>
    </>
  );
}
