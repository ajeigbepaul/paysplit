"use client";

import { useState } from "react";
import type { Route } from "next";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight2, Notification as BellIcon } from "iconsax-reactjs";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { endpoints } from "@/lib/api/endpoints";
import { bffFetch } from "@/lib/query/browser-fetch";
import { cn } from "@/lib/utils/cn";

import { notificationKeys } from "../keys";
import { notificationPageSchema } from "../schemas";
import { MarkAllReadButton, NotificationRow, useOpenNotification } from "./notification-list";

/** No realtime channel upstream: poll (API-FINDINGS A22). */
const POLL_MS = 60_000;
const PREVIEW = 5;

/**
 * The header bell (G-05): a #17415D dot while anything is unread. From `sm` up it opens
 * a popover with the latest five, "Mark all as read" and "View all"; on phones it links
 * straight to `/notifications`.
 */
export function NotificationBell({ className }: { className: string }) {
  const [open, setOpen] = useState(false);
  const { data, isPending } = useQuery({
    queryKey: notificationKeys.list({ page: 1, limit: PREVIEW, unreadOnly: false }),
    queryFn: ({ signal }) =>
      bffFetch(endpoints.notifications.list(), {
        query: { page: 1, limit: PREVIEW },
        schema: notificationPageSchema,
        signal,
      }),
    refetchInterval: POLL_MS,
  });
  const openNotification = useOpenNotification(() => setOpen(false));
  const unread = data?.unreadCount ?? 0;
  const label = unread > 0 ? `Notifications, ${unread} unread` : "Notifications";
  const dot = unread > 0 && (
    <span
      aria-hidden="true"
      className="absolute top-2 right-2 size-2 rounded-full bg-notification-dot ring-2 ring-surface-raised"
    />
  );
  const items = data?.items ?? [];

  return (
    <>
      <Link
        href={"/notifications" as Route}
        aria-label={label}
        className={cn(className, "relative sm:hidden")}
      >
        <BellIcon size={20} aria-hidden="true" />
        {dot}
      </Link>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          aria-label={label}
          className={cn(className, "relative hidden cursor-pointer sm:inline-flex")}
        >
          <BellIcon size={20} aria-hidden="true" />
          {dot}
        </PopoverTrigger>
        <PopoverContent
          aria-label="Latest notifications"
          className="flex w-[400px] flex-col gap-2 rounded-[20px] border-card-border-soft p-2 shadow-[0_20px_24px_-4px_rgb(16_24_40/0.1),0_8px_8px_-4px_rgb(16_24_40/0.04)]"
        >
          <div className="flex items-center justify-between gap-3 px-3 pt-2">
            <p className="text-lg leading-[22px] text-text">Notifications</p>
            <MarkAllReadButton disabled={unread === 0} />
          </div>
          {isPending ? (
            <div className="flex flex-col gap-2 p-2" aria-label="Loading notifications">
              <Skeleton className="h-14 rounded-[12px]" />
              <Skeleton className="h-14 rounded-[12px]" />
            </div>
          ) : items.length ? (
            <ul className="flex max-h-[420px] flex-col gap-1 overflow-y-auto">
              {items.map((n) => (
                <li key={n.id}>
                  <NotificationRow
                    notification={n}
                    compact
                    onOpen={(item) => void openNotification(item)}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-3 py-6 text-center text-sm text-text-table-header">
              You’re all caught up.
            </p>
          )}
          <Link
            href={"/notifications" as Route}
            onClick={() => setOpen(false)}
            className="flex items-center justify-center gap-1 rounded-[12px] border-t border-card-border-soft px-3 py-3 text-sm leading-[17px] font-medium text-text-link hover:bg-ink-50"
          >
            View all notifications
            <ArrowRight2 size={14} aria-hidden="true" />
          </Link>
        </PopoverContent>
      </Popover>
    </>
  );
}
