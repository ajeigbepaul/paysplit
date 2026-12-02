# ADR-0011: Hosting on Vercel; environments and secrets

- **Status:** Accepted
- **Date:** 2026-12-02
- **Related:** ADR-0002, ADR-0003

## Context

The brief requires a live URL on a free host, pointed at the provided API, with no secrets exposed.

## Decision

- **Vercel Hobby (free).** Production deploys from `main`, and every PR gets a preview URL.
  - Region `fra1`, close to the API's `europe-west1`.
  - Node 24 LTS.
- **Environment variables (server-only, validated with Zod in `lib/env.ts`):**

  | Variable                 | Purpose                                                                                         |
  | ------------------------ | ----------------------------------------------------------------------------------------------- |
  | `PAYSPLIT_API_BASE_URL`  | Upstream base URL                                                                               |
  | `SESSION_COOKIE_NAME`    | Default `ps_session`                                                                            |
  | `ENABLE_SIMULATE_CREDIT` | `true` on preview/demo only. Shows the "Simulate salary" dev control, which the API also gates. |
  - No `NEXT_PUBLIC_*` variable contains anything sensitive. `.env.example` is committed and `.env*` is gitignored.

- **Security headers** in `next.config`:
  - CSP with per-request nonces (Cache Components compatible): `default-src 'self'`; `img-src` self, `data:`, `blob:` and the API host; `connect-src 'self'`.
  - `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`.
  - `Permissions-Policy: camera=(self), microphone=(), geolocation=()`.
- **Observability:** Vercel Analytics and Speed Insights (free) for Web Vitals. Optionally the Sentry free tier for errors if time allows (Scope §6 mentions it).

## Alternatives considered

| Option                | Why not chosen                                                                                               |
| --------------------- | ------------------------------------------------------------------------------------------------------------ |
| Netlify               | Good, but Next 16 features (partial prefetching, Cache Components) arrive first and most reliably on Vercel. |
| Cloudflare (OpenNext) | Extra adapter layer, plus edge-runtime caveats with Node-only Cache Components.                              |
| Render / Railway      | Usable, but cold starts on free tiers hurt the "no lag" goal.                                                |
