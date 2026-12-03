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
  - **Amended 2026-12-03:** a **fixed CSP, not per-request nonces.** In Next.js 16 a nonce needs every page rendered on demand and is incompatible with the prerendered shells behind instant navigation (ADR-0005), so the owner chose the fixed policy. `script-src 'self' 'unsafe-inline'` (plus `'unsafe-eval'` in dev only); `style-src 'self' 'unsafe-inline'`; `img-src` self, `blob:`, `data:` and `https://storage.googleapis.com` (profile photos); `font-src 'self' data:`; `connect-src 'self'` (plus HMR sockets in dev); `media-src`/`worker-src` self and `blob:`; `object-src`, `frame-src` and `frame-ancestors 'none'`; `base-uri` and `form-action 'self'`. No `upgrade-insecure-requests`: URLs are relative, HSTS forces HTTPS, and the upgrade broke a production build served over http://localhost. The defence against injected markup is React's escaping, no `dangerouslySetInnerHTML`, and the httpOnly session. Source: `src/lib/security-headers.ts` (unit-tested).
  - `Strict-Transport-Security` (2 years, subdomains, preload), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Cross-Origin-Opener-Policy: same-origin`.
  - `Permissions-Policy: camera=(self)` for the KYC liveness check; microphone, geolocation, payment, USB and ad topics off.
- **Observability:** Vercel Analytics and Speed Insights (free) for Web Vitals. Optionally the Sentry free tier for errors if time allows (Scope §6 mentions it).

## Alternatives considered

| Option                | Why not chosen                                                                                               |
| --------------------- | ------------------------------------------------------------------------------------------------------------ |
| Netlify               | Good, but Next 16 features (partial prefetching, Cache Components) arrive first and most reliably on Vercel. |
| Cloudflare (OpenNext) | Extra adapter layer, plus edge-runtime caveats with Node-only Cache Components.                              |
| Render / Railway      | Usable, but cold starts on free tiers hurt the "no lag" goal.                                                |
