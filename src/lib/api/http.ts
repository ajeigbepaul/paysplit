import "server-only";
import type { z } from "zod";
import { env } from "@/lib/env";
import { ApiContractError, ApiError, NetworkError } from "./errors";

/**
 * The token-agnostic upstream client. It knows nothing about sessions, so the shared
 * `'use cache'` reference loaders can use it safely (ADR-0005). Per-user calls go
 * through `serverFetch` in `server-client.ts`, which adds the session token.
 */

export const DEFAULT_TIMEOUT_MS = 15_000;

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type QueryValue = string | number | boolean | null | undefined;
export type Query = Record<string, QueryValue | readonly QueryValue[]>;

export type ApiRequestOptions = {
  method?: HttpMethod;
  query?: Query | URLSearchParams;
  /** JSON body. Mutually exclusive with `formData`. */
  json?: unknown;
  /** Multipart body (KYC documents, selfie, avatar). */
  formData?: FormData;
  /** Bearer token: the session token, or the signup setupToken. */
  token?: string | null;
  headers?: HeadersInit;
  signal?: AbortSignal;
  timeoutMs?: number;
};

export type ApiFetchOptions<S extends z.ZodType | undefined = undefined> = ApiRequestOptions & {
  /** Validates the parsed body. On mismatch: a warning, then `ApiContractError` (ADR-0006). */
  schema?: S;
};

type Parsed<S> = S extends z.ZodType ? z.output<S> : unknown;

/** Builds `${PAYSPLIT_API_BASE_URL}${path}?${query}`, skipping empty query values. */
export function buildApiUrl(path: string, query?: Query | URLSearchParams): URL {
  if (!path.startsWith("/")) throw new Error(`API paths must start with "/": ${path}`);
  const url = new URL(`${env.PAYSPLIT_API_BASE_URL}${path}`);
  if (query instanceof URLSearchParams) {
    query.forEach((value, key) => url.searchParams.append(key, value));
  } else if (query) {
    for (const [key, raw] of Object.entries(query)) {
      const values = Array.isArray(raw) ? raw : [raw];
      for (const value of values) {
        if (value === undefined || value === null || value === "") continue;
        url.searchParams.append(key, String(value));
      }
    }
  }
  return url;
}

function isAbortError(error: unknown, name: string): boolean {
  return typeof error === "object" && error !== null && (error as { name?: unknown }).name === name;
}

/**
 * Sends a request and returns the raw `Response` for a 2xx answer. Non-2xx answers
 * become `ApiError`; transport failures and timeouts become `NetworkError`.
 * The BFF uses this directly to stream bodies (CSV export).
 */
export async function apiFetchRaw(
  path: string,
  options: ApiRequestOptions = {},
): Promise<Response> {
  const {
    method = "GET",
    query,
    json,
    formData,
    token,
    signal,
    timeoutMs = DEFAULT_TIMEOUT_MS,
  } = options;
  if (json !== undefined && formData) throw new Error("Pass either `json` or `formData`, not both");

  const url = buildApiUrl(path, query);
  const headers = new Headers(options.headers);
  headers.set("accept", "application/json, text/csv;q=0.9, */*;q=0.8");
  if (token) headers.set("authorization", `Bearer ${token}`);
  let body: BodyInit | undefined;
  if (json !== undefined) {
    headers.set("content-type", "application/json");
    body = JSON.stringify(json);
  } else if (formData) {
    body = formData; // fetch sets the multipart boundary itself
  }

  const timeout = AbortSignal.timeout(timeoutMs);
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;

  let response: Response;
  try {
    response = await fetch(url, { method, headers, body, signal: combined, redirect: "manual" });
  } catch (error) {
    // The caller cancelled: let that surface unchanged.
    if (signal?.aborted) throw error;
    const isTimeout = timeout.aborted || isAbortError(error, "TimeoutError");
    throw new NetworkError(
      isTimeout
        ? `PaySplit API timed out after ${timeoutMs} ms (${method} ${path})`
        : `PaySplit API unreachable (${method} ${path})`,
      { cause: error, isTimeout },
    );
  }

  if (!response.ok) {
    const errorBody = await readBody(response).catch(() => undefined);
    throw ApiError.fromResponse(response.status, errorBody, response.headers);
  }
  return response;
}

/** Parses JSON, CSV/text, or an empty body (`undefined`). */
async function readBody(response: Response): Promise<unknown> {
  if (response.status === 204 || response.status === 205) return undefined;
  const text = await response.text();
  if (text === "") return undefined;
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("json")) return JSON.parse(text) as unknown;
  if (contentType.includes("text/csv") || contentType.startsWith("text/")) return text;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

/** Logs a contract mismatch without leaking the payload (it may hold personal data). */
function warnContract(method: string, path: string, error: z.ZodError) {
  console.warn("[api] response contract mismatch", {
    method,
    path,
    issues: error.issues.map((issue) => ({
      path: issue.path.join("."),
      code: issue.code,
      message: issue.message,
    })),
  });
}

/**
 * Calls the PaySplit API and returns the parsed body, validated by `schema` when given.
 *
 * @throws {ApiError} non-2xx answer (status, `code`, field errors, retry-after)
 * @throws {NetworkError} unreachable or timed out (15 s by default)
 * @throws {ApiContractError} the body did not match `schema`
 */
export async function apiFetch<S extends z.ZodType | undefined = undefined>(
  path: string,
  options: ApiFetchOptions<S> = {},
): Promise<Parsed<S>> {
  const { schema, ...request } = options;
  const response = await apiFetchRaw(path, request);

  let body: unknown;
  try {
    body = await readBody(response);
  } catch (error) {
    throw new ApiContractError(path, [], `Unparsable response body from ${path}: ${String(error)}`);
  }

  if (!schema) return body as Parsed<S>;
  const result = schema.safeParse(body);
  if (!result.success) {
    warnContract(request.method ?? "GET", path, result.error);
    throw new ApiContractError(path, result.error.issues);
  }
  return result.data as Parsed<S>;
}
