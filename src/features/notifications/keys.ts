import type { NotificationsQuery } from "./schemas";

/** Query keys and cache tags for notifications (ADR-0005). */
export const notificationKeys = {
  all: ["notifications"] as const,
  lists: () => [...notificationKeys.all, "list"] as const,
  list: (query: NotificationsQuery) => [...notificationKeys.lists(), query] as const,
  /** The bell badge: `limit=1` page, read for `unreadCount`. */
  unreadCount: () => [...notificationKeys.all, "unread-count"] as const,
};

export const notificationTags = {
  all: (userId: string) => `user:${userId}:notifications`,
};
