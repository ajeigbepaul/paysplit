import type { z } from "zod";
import { loginUrl } from "@/lib/auth-routes";
import { ApiContractError, ApiError, NetworkError } from "@/lib/api/errors";
import { bffPath } from "@/lib/api/endpoints";
import { APP_ERROR_CODES } from "@/lib/api/error-messages";

/**
 * Browser-side reads through the GET-only BFF (`/api/bff/...`, ADR-0003 §5). Used as the
 * `queryFn` of TanStack queries. The browser never holds the token: the BFF attaches it.
 */

export type BffQuery = Record<string, unknown> | URLSearchParams;

export type BffFetchOptions<S extends z.ZodType> = {
  query?: BffQuery;
  schema: S;
  signal?: AbortSignal;
};

/** Sends the user to log in, remembering where they were. Overridable in tests. */
export const sessionRedirect = {
  toLogin(): void {
    const { pathname, search } = window.location;
    window.location.assign(loginUrl(`${pathname}${search}`, { expired: true }));
  },
};

async function send(path: string, query: BffQuery | undefined, signal?: AbortSignal) {
  let response: Response;
  try {
    response = await fetch(bffPath(path, query), {
      method: "GET",
      headers: { accept: "application/json" },
      credentials: "same-origin",
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new NetworkError("Could not reach PaySplit", { cause: error });
  }

  if (!response.ok) {
    const body: unknown = await response.json().catch(() => undefined);
    const error = ApiError.fromResponse(response.status, body, response.headers);
    // The BFF has already cleared the cookie; leave the page.
    if (response.status === 401) sessionRedirect.toLogin();
    // The BFF could not reach the API at all: surface it as a network failure.
    if (error.code === APP_ERROR_CODES.network || error.code === APP_ERROR_CODES.timeout) {
      throw new NetworkError(error.message, {
        cause: error,
        isTimeout: error.code === APP_ERROR_CODES.timeout,
      });
    }
    throw error;
  }
  return response;
}

/**
 * GET `/api/bff{path}` and validate the JSON with `schema`.
 *
 * @throws {ApiError} non-2xx (a 401 also redirects to `/login?next=…`)
 * @throws {NetworkError} offline, or the BFF could not reach the API (`NETWORK_ERROR` / `TIMEOUT`)
 * @throws {ApiContractError} the body did not match `schema`
 */
export async function bffFetch<S extends z.ZodType>(
  path: string,
  { query, schema, signal }: BffFetchOptions<S>,
): Promise<z.output<S>> {
  const response = await send(path, query, signal);
  const text = await response.text();
  let body: unknown;
  try {
    body = text === "" ? undefined : (JSON.parse(text) as unknown);
  } catch {
    throw new ApiContractError(path, [], `Unparsable response body from ${path}`);
  }
  const result = schema.safeParse(body);
  if (!result.success) {
    console.warn("[bff] response contract mismatch", {
      path,
      issues: result.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
    throw new ApiContractError(path, result.error.issues);
  }
  return result.data;
}

/** Downloads a file through the BFF (statement CSV) and returns it with its filename. */
export async function bffDownload(
  path: string,
  { query, signal }: { query?: BffQuery; signal?: AbortSignal } = {},
): Promise<{ blob: Blob; filename: string }> {
  const response = await send(path, query, signal);
  const disposition = response.headers.get("content-disposition") ?? "";
  const filename =
    /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition)?.[1] ?? "paysplit-statement.csv";
  return { blob: await response.blob(), filename: decodeURIComponent(filename) };
}
