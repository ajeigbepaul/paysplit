"use client";

import { useState } from "react";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowSwapHorizontal,
  ChartCircle,
  MoneyRecive,
  Notification as BellIcon,
  ShieldTick,
  type Icon,
} from "iconsax-reactjs";

import { toast } from "@/components/ui/toaster";
import { cn } from "@/lib/utils/cn";

import { markAllNotificationsReadAction, markNotificationReadAction } from "../actions";
import { notificationKeys } from "../keys";
import { isNotificationRead, type Notification } from "../schemas";
import {
  notificationHref,
  notificationKind,
  notificationTime,
  type NotificationKind,
} from "../view";

const KIND_ICON: Record<NotificationKind, Icon> = {
  salary: MoneyRecive,
  split: ChartCircle,
  transfer: ArrowSwapHorizontal,
  account: ShieldTick,
  other: BellIcon,
};

/** Re-reads every notification view (bell, popover, page, dashboard deck). */
export function useNotificationsRefresh() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return () => {
    void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    router.refresh();
  };
}

/** Marks one notification read (if unread) and opens what it points to. */
export function useOpenNotification(onNavigate?: () => void) {
  const router = useRouter();
  const refresh = useNotificationsRefresh();
  return async (n: Notification) => {
    if (!isNotificationRead(n)) {
      const res = await markNotificationReadAction({ id: n.id });
      if (!res.ok) toast.error(res.error.message);
      refresh();
    }
    const href = notificationHref(n);
    if (href) {
      onNavigate?.();
      router.push(href as Route);
    }
  };
}

/** "Mark all as read", shared by the popover and the page. */
export function MarkAllReadButton({
  disabled,
  className,
}: {
  disabled?: boolean;
  className?: string;
}) {
  const [pending, setPending] = useState(false);
  const refresh = useNotificationsRefresh();
  return (
    <button
      type="button"
      disabled={disabled || pending}
      onClick={async () => {
        setPending(true);
        const res = await markAllNotificationsReadAction({});
        setPending(false);
        if (!res.ok) return void toast.error(res.error.message);
        toast.success("All notifications marked as read");
        refresh();
      }}
      className={cn(
        "cursor-pointer text-sm leading-[17px] font-medium text-text-link hover:underline disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:no-underline",
        className,
      )}
    >
      {pending ? "Marking…" : "Mark all as read"}
    </button>
  );
}

/**
 * One notification: a kind icon, the title (14/500), the message (14, #555653), the time
 * (12, #7C7C7C) and a #17415D dot while unread. The whole row is a button that marks it
 * read and opens what it points to.
 */
export function NotificationRow({
  notification,
  onOpen,
  compact = false,
}: {
  notification: Notification;
  onOpen: (n: Notification) => void;
  compact?: boolean;
}) {
  const read = isNotificationRead(notification);
  const Icon = KIND_ICON[notificationKind(notification.type)];
  const time = notificationTime(notification.createdAt);
  const body = notification.body ?? notification.message;
  const title = notification.title ?? body ?? "Notification";

  return (
    <button
      type="button"
      onClick={() => onOpen(notification)}
      className={cn(
        "flex w-full cursor-pointer items-start gap-3 text-left transition-colors hover:bg-ink-50 focus-visible:bg-ink-50",
        compact ? "rounded-[12px] px-3 py-3" : "px-4 py-4 sm:px-5",
        !read && "bg-[rgb(51_167_245/0.05)]",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex shrink-0 items-center justify-center rounded-[10px] bg-tab-track text-black",
          compact ? "size-9" : "size-10",
        )}
      >
        <Icon size={compact ? 18 : 20} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex items-start justify-between gap-3">
          <span
            className={cn(
              "text-sm leading-[17px] text-black",
              read ? "font-normal" : "font-medium",
            )}
          >
            {title}
          </span>
          {time && (
            <span className="shrink-0 text-xs leading-[15px] whitespace-nowrap text-text-footnote">
              {time}
            </span>
          )}
        </span>
        {body && body !== title && (
          <span
            className={cn(
              "text-sm leading-[1.45] text-text-table-header",
              compact && "line-clamp-2",
            )}
          >
            {body}
          </span>
        )}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          "mt-1.5 size-2 shrink-0 rounded-full",
          read ? "bg-transparent" : "bg-notification-dot",
        )}
      />
      <span className="sr-only">{read ? "Read" : "Unread"}</span>
    </button>
  );
}
