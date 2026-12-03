import type { NextConfig } from "next";

import { securityHeaders } from "./src/lib/security-headers";

/**
 * Next.js 16.4 configuration.
 * Rationale for each option: docs/adr/0002-framework-nextjs-16.md and 0005-data-fetching-and-caching.md
 */
const nextConfig: NextConfig = {
  // Cache Components: 'use cache' for shared reference data only; per-user data streams (ADR-0005).
  cacheComponents: true,
  // One reusable prefetch shell per route for instant navigations (ADR-0005 §4).
  partialPrefetching: true,
  // Typos in <Link href> fail the typecheck.
  typedRoutes: true,
  reactStrictMode: true,
  images: {
    // AVIF first (about half the size of WebP at the same quality), WebP as the fallback.
    formats: ["image/avif", "image/webp"],
    // Next 16 requires an allowlist. 85 is for the landing hero render; 75 is the default.
    qualities: [75, 85],
  },
  poweredByHeader: false,
  // CSP and hardening headers on every route (ADR-0011; src/lib/security-headers.ts).
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders({ dev: process.env.NODE_ENV === "development" }),
      },
    ];
  },
  experimental: {
    serverActions: {
      // KYC documents and selfie are ≤2 MB each; avatars are compressed to ≤4 MB (API-FINDINGS A9, A27).
      bodySizeLimit: "4mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
