# ADR-0003: Backend-for-Frontend with an httpOnly session cookie

- **Status:** Accepted; §1 and §5 amended by [ADR-0013](0013-auth-mutations-as-server-actions.md) (auth mutations are Server Actions, not route handlers)
- **Date:** 2026-12-02
- **Related:** ADR-0002 (framework), [API findings A1–A4, A12](../API-FINDINGS.md), Brief §3 ("Sessions/tokens handled sensibly on the client; no secrets exposed")

## Context

- The PaySplit API authenticates with a **Bearer JWT only**. There is no refresh token and no cookies; `rememberMe` issues a 30-day token. Logout and password change revoke tokens server-side.
- The API's **CORS reflects any origin with credentials**, so a browser-only SPA would work, but it would have to keep the JWT in JavaScript-readable storage, where any XSS could steal it.
- Signup issues a short-lived `setupToken` that has to survive from the email-code step to the set-password step.
- This is a payments product. The brief and PRD (FR-26, §11.1) call for protecting secrets and sessions. The user explicitly prefers a server-side approach.

## Decision

The Next.js server acts as a **BFF (Backend-for-Frontend)**. The browser only talks to our own origin, and **the JWT never reaches browser JavaScript**.

1. _(Superseded by ADR-0013: these are Server Actions in `features/auth/actions.ts`.)_ **Auth route handlers** under `app/api/auth/*`: `login`, `signup`, `verify-email`, `resend-code`, `set-password`, `logout`, `change-password`, `forgot`, `verify-reset-code`, `reset-password`.
   - Each calls upstream and then sets or clears cookies.
   - Responses carry user and onboarding data, never tokens.
2. **Cookies:**
   - `ps_session` holds the access token. It is `HttpOnly; Secure; SameSite=Lax; Path=/`, with `Max-Age=30d` when Remember me is ticked, otherwise a session cookie.
   - `ps_setup` holds the signup `setupToken`. Same flags, `Max-Age=900`, cleared after `password/set`.
   - Password change swaps `ps_session` for the new token the API returns.
3. **Server data access** (`lib/api/server-client.ts`, marked `server-only`):
   - Reads `ps_session` and calls upstream with `Authorization: Bearer`.
   - Used by Server Components, Server Actions and route handlers.
4. **Mutations use Server Actions** (`features/<domain>/actions.ts`).
   - Each action re-reads the session and calls upstream. Next.js only accepts Server Actions from the same origin.
   - Each action returns a typed result `{ ok, data } | { ok: false, error }` and invalidates caches (see ADR-0005).
   - Multipart uploads (KYC documents, selfie, avatar) also go through Server Actions, with `serverActions.bodySizeLimit: '4mb'`.
5. **Client-side reads** go through `app/api/bff/[...path]/route.ts`, a **GET-only** passthrough used by TanStack Query `queryFn`s:
   - An **allowlist** of customer API paths; `/admin/*` and unknown paths return 404.
   - Forwards the query string and the Bearer token.
   - Streams `text/csv` with `Content-Disposition` for statement export.
   - Upstream 401 → clears the cookie and returns 401; the client then redirects to `/login?next=…`.
   - Because it's GET-only and the GET endpoints don't change anything, it isn't a CSRF target.
   - _(Superseded by ADR-0013: there are no state-changing route handlers; Server Actions get Next's built-in Origin check.)_ The auth route handlers (step 1) **do** change state, so they check that the `Origin` matches the host and that the custom `x-paysplit-csrf: 1` header is present, on top of `SameSite=Lax`.
6. **Route protection** in `proxy.ts` (Next 16's rename of `middleware.ts`; confirmed in ADR-0002):
   - No `ps_session` on app routes → redirect to `/login?next=`.
   - Session present on auth routes → redirect to `/dashboard`.
   - Real validity is still enforced by the upstream 401.
7. **Upstream base URL** lives in a server-only env var `PAYSPLIT_API_BASE_URL`, validated with Zod at boot. Nothing upstream-related is prefixed `NEXT_PUBLIC_`.

## Consequences

- **Positive:**
  - Tokens can't be read by XSS.
  - Rate-limit and `Content-Disposition` headers become readable.
  - The API base URL stays hidden.
  - Server Components can fetch per-user data for SSR and streaming.
  - Admin endpoints can't be reached from the client.
- **Negative:**
  - An extra network hop for client-side requests.
  - Vercel's request body limit is about 4.5 MB. KYC files (≤2 MB each) are fine, but a 5 MB avatar (allowed by the API) would fail. We **compress avatars client-side** and cap them at 4 MB, and document the limit.
  - Server Actions are only POST, so actions don't benefit from HTTP caching. That's fine: we never want mutations cached.
- **Follow-ups:** tests for the allowlist, cookie flags, CSRF rejection and 401 handling (Phase 2).

## Alternatives considered

| Option                                              | Why not chosen                                                                                                                                      |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| SPA calls the API directly, token in `localStorage` | Simplest, but the token is exposed to XSS. Weak story for a fintech assessment.                                                                     |
| Token in memory only                                | Lost on refresh; with no refresh endpoint, users would re-login on every reload.                                                                    |
| Auth.js / NextAuth credentials provider             | Adds a session layer and JWT re-wrapping we don't need. The upstream token _is_ the session, and a few hand-written handlers are clearer to review. |
