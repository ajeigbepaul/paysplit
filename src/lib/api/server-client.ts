import "server-only";
import type { z } from "zod";
import { getSession, tryClearSession } from "@/lib/session";
import { ApiError } from "./errors";
import { APP_ERROR_CODES } from "./error-messages";
import { apiFetch, apiFetchRaw, type ApiFetchOptions, type ApiRequestOptions } from "./http";

/**
 * Server-side data access for per-user data (ADR-0003 §3). Used by Server Components,
 * Server Actions and Route Handlers. Never call these inside `'use cache'`.
 */

export { apiFetch, apiFetchRaw, buildApiUrl, DEFAULT_TIMEOUT_MS } from "./http";
export type { ApiFetchOptions, ApiRequestOptions, Query, QueryValue, HttpMethod } from "./http";

type Parsed<S> = S extends z.ZodType ? z.output<S> : unknown;

export type ServerFetchOptions<S extends z.ZodType | undefined = undefined> = Omit<
  ApiFetchOptions<S>,
  "token"
>;

/** Thrown when there is no session cookie at all (no upstream call is made). */
export function unauthenticatedError(): ApiError {
  return new ApiError({
    status: 401,
    code: APP_ERROR_CODES.unauthenticated,
    message: "You need to log in.",
  });
}

async function requireToken(): Promise<string> {
  const session = await getSession();
  if (!session) throw unauthenticatedError();
  return session.token;
}

async function onUnauthorized(error: unknown): Promise<never> {
  // The token was revoked (logout elsewhere, password change) or expired (A1, A2).
  if (error instanceof ApiError && error.status === 401) await tryClearSession();
  throw error;
}

/**
 * `apiFetch` with the session's Bearer token. On a 401 the session cookie is cleared
 * (where Next allows it) and the `ApiError` is rethrown, so the caller can redirect to
 * `loginUrl(next, { expired: true })`.
 */
export async function serverFetch<S extends z.ZodType | undefined = undefined>(
  path: string,
  options: ServerFetchOptions<S> = {},
): Promise<Parsed<S>> {
  const token = await requireToken();
  try {
    return await apiFetch(path, { ...options, token });
  } catch (error) {
    return onUnauthorized(error);
  }
}

/** `apiFetchRaw` with the session's token, for streaming (the BFF's CSV export). */
export async function serverFetchRaw(
  path: string,
  options: Omit<ApiRequestOptions, "token"> = {},
): Promise<Response> {
  const token = await requireToken();
  try {
    return await apiFetchRaw(path, { ...options, token });
  } catch (error) {
    return onUnauthorized(error);
  }
}
