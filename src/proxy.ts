import { NextResponse, type NextRequest } from "next/server";
import {
  HOME_AFTER_LOGIN,
  SESSION_COOKIE_NAME,
  SESSION_EXPIRED_REASON,
  isAppRoute,
  isAuthRoute,
  loginUrl,
  safeNextPath,
} from "@/lib/auth-routes";

/**
 * Cheap, optimistic redirects on cookie *presence* (ADR-0003 §6). Real validity is
 * enforced by the API's 401 in every data read and Server Action; never rely on this
 * alone (Next docs: Proxy + Server Functions).
 */
export function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE_NAME)?.value);

  if (isAppRoute(pathname) && !hasSession) {
    return NextResponse.redirect(new URL(loginUrl(`${pathname}${search}`), request.url));
  }

  if (isAuthRoute(pathname) && hasSession) {
    // The API rejected this session during a render, where cookies can't be cleared.
    // Clear it here and show the login page instead of bouncing back to the app.
    if (searchParams.get("reason") === SESSION_EXPIRED_REASON) {
      const response = NextResponse.next();
      response.cookies.set(SESSION_COOKIE_NAME, "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
      return response;
    }
    const next = safeNextPath(searchParams.get("next")) ?? HOME_AFTER_LOGIN;
    return NextResponse.redirect(new URL(next, request.url));
  }

  return NextResponse.next();
}

export const config = {
  // Only the guarded route groups. This leaves out `/`, `/api/*`, `/design-system`,
  // `_next/*` and static files by construction (matchers must be literals).
  matcher: [
    "/dashboard/:path*",
    "/onboarding/:path*",
    "/destinations/:path*",
    "/split-rules/:path*",
    "/transactions/:path*",
    "/notifications/:path*",
    "/settings/:path*",
    "/welcome/:path*",
    "/login/:path*",
    "/signup/:path*",
    "/forgot-password/:path*",
  ],
};
