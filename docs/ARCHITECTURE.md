# PaySplit Web: Architecture

This document describes the **current** architecture. The _why_ behind each choice is in the ADRs (`docs/adr/`), and every section links to them. When the architecture changes, this file changes in the same commit.

## 1. Overview

PaySplit Web is the customer-facing web app for PaySplit, which splits a salary into wallets and beneficiaries using rules. It is a **Next.js 16.4 App Router** app that acts as a **Backend-for-Frontend (BFF)** for the provided PaySplit API.

- The browser only ever talks to our own origin.
- The API's JWT lives in an httpOnly cookie and is attached on the server.

```mermaid
flowchart LR
  subgraph Browser
    UI[React 19 UI<br/>Server + Client Components]
    TQ[TanStack Query<br/>interactive islands]
  end
  subgraph Vercel["Next.js 16 on Vercel (Node runtime)"]
    PX[proxy.ts<br/>cookie-presence redirects]
    RSC[Server Components<br/>static shell + Suspense streaming]
    SA[Server Actions<br/>all mutations incl. auth<br/>set/clear httpOnly cookies]
    BFF["/api/bff/[...path]<br/>GET-only allowlisted proxy"]
    RC["'use cache' reference data<br/>categories · countries"]
  end
  API[(PaySplit API<br/>Bearer JWT)]

  UI -->|navigate / prefetch| PX --> RSC
  UI -->|form submit, login, signup| SA
  TQ -->|GET| BFF
  RSC -->|serverFetch + Bearer| API
  RSC --> RC -->|public GET| API
  SA -->|Bearer| API
  BFF -->|Bearer| API
```

## 2. Technology

| Concern                   | Choice                                                                                                                | ADR                                                                                                                                                 |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework                 | Next.js **16.4.x**, React **19.3**, TypeScript strict, Turbopack                                                      | [0002](adr/0002-framework-nextjs-16.md)                                                                                                             |
| Session and security      | BFF, httpOnly cookie, Server Actions (auth included), GET-only proxy, CSP                                             | [0003](adr/0003-bff-session-httponly-cookie.md), [0014](adr/0014-auth-mutations-as-server-actions.md), [0011](adr/0011-hosting-and-environments.md) |
| Money                     | Integer kobo, `lib/money.ts`                                                                                          | [0004](adr/0004-money-as-integer-kobo.md)                                                                                                           |
| Data and caching          | Cache Components (`'use cache'` for reference data only), Suspense streaming, TanStack Query v5 for interactive views | [0005](adr/0005-data-fetching-and-caching.md)                                                                                                       |
| Validation                | Zod 4 for API responses and Server Action inputs; forms use `useActionState` or plain state                           | [0006](adr/0006-runtime-validation-zod.md)                                                                                                          |
| UI                        | Tailwind v4 tokens, Radix, cva, Iconsax, Inter plus Figma's other families; charts hand-built to Figma                | [0007](adr/0007-ui-stack-and-design-tokens.md)                                                                                                      |
| Conflicts between sources | API > Brief > Figma > PRD                                                                                             | [0008](adr/0008-source-of-truth-precedence.md)                                                                                                      |
| Testing                   | Vitest, Testing Library, MSW, Playwright, axe                                                                         | [0009](adr/0009-testing-strategy.md)                                                                                                                |
| Git and CI                | Conventional Commits, phase branches, GitHub Actions                                                                  | [0010](adr/0010-conventional-commits-and-branching.md)                                                                                              |
| Hosting                   | Vercel Hobby, `fra1`, server-only env                                                                                 | [0011](adr/0011-hosting-and-environments.md)                                                                                                        |

## 3. Request lifecycles

### 3.1 Page navigation (read)

1. `<Link>` prefetches the route's **static shell** (partial prefetching). Top-nav links use `prefetch={true}`.
2. `proxy.ts`: no `ps_session` cookie → redirect to `/login?next=`.
3. The shell (layout, headings, card frames, skeletons) paints immediately.
4. Each data widget is an async Server Component inside `<Suspense>`:
   - `getSession()` is `React.cache`d per request.
   - `serverFetch(path, { schema, query })` (`lib/api/server-client.ts`) calls upstream with the Bearer token (15 s timeout) and parses the response with Zod; a mismatch is an `ApiContractError`.
5. Interactive tables are prefetched on the server into TanStack Query (`<PrefetchBoundary>` + `prefetchFromApi`, `lib/query/prefetch.tsx`) and hydrated, so they render with data. In the browser their `queryFn` is `bffFetch()` → `/api/bff/...`.
6. Upstream 401 → the session cookie is cleared → redirect to `loginUrl(next, { expired: true })` = `/login?next=…&reason=session-expired`, which shows a "session ended" notice.
   - A Server Component render can't set cookies, so there `proxy.ts` clears `ps_session` when it sees `reason=session-expired` (otherwise it would bounce the user back to `/dashboard`).
   - The BFF (`/api/bff`) and Server Actions clear the cookie themselves; `bffFetch()` then calls `window.location.assign('/login?next=…')`.

### 3.2 Mutation (write)

1. A form (controlled state or `useActionState`) submits to a **Server Action** built with `createAction(schema, handler)` (`lib/api/action.ts`). The button is disabled while pending.
2. The action validates again (plain object or `FormData`), re-reads the session (unless it is a public auth action), and calls upstream with `apiFetch(..., { token })`.
3. Success → `refresh()` (and `updateTag` if the private-cache optimisation is on) → returns `{ ok: true, data }`. The client invalidates the matching TanStack keys and shows a toast.
4. Failure → `ApiError` → `{ ok: false, error: { code, message, status?, fieldErrors?, retryAfterSeconds? } }`, with copy and the form field from `lib/api/error-messages.ts`. The form shows the field error or an alert. An upstream 401 also clears the session. **No automatic retry.**

### 3.3 Authentication ([ADR-0003](adr/0003-bff-session-httponly-cookie.md), [ADR-0012](adr/0012-prd-first-for-missing-design-and-signup-password.md), [ADR-0014](adr/0014-auth-mutations-as-server-actions.md))

Every auth mutation (login, signup, verify + set password, resend, forgot / verify-reset-code / reset, logout, change password) is a **Server Action**; there are no `/api/auth/*` route handlers. Next's built-in Server Action Origin check replaces the hand-written CSRF header check. Cookies are written only through `lib/session.ts`. The token stays behind `server-only` modules and is never returned from an action or loader.

```mermaid
sequenceDiagram
  participant B as Browser (create-account + OTP modals)
  participant N as Next.js Server Actions
  participant A as PaySplit API
  B->>N: signup({first, last, email})   (password stays in tab memory)
  N->>A: POST /auth/signup
  B->>N: verifyEmailAndSetPassword({email, code, password, confirm})
  N->>A: POST /auth/email/verify → setupToken (stays on server)
  N->>A: POST /auth/password/set (Bearer setupToken) → token + onboarding
  N-->>B: Set-Cookie ps_session (httpOnly); returns onboarding only
```

- **Fallback:** after a refresh, `ACCOUNT_SETUP_INCOMPLETE`, or a `password/set` failure, the user verifies the code and then uses the standalone "Create your password" step. The setupToken is held in the `ps_setup` httpOnly cookie (15 minutes) on this path only.
- **Login:** `rememberMe` gives a 30-day cookie, otherwise a session cookie. Flags: `HttpOnly; SameSite=Lax; Path=/`, plus `Secure` in production.
- **Logout:** calls upstream, clears the cookie, `revalidatePath('/', 'layout')`, and does a hard navigation to `/`.

## 4. Caching model ([ADR-0005](adr/0005-data-fetching-and-caching.md))

| Data                                                                                  | Layer                                                                                                                   | Lifetime           | Invalidation                                                 |
| ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------ | ------------------------------------------------------------ |
| Categories, countries                                                                 | `'use cache'` (server, shared)                                                                                          | `cacheLife('max')` | Deploy, or tag `ref:*`                                       |
| Accent colours                                                                        | Static constant                                                                                                         | —                  | —                                                            |
| Banks                                                                                 | TanStack (browser)                                                                                                      | `staleTime` 24 h   | —                                                            |
| Dashboard, rules summary, wallets, beneficiaries, profile, KYC status, salary account | Server Components, streamed, **not cached on the server** (optionally `'use cache: private'`, 30 s stale, browser only) | Per request        | `refresh()` / `updateTag('user:{id}:…')` from Server Actions |
| Transactions, wallet/beneficiary activity, split runs                                 | TanStack (hydrated from the server)                                                                                     | `staleTime` 30 s   | `invalidateQueries` after mutations                          |
| Notifications                                                                         | TanStack, polled every 60 s while visible                                                                               | —                  | Mark read / read all                                         |
| Split run with a `processing` leg, salary account `pending`                           | TanStack, polled every 5 s / 15 s                                                                                       | Until settled      | —                                                            |

**Hard rule:** no user token or user-specific data ever enters a shared `'use cache'` scope.

## 5. Source layout

```
src/
  app/
    (marketing)/page.tsx                    Landing page
    (auth)/layout.tsx                       Landing background + modal shell
    (auth)/login · signup · signup/verify · signup/password · forgot-password/*
    (app)/layout.tsx                        Static shell: TopNav; user bits in <Suspense>
    (app)/dashboard · onboarding/kyc · onboarding/setup
    (app)/destinations/(wallets|beneficiaries) · destinations/wallets/[id] · destinations/beneficiaries/[id]
    (app)/split-rules · split-rules/history · split-rules/history/[id]
    (app)/transactions · transactions/[id] · notifications · settings
    api/bff/[...path]/route.ts              GET-only BFF (no /api/auth: auth is Server Actions, ADR-0014)
    providers.tsx                           QueryClientProvider (+ devtools in dev)
    error.tsx · not-found.tsx · global-error.tsx
  proxy.ts                                  Cookie-presence redirects
  features/<domain>/         auth · onboarding · eligibility · kyc · salary-account · setup · categories
                             dashboard · wallets · beneficiaries (+ banks) · split-rules · split-runs
                             transactions · notifications · settings · dev
    ├─ schemas.ts            Zod (requests + responses) and pure helpers
    ├─ status.ts             Status mappers with an `unknown` fallback (kyc, salary-account, split-runs, transactions)
    ├─ keys.ts               TanStack query keys + cache tags (defined together)
    ├─ queries.ts            server loaders + client hooks
    ├─ actions.ts            Server Actions (createAction)
    └─ components/
  components/ui/             Design-system primitives (Radix + cva)
  components/layout/         TopNav, PageHeader, Breadcrumbs, AuthModalShell
  lib/  money.ts · dates.ts · env.ts · session.ts · mask.ts · auth-routes.ts (route groups, cookie names, safe ?next=)
        api/   http.ts (token-agnostic apiFetch) · server-client.ts (serverFetch) · action.ts (createAction)
               endpoints.ts (paths + BFF allowlist) · errors.ts · error-messages.ts · pagination.ts
               schema-helpers.ts · reference.ts ('use cache')
        query/ get-query-client.ts · browser-fetch.ts (bffFetch) · prefetch.tsx (PrefetchBoundary)
  styles/tokens.css          Figma tokens → CSS variables (@theme)
  mocks/                     MSW handlers + fixtures (public ones recorded; the rest synthetic until recorded)
tests/e2e/                   Playwright + axe
```

**Dependency rules** (enforced by ESLint `no-restricted-imports`):

- `components/ui` imports nothing from `features/`.
- One feature may import only another feature's `schemas` and `keys`, never its components or actions.
- `lib/api/http.ts`, `lib/api/server-client.ts`, `lib/api/action.ts` and `lib/session.ts` are `server-only`.
- `lib/api/reference.ts` must not import `lib/session.ts` (lint rule); it also uses the session-free `http.ts`, never `server-client.ts`.

## 6. Cross-cutting concerns

- **Eligibility gating.** `useEligibility()` combines onboarding, KYC status and salary-account status into capabilities (`canRunSplit`, `canMoveFunds`, `canActivateRules`, …). `<GatedAction>` disables the control and explains the next step. The backend still enforces everything (A11).
- **UI states.** Every data view renders through `<DataState>`: skeleton → empty (PRD copy, CTA) → error (retry, provider-down copy) → content. Status is always text plus an icon.
- **Errors.** `ApiError { status, code, message, fieldErrors }`, mapped through `error-messages.ts` to user copy and form fields.
- **Money and dates.** Only through `lib/money.ts` and `lib/dates.ts` (Africa/Lagos).
- **Accessibility (WCAG 2.2 AA):**
  - Radix primitives, a skip link, landmarks, one `h1` per page.
  - Labelled inputs with `aria-describedby` errors; focus moves to the first error on submit.
  - A visible 2 px focus ring; targets ≥24 px; `prefers-reduced-motion` respected.
  - Charts come with data tables. Contrast policy per ADR-0007.
  - axe runs in CI.
- **Security:**
  - The JWT never reaches JavaScript.
  - All mutations, auth included, are Server Actions, which Next rejects when the `Origin` host doesn't match (ADR-0014). There is no state-changing route handler.
  - The token lives only in `server-only` modules (`lib/session.ts`, `lib/api/server-client.ts`) and is never returned to the client. (`experimental.taint` was tried and removed because it moves the app to React's experimental channel.)
  - The GET-only proxy uses an allowlist and blocks admin paths.
  - A fixed CSP and security headers on every route (`src/lib/security-headers.ts`; nonces ruled out because they disable prerendered shells, ADR-0011).
  - BVN/NIN and account numbers are masked.
  - No `dangerouslySetInnerHTML`; no secrets in `NEXT_PUBLIC_*`.
- **Performance:**
  - Static shells with partial prefetching; Suspense streaming.
  - `next/font` self-hosts every family; the camera loads only on the liveness step.
  - Route-level `loading.tsx`.
  - Web Vitals via Vercel Speed Insights.

## 7. Known limitations

See [API-FINDINGS.md](API-FINDINGS.md) (⚠️ rows) and [FIGMA-GAPS.md](FIGMA-GAPS.md). The main ones:

- Receipts download as PNG (drawn client-side) and statements as the API's CSV; there is no PDF.
- The percentage base is ambiguous upstream.
- Avatars are capped at 4 MB.
- There are no idempotency keys upstream.
