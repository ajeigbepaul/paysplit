import type { NextConfig } from "next";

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
  poweredByHeader: false,
  experimental: {
    // Lets lib/session.ts taint the API token so it can never reach a Client Component
    // (defence in depth; ADR-0003). Note: this also switches the app directory to React's
    // experimental channel.
    taint: true,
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
