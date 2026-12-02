# Next.js 16.4 caching, prefetching and "instant navigation" — research notes for PaySplit

Researched 2026-12-02 against the live nextjs.org docs (pages show `lastUpdated` between 2026-06 and 2026-11-18) and the Next.js 16.x release posts. Target stack: `next@16.4.6`, `react@19.3.1`, BFF pattern (Bearer JWT kept in an httpOnly cookie by our Next.js server, external REST API).

Short version: the "cache hooks" the user means are **Cache Components** (`'use cache'`, `'use cache: private'`, `cacheLife`, `cacheTag`, `updateTag`), plus **Partial Prefetching**. As of 16.4 Next.js recommends this model for every app. The fast path comes from a prerendered static shell, Suspense streaming and route-level App Shell prefetching. It does **not** come from caching per-user financial data in a shared server cache, and that is the part to avoid.

---

## 1. The Cache Components model in 16.x

### Enabling it

```ts
// next.config.ts
const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true, // set explicitly; leaving it unset logs a warning
};
```

- `cacheComponents` was stabilized in **16.0.0** and moved to a top-level option. It replaces `experimental.ppr`, `experimental.useCache` and `experimental.dynamicIO`. Partial Prerendering is the default behavior under it. Source: https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents
- `partialPrefetching` was introduced in **16.3.0** and requires `cacheComponents`. If you leave it unset, it behaves like `false` and logs a warning. "Both features will be enabled everywhere in the next major release, and the options will be removed." Source: https://nextjs.org/docs/app/api-reference/config/next-config-js/partialPrefetching
- The 16.4 blog says: "Starting with Next.js 16.4, we're excited to recommend Cache Components as the best choice for every Next.js app." New `create-next-app` apps have it on by default, and it "will become the default in Next.js 17." Source: https://nextjs.org/blog/next-16-4
- **Cache Components requires the Node.js runtime.** Remove any `export const runtime`, including `'nodejs'` and the deprecated `'edge'`. Source: https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents
- Data fetching is **dynamic by default**. Nothing is cached unless you opt in. Source: same page, and https://nextjs.org/blog/next-16

### Directive status as of 16.4

| Directive              | Status                                                                                                                                  | Server storage                                                  | Can read `cookies()`/`headers()`/`searchParams`                                        | Scope                       |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------- | --------------------------- |
| `'use cache'`          | **Stable** since 16.0.0 ("stabilized and is enabled with the Cache Components feature")                                                 | In-memory LRU by default, or a configured `cacheHandlers`       | **No**: throws `next-request-in-use-cache`, and the restriction follows the call stack | **Shared across all users** |
| `'use cache: private'` | Shipped with 16.0.0 under Cache Components. No experimental flag needed beyond `cacheComponents`; the docs do not label it experimental | **None across production requests** (request-level dedupe only) | **Yes** (not `connection()`)                                                           | Per-client (browser memory) |
| `'use cache: remote'`  | Shipped with 16.0.0 under Cache Components. Needs a remote `cacheHandlers` entry (platforms usually provide one)                        | Remote handler (Redis/KV and similar)                           | No (pass values as arguments)                                                          | Shared across all users     |

Sources: https://nextjs.org/docs/app/api-reference/directives/use-cache, https://nextjs.org/docs/app/api-reference/directives/use-cache-private, https://nextjs.org/docs/app/api-reference/directives/use-cache-remote (comparison table)

`cacheLife` and `cacheTag` were **stabilized in 16.0.0**. The `unstable_cacheLife` and `unstable_cacheTag` names are deprecated. Sources: https://nextjs.org/docs/app/api-reference/functions/cacheLife, https://nextjs.org/docs/app/api-reference/functions/cacheTag

### Rules about cookies() and headers()

- Inside `'use cache'`, you cannot call `cookies()`, `headers()` or `searchParams`, and neither can any helper the function calls. "On a dynamically rendered route this surfaces when the route runs, so it can pass `next build` and fail under `next start`." The fix is to read the value outside the cached scope and pass it in as an argument. Source: https://nextjs.org/docs/app/api-reference/directives/use-cache#request-time-apis
- Passing the **Promise** from `cookies()` into a cached function makes the build hang. It times out after 50 seconds with "Filling a cache during prerender timed out". Await the store first and pass the plain value. Source: same page, under Troubleshooting.
- `'use cache: private'` may call `cookies()`, `headers()` and `searchParams`, but not `connection()`. Source: https://nextjs.org/docs/app/api-reference/directives/use-cache-private
- Inside `'use cache'`, `React.cache` runs in an **isolated scope**: values memoized outside the cached function are not visible inside it. Source: https://nextjs.org/docs/app/api-reference/directives/use-cache#reactcache-isolation
- Proxy does not apply directive transforms, so `'use cache'` does nothing in `proxy.ts`, and calling `cacheLife` or `cacheTag` there throws. Source: https://nextjs.org/docs/app/api-reference/directives/use-cache

### Cache keys

A key is built from the following. Source: https://nextjs.org/docs/app/api-reference/directives/use-cache#cache-keys

1. Build ID, or `deploymentId` if you set one. **A new deploy invalidates every entry**, including `remote` entries.
2. Function ID, which is a hash of the function's location and signature.
3. The serialized arguments or props.
4. An HMR hash, in development only.

Closed-over variables are captured automatically and become part of the key. When a function reads root params, only the params it actually reads enter the key.

### Serialization limits

Source: https://nextjs.org/docs/app/api-reference/directives/use-cache#serialization

- **Arguments** follow RSC rules: primitives, plain objects, arrays, Date, Map, Set, TypedArrays and ArrayBuffers. React elements and Server Actions are allowed only as pass-through values.
- **Return values** allow the same types plus JSX.
- **Not supported:** class instances, functions (except as pass-through), Symbols, WeakMap, WeakSet and `URL` instances.
- Children and slots passed through a cached component do not affect its cache entry (the docs call this "interleaving").

### Where the cached output lives

Source: https://nextjs.org/docs/app/api-reference/directives/use-cache#runtime-caching-considerations, and https://nextjs.org/docs/app/getting-started/caching#where-cached-content-is-stored

- **Prerendered output** (HTML plus the RSC payload) is stored on disk or on a CDN.
- **Runtime server cache** is in-memory per instance. On serverless "entries typically don't persist across requests". When self-hosting they persist, and `cacheMaxMemorySize` caps the size.
- **Browser:** the RSC payload stays fresh for the `stale` window. "The client router enforces a minimum 30-second stale time."
- Debug cache behavior with `NEXT_PRIVATE_DEBUG_CACHE=1`.

---

## 2. cacheLife, cacheTag, updateTag, revalidateTag, refresh and revalidatePath

### Built-in `cacheLife` profiles

Source: https://nextjs.org/docs/app/api-reference/functions/cacheLife

| Profile   | stale (client) | revalidate (server SWR) | expire  |
| --------- | -------------- | ----------------------- | ------- |
| `default` | 5 min          | 15 min                  | never   |
| `seconds` | 30 s           | 1 s                     | 1 min   |
| `minutes` | 5 min          | 1 min                   | 1 h     |
| `hours`   | 5 min          | 1 h                     | 1 day   |
| `days`    | 5 min          | 1 day                   | 1 week  |
| `weeks`   | 5 min          | 1 week                  | 30 days |
| `max`     | 5 min          | 30 days                 | 1 year  |

- Custom profiles go under `cacheLife: { name: { stale, revalidate, expire } }` in `next.config.ts`. You can also pass an inline object, such as `cacheLife({ stale: 60 })`. Omitted fields inherit from `default`. You may redefine the built-in names, but the docs advise documenting it if you do.
- `expire` must be greater than `revalidate`.
- **Prerender thresholds:**
  - `revalidate: 0` or `expire` under 5 min means the entry is excluded from prerenders and becomes a dynamic hole.
  - `stale` under 30 s also excludes it from prerenders.
  - `stale` from 30 s up to 5 min means it is included in prerenders but **excluded from the App Shell**.
  - Of the presets, only `seconds` falls under one of these thresholds.
- **Nesting:** an outer cache with an explicit `cacheLife` keeps that lifetime. An outer cache without one gets shortened by any shorter inner cache. Nesting a short-lived cache inside a `'use cache'` that has no explicit `cacheLife` **fails the build**. The docs recommend calling `cacheLife` explicitly in every scope.
- `cacheLife` may be called conditionally, for example `'minutes'` when an item is missing and `'days'` otherwise. Only one call should run per invocation.

### `cacheTag`

Source: https://nextjs.org/docs/app/api-reference/functions/cacheTag

`cacheTag('a', 'b')` accepts up to 128 tags per call, each at most 256 characters. Tags are case-sensitive and idempotent. You can derive a tag from fetched data, for example `cacheTag('bookings', data.id)`. The `'use cache: private'` docs example also calls `cacheTag`.

### Invalidation APIs

| API                           | Callable from                                      | Semantics                                                                                                                                                                                         | Client cache effect                                                                                                                                                                                                            |
| ----------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `updateTag(tag)`              | **Server Actions only** (throws in Route Handlers) | Expires the entry immediately. The next read **waits for fresh data** (read-your-own-writes)                                                                                                      | Re-renders the current route inside the action response, and clears **all** prefetched routes and the back/forward cache. Pages preserved by Activity keep their React state                                                   |
| `revalidateTag(tag, profile)` | Server Functions and Route Handlers                | Marks the entry stale. `'max'` (recommended) gives stale-while-revalidate. `{ expire: 0 }` makes the next read blocking. **The single-argument form is deprecated** and behaves like `{expire:0}` | From a Server Action with `expire: 0`, same as `updateTag`. With `'max'`, the client cache is untouched. From a Route Handler, the server data is invalidated but "without immediately refreshing an open page's client cache" |
| `refresh()`                   | **Server Actions only**                            | Re-runs **uncached** dynamic work for the current route and does not touch the server cache                                                                                                       | Clears the back/forward cache and keeps other prefetched routes                                                                                                                                                                |
| `revalidatePath(path, type?)` | Server Functions and Route Handlers                | Invalidates a page or layout path. `revalidatePath('/', 'layout')` purges the Client Cache and all cached data                                                                                    | From a Server Action it updates the UI immediately. It "currently ... causes all previously visited pages to refresh" (the docs call this temporary)                                                                           |
| `router.refresh()`            | Client                                             | Refetches the current route and clears the Client Cache for that route only. It does not invalidate the server cache                                                                              | —                                                                                                                                                                                                                              |

Sources:

- https://nextjs.org/docs/app/api-reference/functions/updateTag
- https://nextjs.org/docs/app/api-reference/functions/revalidateTag
- https://nextjs.org/docs/app/api-reference/functions/refresh
- https://nextjs.org/docs/app/api-reference/functions/revalidatePath
- https://nextjs.org/docs/app/api-reference/functions/use-router
- https://nextjs.org/blog/next-16#improved-caching-apis

---

## 3. Partial Prerendering, the static shell, and Suspense

Source: https://nextjs.org/docs/app/getting-started/caching

- At build time each route renders as follows:
  - Static, synchronous and `'use cache'` output goes into the **static shell**.
  - Uncached I/O and runtime APIs (`cookies`, `headers`, `searchParams`, non-prerendered `params`) must sit **inside `<Suspense>`**. Their fallback ships in the shell and the content streams in at request time.
- **Do you have to wrap them in Suspense?** Effectively yes. Without a boundary, the dev overlay raises a "blocking-route" insight with three fixes: Stream (Suspense), Cache (`'use cache'`), or Block (`export const instant = false`). "This validation keeps every route producing a static shell." Reading `cookies()` "doesn't opt-in the whole route into dynamic rendering, the way the previous rendering model did."
- `Math.random()`, `Date.now()` and `crypto.randomUUID()` must be cached, or deferred with `await connection()` inside Suspense.
- `loading.tsx` still wraps `page` in Suspense. However, "a layout that accesses uncached or runtime data ... does not fall back to a same route segment `loading.js`. Instead, it blocks navigation", and Cache Components reports this as an error. Push cookie reads in layouts down into their own `<Suspense>`. Source: https://nextjs.org/docs/app/getting-started/fetching-data#with-loadingjs
- To maximize the shell, **await as deep in the tree as possible**. For example, pass the `params` promise down rather than awaiting it in a layout. Source: https://nextjs.org/docs/app/getting-started/caching#maximizing-the-static-shell
- **Client navigations re-render only below the shared layout.** A Suspense boundary in the root layout does not cover a navigation between sibling routes. Dev validation simulates both page loads and client navigations. Source: https://nextjs.org/docs/app/guides/instant-navigation
- Bots and crawlers detected by user agent skip the shell and are rendered fully. Data sources used at build time must also be reachable at request time. Source: https://nextjs.org/docs/app/getting-started/caching#bots-and-crawlers
- With Cache Components, `GET` Route Handlers follow the same prerendering model as pages. Source: https://nextjs.org/docs/app/getting-started/caching#enabling-cache-components

---

## 4. Prefetching and navigation in 16.x

### 16.0 router rewrite

Source: https://nextjs.org/blog/next-16#enhanced-routing-and-navigation

- **Layout deduplication**: a shared layout is downloaded once, not once per link.
- **Incremental prefetching**: the router fetches only the parts it doesn't already have. It cancels a prefetch when a link leaves the viewport, prioritizes hover and re-entry, and re-prefetches after invalidation.
- You may see more requests, but they are smaller.

### 16.3 Partial Prefetching and Instant Navigations

Sources:

- https://nextjs.org/blog/next-16-3-instant-navigations
- https://nextjs.org/docs/app/api-reference/config/next-config-js/partialPrefetching
- https://nextjs.org/docs/app/guides/optimizing-prefetching

Behavior of `<Link>` with `partialPrefetching: true`:

- The default (`"auto"` or `null`) prefetches **one reusable App Shell per route**, not one per link. The shell is cached on the client and shared by every link to that route.
- "Routes that read `cookies()` or `headers()` produce an App Shell that includes session data. The framework auto-detects this and caches the shell per session on the client."
- `prefetch={true}` turns on a **per-link prefetch**. That prefetch also resolves `params` and `searchParams`, plus the `'use cache'` or `'use cache: private'` content behind them. It costs **one server invocation per visible link**. The docs suggest prefetching on hover for large grids.
- `prefetch={false}` disables prefetching for the link.
- Prefetching is **production only**.

Source: https://nextjs.org/docs/app/api-reference/components/link#prefetch

Without `partialPrefetching`, the defaults are: for static routes, a full prefetch; for dynamic routes, a partial prefetch down to the nearest `loading.js`.

`router.prefetch(href, { onInvalidate })` takes an `onInvalidate` option (added in 15.4). Source: https://nextjs.org/docs/app/api-reference/functions/use-router

### New APIs relevant to "no lag"

| API                                                                 | Status / version                                       | Purpose                                                                                                                                                                                                                                                                                                                                                   |
| ------------------------------------------------------------------- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `export const instant = true \| false \| {level}`                   | Stabilized in **16.3.0** (replaces `unstable_instant`) | Per-segment validation that navigations are instant. `false` means Block. Source: https://nextjs.org/docs/app/api-reference/file-conventions/route-segment-config/instant                                                                                                                                                                                 |
| `experimental.instantInsights.validationLevel`                      | **Experimental**                                       | Values are `'warning'` (the default: validates all pages in dev) and `'manual-warning'`                                                                                                                                                                                                                                                                   |
| `navigation()` from `next/cache`                                    | Introduced **16.4.0** (replaces `unstable_navigation`) | Defers the subtree until a real navigation, keeping it out of the App Shell and per-link prefetch. Content below can still be `'use cache'`. Not allowed inside a cached scope. Source: https://nextjs.org/docs/app/api-reference/functions/navigation                                                                                                    |
| `prefetch()` from `next/cache`                                      | **16.4**                                               | Keeps content out of the App Shell but allows it in a per-link prefetch. Source: https://nextjs.org/docs/app/api-reference/functions/prefetch (seen via the guide and the 16.4 blog)                                                                                                                                                                      |
| `export const ensureStatic = 'shell' \| 'prefetch' \| 'navigation'` | **16.4**                                               | Fails the build if dynamic content enters that stage. Source: https://nextjs.org/blog/next-16-4                                                                                                                                                                                                                                                           |
| `@next/playwright` `instant()`                                      | 16.3                                                   | E2E assertion on what is visible before dynamic data arrives. Production builds need `experimental.exposeTestingApiInProductionBuild`                                                                                                                                                                                                                     |
| Navigation Inspector (DevTools)                                     | 16.3                                                   | Pauses each navigation at the shell so you can inspect it                                                                                                                                                                                                                                                                                                 |
| React `<Activity>` state preservation                               | On automatically with `cacheComponents`                | The previous route is hidden, not unmounted. State survives back and forward navigation, and effects are cleaned up while hidden. "A few recently visited routes" are kept. Reset state with `router.bfcacheId` as a key, or explicitly. Source: https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents#navigation-with-activity |
| `<Link transitionTypes>`                                            | 16.2.0                                                 | For View Transitions, which are stable in React 19.3                                                                                                                                                                                                                                                                                                      |

---

## 5. Proxy (formerly middleware)

Source: https://nextjs.org/docs/app/api-reference/file-conventions/proxy

- In **16.0.0** "Middleware is deprecated and renamed to Proxy." Rename the file to `proxy.ts` and export `proxy` (or a default export). The codemod is `npx @next/codemod@canary middleware-to-proxy .`
- **Runtime:** "Proxy defaults to using the Node.js runtime. The `runtime` config option is not available in Proxy files. Setting the `runtime` config option in Proxy will throw an error." The 16.0 blog says `middleware.ts` "is still available for Edge runtime use cases, but it is deprecated." Source: https://nextjs.org/blog/next-16
- Server Actions are POSTs to the page route, so a matcher that excludes a path also skips its actions. "Always verify authentication and authorization inside each Server Function rather than relying on Proxy alone."
- RSC headers (`rsc`, `next-router-prefetch`, and so on) are stripped from `request.headers` in Proxy.

---

## 6. React `cache()` vs `'use cache'`

|                      | `React.cache(fn)`                                                                                                                                                                     | `'use cache'`                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Scope                | **One server request**: "React will invalidate the cache for all memoized functions for each server request"                                                                          | Across requests and users, for the `cacheLife` window, plus the client router cache |
| Use for              | Deduplicating `getCurrentUser()` / `getSession()` / an authenticated API call made by several components in one render. Use it for non-`fetch` I/O; `fetch` is memoized automatically | Data that is safe to share and has a known lifetime                                 |
| Can read cookies     | Yes                                                                                                                                                                                   | No (pass values as arguments)                                                       |
| Inside `'use cache'` | Isolated: the outer memo is not visible                                                                                                                                               | —                                                                                   |
| Argument identity    | Primitives, or the same object reference                                                                                                                                              | Serialized arguments                                                                |

Sources:

- https://react.dev/reference/react/cache
- https://nextjs.org/docs/app/getting-started/fetching-data#reusing-data-with-reactcache
- https://nextjs.org/docs/app/guides/data-security#data-access-layer

For deduplicating within one request, the docs also say: "If the function reads request APIs such as `cookies()` or `headers()`, use `'use cache: private'`". In production that gives request-level reuse without storing anything on the server. Source: https://nextjs.org/docs/app/getting-started/fetching-data#preloading-data

---

## 7. Security: per-user data and the server cache

- `'use cache'` and `'use cache: remote'` are **"Shared across all users"**. The only isolation is the cache key. If a cached function fetches per-user data and the user identity is **not** an argument or a captured variable, one user's balances get served to another user. That is the core risk. The cookie restriction exists partly to stop this, but it does not stop you calling an API with a token or ID held in a module-level variable or shared store. Source: https://nextjs.org/docs/app/api-reference/directives/use-cache-remote#how-use-cache-remote-differs-from-use-cache-and-use-cache-private
- Pattern A in the docs: "extract and pass". Read `cookies()` outside the cached function and pass the value in. Example: `CachedContent({ sessionId })`, which "becomes part of the cache key". The 16.4 blog uses `Projects({ userId })` with `'use cache'`. The docs label this the "preferred pattern". Sources: https://nextjs.org/docs/app/getting-started/caching#passing-runtime-values-to-cached-functions and https://nextjs.org/blog/next-16-4
- Pattern B in the docs: `'use cache: private'`. Use it "when it is tied to one [session]" or when you have compliance needs. It is never stored in a server cache across production requests, and lives only in the browser's memory (it is not persisted across reloads). Source: https://nextjs.org/docs/app/guides/optimizing-prefetching#use-cache-private
- The remote-cache guidance says: "for most user data, you likely want to fetch directly from the source" and "For user-specific data, use `'use cache: private'` instead of `'use cache: remote'`." Source: https://nextjs.org/docs/app/api-reference/directives/use-cache-remote
- **Our inference, not an explicit doc claim:** our BFF must send the JWT upstream. Pattern A would therefore need the **token** (or a user ID plus a token fetched inside, which is impossible without `cookies()`) as a cache argument. That would:
  1. put a bearer secret into a server-side cache key held in memory or a remote store,
  2. produce a new entry each time the token rotates, and
  3. keep serving data after logout or revocation until expiry, because the cached function never re-checks authorization.

  For fintech data this is the wrong trade. Use uncached streaming, or `'use cache: private'`.

- Other data-security guidance from the docs:
  - Use a `server-only` Data Access Layer that re-checks auth and returns minimal DTOs.
  - Re-verify auth and ownership **inside every Server Action** (to prevent IDOR).
  - Don't return raw records from actions.
  - Taint APIs are available under `experimental.taint`.

  Source: https://nextjs.org/docs/app/guides/data-security

- **Our inference:** the App Shell is cached per session on the client, and `<Activity>` keeps recent pages hidden in the DOM. On logout, call a Server Action that clears the cookie and calls `revalidatePath('/', 'layout')`, which purges the Client Cache. Then do a hard navigation (`window.location.assign('/login')`) so no hidden pages or client cache survive. This is not stated as a logout recipe in the docs.

---

## 8. Other 16.x defaults

Source for most items: https://nextjs.org/blog/next-16

- **Turbopack** is stable and the default bundler for both `next dev` and `next build` (opt out with `--webpack`). Since 16.4 it adds a shared runtime chunk, shorter CSS class names, export mangling and a smaller disk cache. Source: https://nextjs.org/blog/next-16-4
- **React Compiler:**
  - The `reactCompiler: true` option is **stable** (promoted to top level in 16.0.0) but **not enabled by default**.
  - It requires `babel-plugin-react-compiler`.
  - It supports `compilationMode: 'annotation'` together with `'use memo'`.
  - A Rust implementation is **experimental**: `experimental.turbopackRustReactCompiler` (16.3, improved in 16.4).

  Sources: https://nextjs.org/docs/app/api-reference/config/next-config-js/reactCompiler and https://nextjs.org/blog/next-16-4

- **`next lint` was removed in 16.0.** `next build` no longer runs lint. Use ESLint (flat config is now the default for `@next/eslint-plugin-next`) or Biome directly. Codemod: `npx @next/codemod@canary next-lint-to-eslint-cli .`
- **Typed routes:** `typedRoutes: true` is a top-level config option that types `Link` `href` and `router.push`, `replace` and `prefetch`. `PageProps`, `LayoutProps` and `RouteContext` are global helpers generated by `next dev`, `next build` and `next typegen`. Source: https://nextjs.org/docs/app/api-reference/config/typescript. _I could not confirm the exact version where `typedRoutes` left `experimental`; the docs page's version table doesn't list it._
- **Other 16.0 breaking changes:**
  - Node 20.9+ and TypeScript 5.1+ are the minimums.
  - Synchronous `params`, `searchParams`, `cookies()`, `headers()` and `draftMode()` were removed; all of them must be awaited.
  - Parallel routes require `default.js`.
  - AMP and `serverRuntimeConfig`/`publicRuntimeConfig` were removed.
  - `next/image` defaults changed (`minimumCacheTTL` is now 4 h and `qualities` is `[75]`).
  - `next dev` and `next build` use separate output directories.
- **Agent tooling in 16.4:** `next upgrade --agent`, `experimental.agentUpgrade`, and `experimental.agentFeedback` (opt-in for existing apps). These are optional.

---

## 9. TanStack Query v5 under `cacheComponents`

Source: https://nextjs.org/docs/app/guides/client-side-data-fetching/tanstack-query (updated 2026-10-15)

- **Provider:** create a new `QueryClient` per server render and reuse a singleton in the browser (the `typeof window === 'undefined'` check).
- **Server prefetch:**
  - Call `void queryClient.prefetchQuery(...)` without awaiting it, below a Suspense boundary.
  - Pass `<HydrationBoundary state={dehydrate(qc, { shouldDehydrateQuery: q => defaultShouldDehydrateQuery(q) || q.state.status === 'pending' })}>`.
  - Streaming pending queries needs TanStack Query **≥ 5.40.0**.
  - Override `queryFn` on the server, because relative `/api/...` URLs only resolve in the browser.
- **Caveat 1, current time:** "With Cache Components, `dehydrate()` reads the current time (`Date.now()`) while prerendering and causes a current-time prerender error." The docs supply a hand-built "prerenderable hydration state" helper that caches the timestamp with the same tags as the data. This only matters when the hydrated data is in the static shell. Inside a request-time Suspense boundary that reads cookies, plain `dehydrate()` is fine.
  - _Inference:_ the docs present the helper for cached data, and say a Suspense boundary lets Next.js defer the work. They do not explicitly state that `dehydrate()` is safe inside a request-time Suspense boundary.
- **Caveat 2, Client Components prerender too:** "TanStack Query can read the current time while creating active query state". Keep initial-render queries behind Suspense.
- **Mutations:**
  - Keep one shared contract holding `{ key, tag }`.
  - On the client, use `useMutation` with optimistic `onMutate` and rollback in `onError`.
  - In the Server Action, call `updateTag(tag)`.
  - The `staleTime` of TanStack Query does not need to match `cacheLife`.

  Source: https://nextjs.org/docs/app/guides/client-side-data-fetching#coordinate-mutations

- From TanStack's own docs: "treat Server Components as a place to prefetch data, nothing more". Don't render the same data from both a Server Component and a query, or they drift out of sync. TanStack's Advanced SSR page **does not mention Cache Components or `'use cache'`** (verified). Source: https://tanstack.com/query/latest/docs/framework/react/guides/advanced-ssr
- _Inference:_ `<Activity>` keeps hidden routes mounted, so their `useQuery` observers stay alive. Their effects, including window-focus refetch listeners, are cleaned up while hidden. Expect fewer refetch-on-mount events when returning via back or forward navigation. I found no doc stating TanStack-specific Activity caveats beyond the general "Preserving UI state" guide.

---

## 10. Recommendation for PaySplit

### Config

```ts
// next.config.ts
const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  typedRoutes: true,
  cacheLife: {
    // reference data: refreshed daily in the background; tags handle admin edits
    reference: { stale: 60 * 60, revalidate: 60 * 60 * 24, expire: 60 * 60 * 24 * 7 },
  },
};
```

Do **not** set `runtime` anywhere: Cache Components requires Node. Proxy is Node by default.

### Data classification

| Data                                                                                           | Directive                                                                                                             | cacheLife                                                                                                                                                                              | Tags                                                               | Notes                                                                                                                                                                                                                                                                                       |
| ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Banks list, categories, supported countries, accent colours (public, identical for every user) | `'use cache'` on DAL functions (`getBanks()`, `getCategories()`, `getCountries()`, `getAccentColours()`)              | `'max'` or the custom `'reference'` profile (stale ≥ 5 min so it stays in the App Shell)                                                                                               | `ref:banks`, `ref:categories`, `ref:countries`, `ref:accents`      | Fetch with **no user token**. If an endpoint requires auth, use a service credential from env inside the DAL, never the user's JWT. If accent colours are a static JSON file, import them at module scope (no cache needed). Data must be reachable at build time, and at runtime for bots. |
| Current user / session (decode JWT from the httpOnly cookie, `/me`)                            | `React.cache(getSession)` for per-request dedupe, **or** `'use cache: private'` with `cacheLife({ stale: Infinity })` | —                                                                                                                                                                                      | —                                                                  | Read cookies here and call `getSession()` from each DAL function. **Never pass the raw JWT into a `'use cache'` function.**                                                                                                                                                                 |
| Balances, transactions, split rules (per-user financial data)                                  | **Default: uncached, streamed inside `<Suspense>`**, fetched via the DAL with `cookies()` → Bearer header             | —                                                                                                                                                                                      | —                                                                  | Fresh on every request, never in a server cache. Session-specific uncached data stops at the Suspense fallback, so a default `<Link>` shows that fallback first. Design good skeletons.                                                                                                     |
| Same, if instant navigation is needed in the demo                                              | `'use cache: private'` (reads the cookie inside, so nothing is stored server-side)                                    | `cacheLife({ stale: 30 })` to join per-link prefetches. **Do not** use stale ≥ 300 for balances unless 5-minute client staleness is acceptable (that is what puts it in the App Shell) | `user:{id}:balances`, `user:{id}:transactions`, `user:{id}:splits` | Invalidate with `updateTag` after every mutation; this clears all prefetched routes client-side. Wrap in `<Suspense>`.                                                                                                                                                                      |
| Transaction search / filters (`searchParams`)                                                  | Uncached in Suspense, or `'use cache: private'` + `<Link prefetch>` for a few high-value links only                   | —                                                                                                                                                                                      | —                                                                  | Per-link prefetch costs a server call per visible link. Prefer hover-triggered prefetch.                                                                                                                                                                                                    |

**Not recommended:** `'use cache'` or `'use cache: remote'` with `userId` or the token as an argument for financial data. That keeps per-user financial records in a shared server cache, keys them by a secret, and skips re-authorization. It also gains little on serverless, where in-memory entries rarely survive.

### Mutations

- Use **Server Actions** for UI-driven writes: create a split, edit a rule, settle up. Each action should:
  1. Re-authenticate by reading and verifying the JWT from the cookie.
  2. Authorize the resource to prevent IDOR.
  3. Call the external API.
  4. Call `updateTag(...)` for the affected tags, giving read-your-own-writes. Use `refresh()` if the page only shows uncached data.
  5. Return a minimal DTO.

  Sources: https://nextjs.org/docs/app/api-reference/functions/updateTag and https://nextjs.org/docs/app/guides/data-security

- Use **Route Handlers** (`app/api/.../route.ts`) only where something outside the UI calls us, such as webhooks from the banking API or the TanStack client `queryFn`. A Route Handler cannot call `updateTag`. Use `revalidateTag(tag, { expire: 0 })` for "must be gone now", or `revalidateTag(tag, 'max')` for reference data. This does not refresh an open page's client cache.
- If we use TanStack Query, mirror the tag in a shared `{ key, tag }` contract. Do the optimistic update via `setQueryData` and also call `updateTag` server-side.
- **Logout:** a Server Action deletes the cookie, calls `revalidatePath('/', 'layout')`, and the client then does a hard navigation to `/login`. This is our inference; see section 7.

### Instant navigation checklist

1. **Layouts stay static.** The authenticated `(app)/layout.tsx` must not `await cookies()` at top level. Put the user avatar or name in its own `<Suspense>` child. The nav, links and reference data (`'use cache'`) form the static shell.
2. **Push awaits down.** Each page renders static chrome (headings, tabs, filters bar) plus `<Suspense fallback={<Skeleton/>}>` around each data widget: balances card, transactions list, splits. Pass `params`/`searchParams` promises down instead of awaiting them at the top.
3. **`loading.tsx`** per route segment gives a skeleton for the page. It does not help if a layout blocks, which is why step 1 matters.
4. **Prefetching:**
   - The default `<Link>` already prefetches each route's App Shell once and reuses it.
   - Use `<Link prefetch>` only on a few high-intent links, such as the selected group, and only if their data uses `'use cache: private'`.
   - Use `navigation()` to keep heavy per-user content, such as full transaction history, out of per-link prefetches.
5. **Auth gate in `proxy.ts`** (Node runtime) only for the redirect: is a session cookie present? Real verification happens in the DAL and in every Server Action. Exclude `_next/static`, `_next/image` and assets in the matcher.
6. **Validate:**
   - Keep the default `instantInsights` (dev warnings).
   - Fix every "blocking-route" insight by choosing Stream, Cache or Block.
   - Inspect with the Navigation Inspector.
   - Optionally add `@next/playwright` `instant()` tests for dashboard → group → transaction.
   - Remember prefetching only runs in production (`next build && next start`).
7. **Activity:** forms such as "new split" will keep their state when the user navigates back. Reset them on submit, or key them with `router.bfcacheId`. Source: https://nextjs.org/docs/app/guides/preserving-ui-state (linked, not read in full)

---

## Could not verify or flagged

- **The exact stability label for `'use cache: private'` and `'use cache: remote'`.** Their version tables say "enabled with the Cache Components feature" (16.0.0) without the word "stabilized", which the `'use cache'` table does use. No experimental flag is required beyond `cacheComponents`.
- **`typedRoutes` stabilization version.** The docs show it as a top-level option but don't give the version.
- **The `prefetch()` API reference page** was not fetched directly. Its behavior comes from the optimizing-prefetching guide and the 16.4 blog.
- **Whether `React.cache` is isolated inside `'use cache: private'`.** It is documented only for `'use cache'`.
- **Logout and client-cache hygiene, and TanStack-plus-Activity behavior.** These are our inferences, not documented recipes.
- **The "Preserving UI state" guide** was not read in full.
- **Upcoming change:** the blog index lists an upcoming December 15, 2026 security release. Plan to bump `next` to the patched version after it ships. Source: https://nextjs.org/blog
