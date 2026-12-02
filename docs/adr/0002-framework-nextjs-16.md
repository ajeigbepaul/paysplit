# ADR-0002: Next.js 16.4 (App Router) with React 19 and TypeScript strict

- **Status:** Accepted
- **Date:** 2026-12-02
- **Related:** ADR-0003 (BFF), ADR-0005 (data and caching), [research/nextjs-16-caching.md](../research/nextjs-16-caching.md)

## Context

- The brief lets us choose the stack. The user wants a **server-side** approach because this is a payments product, plus fast rendering and preloading.
- We need: server-held sessions (ADR-0003), streaming, server rendering of authenticated pages, route guards, and a free host.
- Versions checked on npm (2026-12-02):

| Package                 | Version                                                                     |
| ----------------------- | --------------------------------------------------------------------------- |
| `next`                  | **16.4.6** (latest stable; 16.5 is in RC; 15.x is only on the backport tag) |
| `react` / `react-dom`   | **19.3.1**                                                                  |
| `@tanstack/react-query` | 5.108.4                                                                     |
| `tailwindcss`           | 4.3.5                                                                       |
| `zod`                   | 4.6.7                                                                       |
| `react-hook-form`       | 7.92.0                                                                      |

## Decision

Use **Next.js 16.4.x** with the App Router, **React 19.3** and **TypeScript strict** (`noUncheckedIndexedAccess` on). Node 20.9+ (we pin 24 LTS in `.nvmrc` and in Vercel). Package manager: npm.

Next 16 specifics we adopt:

- **Cache Components on** (`cacheComponents: true`, `partialPrefetching: true`). This is the model Next recommends since 16.4 and the default for new apps. Details in ADR-0005.
- **`proxy.ts`** (formerly `middleware.ts`, renamed in Next 16) is used only for cheap cookie-presence redirects. Real authorization happens in the data layer and Server Actions.
- **Turbopack** (the default bundler) for dev and build.
- **`next lint` was removed in 16**, so we run ESLint 9 flat config directly (`eslint-config-next`, `jsx-a11y`).
- **`typedRoutes: true`** so `<Link href>` typos fail the typecheck.
- **React Compiler is deliberately off** for now. It's stable but optional, and it adds a Babel step and a debugging surface we don't need in a 2-day timebox. We can revisit after Phase 10.
- `params`, `searchParams`, `cookies()` and `headers()` are async and always awaited.
- **Security release:** Next.js has announced a security release for **2026-12-15**. We will bump the patch version when it lands, even though that is after the deadline. This is noted in the README.

## Consequences

- **Positive:** server-first rendering with streaming, partial prerendering and partial prefetching, which gives instant navigations. Server Actions give same-origin, CSRF-protected mutations. Vercel deploys it with no configuration.
- **Negative:** Cache Components is a newer mental model; ADR-0005 spells out the rules to avoid misuse. Prefetching only runs in production builds, so we test performance on `next build && next start`.

## Alternatives considered

| Option                                | Why not chosen                                                                                                         |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Next.js 15.5                          | Superseded. It has no Cache Components defaults, no partial prefetching, and no `proxy.ts`.                            |
| Vite + React SPA (+ React Router 7)   | Client-only. The token would live in the browser, there's no streaming SSR, and we'd need a separate BFF.              |
| Remix / React Router 7 framework mode | Viable SSR, but less mature caching and prefetch primitives than Next 16, and Next is the brief's most expected stack. |
| TanStack Start                        | Promising but younger, with a smaller ecosystem and riskier under a 2-day timebox.                                     |
