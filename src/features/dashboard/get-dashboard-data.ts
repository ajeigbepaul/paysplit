import "server-only";

import { notificationPageSchema, type Notification } from "@/features/notifications/schemas";
import { transactionPageSchema } from "@/features/transactions/schemas";
import { walletListSchema } from "@/features/wallets/schemas";
import { endpoints } from "@/lib/api/endpoints";
import { serverFetch } from "@/lib/api/server-client";

import { cashFlowSchema, dashboardSummarySchema } from "./schemas";

/** Rows in "Recent Activity & Splits" (API: "powers Recent Activity… (`limit=5`)"). */
export const RECENT_LIMIT = 5;

/**
 * Everything the dashboard shows, read in parallel on the server. A section whose
 * read fails gets `null` and shows its own error, so one slow or broken endpoint
 * never blanks the whole page; the summary is required.
 */
export async function getDashboardData() {
  const optional = <T>(promise: Promise<T>) => promise.catch(() => null);
  const [summary, cashFlow, recent, wallets, notifications] = await Promise.all([
    serverFetch(endpoints.dashboard.summary(), { schema: dashboardSummarySchema }),
    optional(serverFetch(endpoints.dashboard.cashFlow(), { schema: cashFlowSchema })),
    optional(
      serverFetch(endpoints.transactions.list(), {
        query: { limit: RECENT_LIMIT },
        schema: transactionPageSchema,
      }),
    ),
    optional(serverFetch(endpoints.wallets.list(), { schema: walletListSchema })),
    optional(
      serverFetch(endpoints.notifications.list(), {
        query: { limit: 3 },
        schema: notificationPageSchema,
      }),
    ),
  ]);
  return {
    summary,
    cashFlow,
    recent,
    wallets,
    notifications: (notifications?.items ?? []) satisfies Notification[],
  };
}

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;
