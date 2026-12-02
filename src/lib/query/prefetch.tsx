import "server-only";
import type { ReactNode } from "react";
import { connection } from "next/server";
import {
  HydrationBoundary,
  dehydrate,
  type QueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import type { z } from "zod";
import { serverFetch, type Query } from "@/lib/api/server-client";
import { getQueryClient } from "./get-query-client";

/**
 * Server prefetch + hydration for TanStack tables (ADR-0005 §3; nextjs-16-caching §9).
 *
 * Per-user data is never in `'use cache'`, so this always runs at request time:
 * `connection()` makes that explicit. That matters under Cache Components, where
 * `dehydrate()` reads `Date.now()` and would fail a prerender ("current-time" error).
 * Render it inside a `<Suspense>` boundary. For *cached* data, use the timestamp-in-cache
 * helper from the Next.js TanStack guide instead.
 *
 * ```tsx
 * <Suspense fallback={<TableSkeleton />}>
 *   <PrefetchBoundary prefetch={(qc) => prefetchFromApi(qc, {
 *     queryKey: transactionKeys.list(query), path: endpoints.transactions.list(), query, schema: transactionPageSchema,
 *   })}>
 *     <TransactionsTable />
 *   </PrefetchBoundary>
 * </Suspense>
 * ```
 */

export type ServerPrefetch = {
  queryKey: QueryKey;
  /** Upstream path (the same one the browser reads through `/api/bff`). */
  path: string;
  query?: Query;
  schema: z.ZodType;
};

/**
 * Starts a server-side fetch for a query without awaiting it. The pending query is
 * streamed to the client (TanStack ≥ 5.40), so rendering is not blocked.
 */
export function prefetchFromApi(
  queryClient: QueryClient,
  { queryKey, path, query, schema }: ServerPrefetch,
) {
  void queryClient.prefetchQuery({
    queryKey,
    queryFn: () => serverFetch(path, { query, schema }),
  });
}

export async function PrefetchBoundary({
  prefetch,
  children,
}: {
  prefetch: (queryClient: QueryClient) => void | Promise<void>;
  children: ReactNode;
}) {
  await connection();
  const queryClient = getQueryClient();
  await prefetch(queryClient);
  return <HydrationBoundary state={dehydrate(queryClient)}>{children}</HydrationBoundary>;
}
