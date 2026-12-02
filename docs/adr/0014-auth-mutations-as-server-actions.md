# ADR-0014: Auth mutations are Server Actions, not `/api/auth/*` route handlers

- **Status:** Accepted
- **Date:** 2026-12-02
- **Deciders:** Paul (project owner), Claude (implementation)
- **Related:** Amends [ADR-0003](0003-bff-session-httponly-cookie.md) §1 and §5. Builds on [ADR-0012](0012-prd-first-for-missing-design-and-signup-password.md) (signup chains verify → set-password in a Server Action). [API-FINDINGS A1–A4, A13](../API-FINDINGS.md). Code: `src/lib/api/action.ts`, `src/lib/session.ts`.

## Context

- ADR-0003 §1 planned ten auth **route handlers** under `app/api/auth/*` (login, signup, verify-email, resend-code, set-password, logout, change-password, forgot, verify-reset-code, reset-password). Because they change state, §5 also required each one to check the `Origin` header and a custom `x-paysplit-csrf: 1` header.
- Every other mutation in the app is already a **Server Action** (ADR-0003 §4), and ADR-0012 already chains `email/verify` → `password/set` inside one Server Action so the setupToken never leaves the server. Auth would be the only write path with a second mechanism.
- Next.js 16.4 gives Server Actions a built-in CSRF check: the request's `Origin` host is compared with `Host` / `X-Forwarded-Host`, and a mismatch is rejected (`node_modules/next/dist/docs/01-app/02-guides/server-actions.md`, "Security"). Action IDs are encrypted and unused actions are stripped from the client bundle. Actions can set and delete cookies (`cookies()` docs, "Understanding Cookie Behavior in Server Functions"), and the response re-renders the current route in the same round trip.
- Hand-written route handlers would need their own Origin and CSRF-header checks, their own JSON contract and client fetch code, and their own tests for all of it.

## Decision

All auth mutations (login, signup, verify email + set password, resend code, the set-password fallback, forgot / verify-reset-code / reset password, logout and change password) are **Server Actions** in `features/auth/actions.ts`, built with `createAction()` from `lib/api/action.ts`. There are **no `app/api/auth/*` route handlers**.

- **Public actions** (`createAction(schema, handler, { auth: "public" })`) run without a session: login, signup, verify, resend, forgot, verify-reset-code, reset.
- **Session actions** (the default) re-read the session cookie: logout, change password.
- Cookies are written only through `lib/session.ts` (`setSession`, `clearSession`, `setSetupToken`, `clearSetupToken`), with the flags from ADR-0003 §2.
- Every action returns `{ ok: true, data } | { ok: false, error: { code, message, status?, fieldErrors?, retryAfterSeconds? } }`. Tokens are never part of `data`. (A second guard using `experimental_taintUniqueValue` was tried and removed, because it moves the app to React's experimental channel; see the decision log.)
- Actions **never retry** (A13) and let Next's `redirect()` through (`unstable_rethrow`).
- The BFF route (`app/api/bff/[...path]`) stays **GET-only**, so the app has no state-changing route handler, and the custom `x-paysplit-csrf` header from ADR-0003 §5 is dropped.

This amends ADR-0003:

- **§1** "Auth route handlers under `app/api/auth/*`" → replaced by the auth Server Actions above.
- **§5** "The auth route handlers … check that the `Origin` matches the host and that the custom `x-paysplit-csrf: 1` header is present" → replaced by Next's built-in Server Action Origin check, on top of `SameSite=Lax`.

## Consequences

- **Positive:**
  - One mutation mechanism for the whole app, one result shape, one error mapping (`toActionError`), one test helper.
  - CSRF protection comes from the framework instead of hand-written checks.
  - Signup's verify → set-password chain (ADR-0012) and cookie writes share a request, with the re-rendered route in the same response.
  - Progressive enhancement: `<form action={login}>` works before hydration.
- **Negative / trade-offs:**
  - Next.js allows an action request that carries **no `Origin` header at all**, with a warning (`serverActions` config docs, `allowedOrigins`). Browsers always send `Origin` on cross-site POSTs, and `SameSite=Lax` keeps the session cookie off cross-site POSTs anyway, so the gap is limited to non-browser clients, which could call the API directly in any case.
  - Server Actions are dispatched one at a time per client, so a slow login can delay another action from the same tab. That is acceptable for auth.
  - Behind a proxy that rewrites the host, `serverActions.allowedOrigins` must list the public host (not needed on Vercel).
- **Follow-ups:**
  - Phase 3: `features/auth/actions.ts` and the ADR-0012 tests (chained success, invalid code, set failure → `SETUP_PASSWORD_PENDING`, refresh → fallback).
  - Logout: clear the cookie, `revalidatePath('/', 'layout')`, then a hard navigation, so no hidden `<Activity>` pages or client cache survive (research/nextjs-16-caching.md §7).

## Alternatives considered

| Option                                                     | Why not chosen                                                                                                                                   |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `app/api/auth/*` route handlers with Origin + CSRF header  | The ADR-0003 plan. Duplicates protections Next already gives Server Actions, and adds a second write path, JSON contract and client fetch layer. |
| Route handlers for login/logout only, actions for the rest | Two mechanisms for the same kind of work; no benefit, since actions can set and delete cookies.                                                  |
| Auth.js / NextAuth credentials provider                    | Rejected in ADR-0003: the upstream JWT already is the session.                                                                                   |
