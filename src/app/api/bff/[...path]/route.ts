import { ApiError, NetworkError } from "@/lib/api/errors";
import { APP_ERROR_CODES } from "@/lib/api/error-messages";
import { filterQuery, matchBffRoute } from "@/lib/api/endpoints";
import { apiFetchRaw } from "@/lib/api/http";
import { clearSession, getSession } from "@/lib/session";

/**
 * GET-only, allowlisted passthrough from the browser to the PaySplit API (ADR-0003 §5).
 *
 * - The browser never sees the token: it is read from the httpOnly cookie here.
 * - Only customer GET endpoints in `BFF_ALLOWLIST` are reachable; `/admin/*` and unknown
 *   paths are 404. Only allowlisted query parameters are forwarded.
 * - GET has no side effects upstream, so this route is not a CSRF target. Mutations go
 *   through Server Actions (ADR-0014).
 * - Under Cache Components a GET Route Handler that reads the request runs at request
 *   time; there is no `dynamic` segment config to set (it was removed in 16.0).
 */

type Context = { params: Promise<{ path?: string[] }> };

const NO_STORE = {
  "cache-control": "private, no-store",
  "x-content-type-options": "nosniff",
} as const;

function errorJson(status: number, body: Record<string, unknown>, headers?: HeadersInit) {
  return Response.json(
    { statusCode: status, ...body },
    { status, headers: { ...NO_STORE, ...Object.fromEntries(new Headers(headers)) } },
  );
}

const notFound = () => errorJson(404, { message: "Not found" });

async function sessionEnded() {
  await clearSession();
  return errorJson(401, {
    code: APP_ERROR_CODES.sessionExpired,
    message: "Your session has ended. Please log in again.",
  });
}

export async function GET(request: Request, context: Context): Promise<Response> {
  const { path = [] } = await context.params;
  const route = matchBffRoute(path);
  if (!route) return notFound();

  const session = await getSession();
  if (!session) {
    return errorJson(401, {
      code: APP_ERROR_CODES.unauthenticated,
      message: "You need to log in.",
    });
  }

  const upstreamPath = `/${path.map(encodeURIComponent).join("/")}`;
  const query = filterQuery(route, new URL(request.url).searchParams);

  let upstream: Response;
  try {
    upstream = await apiFetchRaw(upstreamPath, {
      query,
      token: session.token,
      signal: request.signal,
    });
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) return sessionEnded();
      const rateLimit =
        error.retryAfterSeconds !== undefined
          ? { "retry-after": String(error.retryAfterSeconds) }
          : undefined;
      return errorJson(error.status, error.toJSON(), rateLimit);
    }
    if (error instanceof NetworkError) {
      return errorJson(error.isTimeout ? 504 : 502, {
        code: error.isTimeout ? APP_ERROR_CODES.timeout : APP_ERROR_CODES.network,
        message: error.message,
      });
    }
    throw error;
  }

  const headers = new Headers(NO_STORE);
  const contentType = upstream.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);

  if (route.download) {
    headers.set("content-type", contentType ?? "text/csv; charset=utf-8");
    headers.set(
      "content-disposition",
      upstream.headers.get("content-disposition") ??
        `attachment; filename="${route.download.filename(new Date())}"`,
    );
  }

  // Stream the body through untouched; the browser client validates JSON with Zod.
  return new Response(upstream.body, { status: upstream.status, headers });
}
