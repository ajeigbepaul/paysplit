import { cache } from "react";
import {
  QueryClient,
  defaultShouldDehydrateQuery,
  isServer,
  type DefaultOptions,
} from "@tanstack/react-query";
import { isRetryableError } from "@/lib/api/errors";

/**
 * TanStack Query v5 client (ADR-0005 §3).
 * - Server: one client per request (`React.cache`), so users never share a cache.
 * - Browser: one singleton for the app's lifetime.
 */

export const DEFAULT_STALE_TIME_MS = 30_000;
const MAX_QUERY_RETRIES = 2;

/** Retry a query at most twice, and only for network failures or 5xx. Never for 4xx. */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  return failureCount < MAX_QUERY_RETRIES && isRetryableError(error);
}

export const queryClientDefaults: DefaultOptions = {
  queries: {
    staleTime: DEFAULT_STALE_TIME_MS,
    retry: shouldRetryQuery,
  },
  mutations: {
    // No idempotency keys upstream (A13): a mutation is never repeated automatically.
    retry: 0,
  },
  dehydrate: {
    // Stream queries that are still pending when the server render finishes.
    shouldDehydrateQuery: (query) =>
      defaultShouldDehydrateQuery(query) || query.state.status === "pending",
    // Next.js redacts server errors itself; keep messages for the error boundary.
    shouldRedactErrors: () => false,
  },
};

export function makeQueryClient(): QueryClient {
  return new QueryClient({ defaultOptions: queryClientDefaults });
}

/** Per-request on the server (a no-op wrapper outside React Server Components). */
const getRequestQueryClient = cache(makeQueryClient);

let browserQueryClient: QueryClient | undefined;

export function getQueryClient(): QueryClient {
  if (isServer) return getRequestQueryClient();
  // Reusing the browser client keeps the cache if React suspends during the first render.
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}
