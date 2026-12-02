# ADR-0005: Data fetching, caching and prefetching (Cache Components + TanStack Query)

- **Status:** Accepted
- **Date:** 2026-12-02
- **Related:** ADR-0002, ADR-0003, [research/nextjs-16-caching.md](../research/nextjs-16-caching.md) (every claim there links to nextjs.org docs)

## Context

- Goal: pages render immediately, navigations feel instant (preloaded), and nothing lags. The Brief §3 asks for "good perceived performance".
- **Constraints:**
  - Almost all data is **per-user financial data** behind a Bearer JWT held in an httpOnly cookie (ADR-0003).
  - Next 16's `'use cache'` is a **cross-user, server-side cache keyed only by its arguments**, and it **cannot read `cookies()`**. Using it for per-user data would mean passing the JWT as a cache-key argument, which puts a secret in the cache and serves data without re-authorising until expiry.
  - Money data must be fresh. The PRD (FR-21, §11.2) requires that pending or failed amounts never appear as balances, and that the dashboard agrees with the ledger.
  - Some data is **public and rarely changes**: categories and countries (public endpoints), accent colours (a fixed enum). Banks need a Bearer token but are the same for every user.
  - Some views are **highly interactive**: filters, pagination, search, polling notifications, `processing` split legs, and debounced account-name lookup.

## Decision

Three layers, each with a clear job.

### 1. Server layer: Cache Components

- `cacheComponents: true`, `partialPrefetching: true`.
- **Shared reference data uses `'use cache'`**, in `lib/api/reference.ts`.

  | Data              | Lifetime           | Tag              | Notes          |
  | ----------------- | ------------------ | ---------------- | -------------- |
  | `getCategories()` | `cacheLife('max')` | `ref:categories` | No auth needed |
  | `getCountries()`  | `cacheLife('max')` | `ref:countries`  | No auth needed |
  - Accent colours are a static enum constant, validated against the API at build time in a test. No fetch.
  - **No user token ever enters a `'use cache'` scope.** A lint rule and code review check enforce this: `reference.ts` must not import the session module.

- **Per-user data is never in the shared cache.**
  - Server Components read it through `getSession = React.cache(...)`, which dedupes cookie reads and verification **within one request**, and `serverFetch()`.
  - Each data widget is wrapped in its own `<Suspense>` with a skeleton that matches the Figma layout. The static shell (nav, headings, card frames) prerenders and paints instantly; data streams in after.
  - **Optional optimisation, used only if measured to help:** `'use cache: private'` with `cacheLife({ stale: 30, revalidate: 30, expire: 300 })` on the top navigation destinations (dashboard summary, rules summary). Private results live **only in that user's browser**, never on the server, and let per-link prefetches carry data. Tags are scoped per user: `user:{id}:dashboard`, `user:{id}:rules`, and so on.
- **The authenticated layout stays static.** Anything that reads cookies (avatar, name, unread count) sits in its own `<Suspense>`, so the layout never blocks navigation. Every segment has a `loading.tsx`.

### 2. Mutations: Server Actions

Each action follows the same flow:

1. Re-authenticate from the cookie.
2. Validate input with the shared Zod schema.
3. Call upstream.
4. Map errors to `ApiError` codes.
5. Invalidate.
6. Return a minimal typed result.

Invalidation:

- `refresh()` re-runs the page's uncached Server Component reads (the default, since per-user data isn't cached on the server).
- `updateTag('user:{id}:…')` when the private-cache optimisation is in use.
- Client components also call `queryClient.invalidateQueries` for the matching TanStack keys.
- **Query keys and cache tags are defined together** in `features/<domain>/keys.ts`, so they can't drift.
- **No optimistic updates on money movements** (Run Now, wallet move): we show pending until the server confirms. Optimistic updates are allowed for harmless toggles (notification read, preference switches).

### 3. Client layer: TanStack Query v5 for interactive islands

- Used where the client owns the interaction:
  - Transactions table (URL-synced filters and pagination)
  - Wallet and beneficiary activity tables
  - Notifications (poll every 60 s while visible; `refetchOnWindowFocus`)
  - Split-run detail while a leg is `processing` (poll every 5 s, then stop)
  - Bank list (`staleTime: 24h`)
  - Account-name resolve (`staleTime: 30m`, keyed by bank and account)
- `queryFn` → the GET-only BFF route.
- **The first page of each table is prefetched on the server** (`prefetchQuery` without await) and passed down through `<HydrationBoundary>`, so tables render with data, not spinners.
  - Under Cache Components, `dehydrate()` reads the clock during prerender. We use the timestamp-in-cache helper from the TanStack docs and keep hydrated queries inside `<Suspense>`.
- One `QueryClient` per server request and a singleton in the browser.
- Defaults:
  - `staleTime: 30s`.
  - Queries retry twice, only on network errors or 5xx.
  - **Mutations never retry automatically** (no idempotency keys upstream).

### 4. Prefetching and navigation

- Default `<Link>` partial prefetching for nav items, giving one reusable shell per route.
- `prefetch={true}` only on high-intent links: the top-nav destinations and "View" row actions.
- With Cache Components, recently visited routes stay mounted but hidden (React `<Activity>`), so back and forward keep their state.
- `next/font` for Inter (no layout shift).
- Heavy client code is loaded on demand with `dynamic(() => import(...))`: charts (Recharts), the PDF renderer, the camera capture.
- Performance is verified on a **production build**, since prefetch is off in dev. We fix every dev-overlay "blocking route" warning, and use the 16.3+ `instant()` Playwright helper for key navigations.

## Consequences

- **Positive:**
  - Instant static shells and prefetched navigations, with no cross-user cache risk and fresh money data.
  - A clear rule for reviewers: shared cache = reference data only; user data = streamed or browser-private.
- **Negative:**
  - Three caching layers to understand. This ADR and `ARCHITECTURE.md` explain them.
  - Server-side runtime caching is per serverless instance, so reference data may be refetched on cold starts. That's acceptable.
- **Risk:** `'use cache: private'` and partial prefetching are new. If they misbehave, we fall back to plain streaming, which is already correct by itself.

## Alternatives considered

| Option                                                          | Why not chosen                                                                                         |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `'use cache'` everywhere with the JWT or user ID as an argument | Puts a secret in a shared server cache and skips re-authorisation. Unsafe for financial data.          |
| TanStack Query only (client fetching, SPA-style)                | Loses SSR streaming and static shells; first paint waits for JS.                                       |
| Server Components only, no TanStack                             | Fine for static views, but filters, polling and debounced lookups become awkward full-route refreshes. |
| SWR                                                             | Comparable, but TanStack has better hydration, mutation and devtools support.                          |
