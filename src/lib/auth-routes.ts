/**
 * Route groups and cookie names shared by `proxy.ts`, the session module and the
 * browser client. No secrets and no server-only imports: Proxy and the browser load it.
 */

/** Holds the API access token (ADR-0003 §2). */
export const SESSION_COOKIE_NAME = process.env.SESSION_COOKIE_NAME || "ps_session";
/** Holds the signup setupToken on the ADR-0012 fallback path only. */
export const SETUP_COOKIE_NAME = "ps_setup";

/** Routes that need a session cookie. */
export const APP_ROUTE_PREFIXES = [
  "/dashboard",
  "/onboarding",
  "/destinations",
  "/split-rules",
  "/transactions",
  "/notifications",
  "/settings",
  "/welcome",
] as const;

/** Routes for signed-out users. */
export const AUTH_ROUTE_PREFIXES = ["/login", "/signup", "/forgot-password"] as const;

export const LOGIN_PATH = "/login";
export const HOME_AFTER_LOGIN = "/dashboard";

/** `?reason=` on `/login` when the API rejected the session (shows a notice, clears the cookie). */
export const SESSION_EXPIRED_REASON = "session-expired";

function matchesPrefix(pathname: string, prefixes: readonly string[]): boolean {
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function isAppRoute(pathname: string): boolean {
  return matchesPrefix(pathname, APP_ROUTE_PREFIXES);
}

export function isAuthRoute(pathname: string): boolean {
  return matchesPrefix(pathname, AUTH_ROUTE_PREFIXES);
}

/**
 * Accepts a `?next=` value only if it is a same-origin app path, preventing open
 * redirects (`//evil.com`, `/\evil.com`, `https://…`, `javascript:`).
 */
export function safeNextPath(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return null;
  }
  try {
    const url = new URL(next, "http://paysplit.local");
    if (url.origin !== "http://paysplit.local") return null;
    const path = `${url.pathname}${url.search}${url.hash}`;
    return isAuthRoute(url.pathname) ? null : path;
  } catch {
    return null;
  }
}

/** `/login?next=…` (and `reason=session-expired` when the API ended the session). */
export function loginUrl(next?: string | null, options: { expired?: boolean } = {}): string {
  const params = new URLSearchParams();
  const safe = safeNextPath(next);
  if (safe) params.set("next", safe);
  if (options.expired) params.set("reason", SESSION_EXPIRED_REASON);
  const query = params.toString();
  return query ? `${LOGIN_PATH}?${query}` : LOGIN_PATH;
}
