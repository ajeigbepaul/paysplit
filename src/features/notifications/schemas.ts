import { z } from "zod";
import { normalizePage, pageQuerySchema } from "@/lib/api/pagination";
import { idSchema, optionalText } from "@/lib/api/schema-helpers";

/** Notifications (api-analysis §4.9; A22: no realtime channel, poll every 60 s). */

export const notificationSchema = z.looseObject({
  id: idSchema,
  type: z.string().optional(),
  title: optionalText,
  body: optionalText,
  message: optionalText,
  read: z.boolean().optional(),
  isRead: z.boolean().optional(),
  readAt: optionalText,
  createdAt: z.string().optional(),
  /** e.g. a split run or transaction id to link to. */
  data: z.record(z.string(), z.unknown()).nullable().optional(),
});

export type Notification = z.infer<typeof notificationSchema>;

/** Read state, whichever field the API uses. */
export function isNotificationRead(notification: Notification): boolean {
  return notification.read ?? notification.isRead ?? Boolean(notification.readAt);
}

/**
 * `GET /notifications`: a page plus `unreadCount` for the bell badge. `unreadCount` may
 * sit at the top level or in the meta; it is lifted onto the page.
 */
export const notificationPageSchema = z.preprocess(
  (raw) => {
    const page = normalizePage(raw);
    if (!page) return raw;
    const meta =
      typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>).meta : undefined;
    const fromMeta =
      typeof meta === "object" && meta !== null
        ? (meta as Record<string, unknown>).unreadCount
        : undefined;
    return { ...page, unreadCount: page.extras.unreadCount ?? fromMeta };
  },
  z.object({
    items: z.array(notificationSchema),
    page: z.number().int().min(1),
    limit: z.number().int().min(1),
    total: z.number().int().min(0),
    totalPages: z.number().int().min(0),
    extras: z.record(z.string(), z.unknown()),
    unreadCount: z.number().int().min(0).optional(),
  }),
);

export type NotificationPage = z.infer<typeof notificationPageSchema>;

export const notificationsQuerySchema = pageQuerySchema.extend({
  unreadOnly: z
    .union([z.boolean(), z.enum(["true", "false"]).transform((v) => v === "true")])
    .default(false),
});

export type NotificationsQuery = z.infer<typeof notificationsQuerySchema>;

/** Mark-read responses are undocumented: tolerate anything. */
export const markReadResponseSchema = z.unknown();
