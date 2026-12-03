import { differenceInCalendarDays, format, formatDistanceStrict, parseISO } from "date-fns";

import type { Notification } from "./schemas";

/** What a notification is about, from its `type` (salary_received, split_completed, …). */
export type NotificationKind = "salary" | "split" | "transfer" | "account" | "other";

export function notificationKind(type: string | undefined): NotificationKind {
  const t = (type ?? "").toLowerCase();
  if (t.startsWith("salary_received") || t.includes("credit")) return "salary";
  if (t.startsWith("split")) return "split";
  if (t.includes("transfer") || t.includes("payout") || t.includes("move")) return "transfer";
  if (
    t.startsWith("kyc") ||
    t.startsWith("salary_account") ||
    t.startsWith("setup") ||
    t.includes("password") ||
    t.includes("account")
  ) {
    return "account";
  }
  return "other";
}

/**
 * Where a notification leads: its transaction's details when it names one, else the page
 * for its kind. `null` when there is nowhere useful to go.
 */
export function notificationHref(n: Pick<Notification, "type" | "data">): string | null {
  const data = n.data ?? {};
  const tx = data.transactionId;
  if (typeof tx === "string" && tx) return `/transactions?tx=${encodeURIComponent(tx)}`;
  switch (notificationKind(n.type)) {
    case "split":
    case "transfer":
    case "salary":
      return "/transactions";
    case "account":
      return (n.type ?? "").startsWith("setup") ? "/split-rules" : "/settings";
    default:
      return null;
  }
}

/** "Just now", "5 minutes ago", "3 days ago"; older than a week: "Dec 2, 2026". */
export function notificationTime(iso: string | undefined, now: Date = new Date()): string | null {
  if (!iso) return null;
  const date = parseISO(iso);
  if (Number.isNaN(date.getTime())) return null;
  const seconds = (now.getTime() - date.getTime()) / 1000;
  if (seconds < 60) return "Just now";
  if (differenceInCalendarDays(now, date) > 7) return format(date, "MMM d, yyyy");
  return `${formatDistanceStrict(date, now)} ago`;
}
