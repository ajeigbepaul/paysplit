import "server-only";
import * as React from "react";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME, SETUP_COOKIE_NAME } from "@/lib/auth-routes";

/**
 * The session is the upstream API's JWT, kept in an httpOnly cookie (ADR-0003 §2).
 * It never reaches browser JavaScript: only Server Components, Server Actions and
 * Route Handlers read it, through this module.
 */

/** 30 days, matching the API's `rememberMe` token lifetime (API-FINDINGS A1). */
export const REMEMBER_ME_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
/** 15 minutes for the signup setupToken on the ADR-0012 fallback path. */
export const SETUP_TOKEN_MAX_AGE_SECONDS = 60 * 15;

export type Session = { readonly token: string };

export type CookieOptions = {
  httpOnly: true;
  secure: boolean;
  sameSite: "lax";
  path: "/";
  maxAge?: number;
};

/** Flags shared by both cookies. `Secure` is on in production (localhost is plain HTTP). */
export function baseCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  };
}

/** Remember me → 30-day cookie; otherwise a session cookie (no `Max-Age`). */
export function sessionCookieOptions({ rememberMe }: { rememberMe: boolean }): CookieOptions {
  const base = baseCookieOptions();
  return rememberMe ? { ...base, maxAge: REMEMBER_ME_MAX_AGE_SECONDS } : base;
}

export function setupCookieOptions(): CookieOptions {
  return { ...baseCookieOptions(), maxAge: SETUP_TOKEN_MAX_AGE_SECONDS };
}

// ---------------------------------------------------------------------------
// Taint: a defence-in-depth guard so the token can never be passed to a Client
// Component, even by mistake. Needs `experimental.taint` (React's experimental
// channel); elsewhere (tests, stable React) the API is absent and this is a no-op.
// ---------------------------------------------------------------------------

type TaintUniqueValue = (message: string, lifetime: object, value: string) => void;

const taintUniqueValue = (React as unknown as { experimental_taintUniqueValue?: TaintUniqueValue })
  .experimental_taintUniqueValue;

/** Marks `token` as unpassable to the client while `lifetime` is alive. */
export function taintToken(token: string, lifetime: object): void {
  taintUniqueValue?.(
    "The PaySplit access token must never be sent to the browser (ADR-0003).",
    lifetime,
    token,
  );
}

// ---------------------------------------------------------------------------
// Reading
// ---------------------------------------------------------------------------

/**
 * The current session, or `null`. Memoised per request with `React.cache`, so every
 * Server Component in one render shares one cookie read (ADR-0005 §1).
 *
 * Presence only: the API is the judge of validity. A revoked or expired token comes
 * back as a 401, which `serverFetch` turns into a cleared session.
 */
export const getSession = React.cache(async (): Promise<Session | null> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const session: Session = Object.freeze({ token });
  taintToken(token, session);
  return session;
});

// ---------------------------------------------------------------------------
// Writing: only valid in Server Actions and Route Handlers.
// ---------------------------------------------------------------------------

export async function setSession(token: string, { rememberMe }: { rememberMe: boolean }) {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, sessionCookieOptions({ rememberMe }));
}

/** Expires the session cookie with the same flags it was set with. */
export async function clearSession() {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, "", { ...baseCookieOptions(), maxAge: 0 });
}

/**
 * Clears the session where that is allowed (Server Actions, Route Handlers) and does
 * nothing during a Server Component render, where Next forbids setting cookies.
 * In a render, `proxy.ts` clears the cookie when we redirect to `/login?reason=session-expired`.
 */
export async function tryClearSession(): Promise<boolean> {
  try {
    await clearSession();
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Signup setupToken (ADR-0012 fallback path only)
// ---------------------------------------------------------------------------

export async function getSetupToken(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(SETUP_COOKIE_NAME)?.value ?? null;
  return token || null;
}

export async function setSetupToken(token: string) {
  const store = await cookies();
  store.set(SETUP_COOKIE_NAME, token, setupCookieOptions());
}

export async function clearSetupToken() {
  const store = await cookies();
  store.set(SETUP_COOKIE_NAME, "", { ...baseCookieOptions(), maxAge: 0 });
}
