/**
 * Security headers for every response (ADR-0011, amended 2026-12-03).
 *
 * The CSP is a fixed policy, not a per-request nonce: in Next.js 16 a nonce needs every
 * page rendered on demand and can't be combined with the prerendered shells that make
 * navigation instant (ADR-0005). So scripts allow `'unsafe-inline'` (Next's own inline
 * bootstrap) and everything else is locked to our origin. The defence against injected
 * markup is React's escaping, no `dangerouslySetInnerHTML`, and the httpOnly session.
 *
 * Kept free of Next imports so `next.config.ts` and unit tests can both load it.
 */

/** Hosts the browser may load images from besides our own origin. */
export const IMAGE_HOSTS = [
  // Profile photos (`profileImageUrl`, API-FINDINGS A27).
  "https://storage.googleapis.com",
] as const;

export function contentSecurityPolicy({ dev }: { dev: boolean }): string {
  const directives: [string, string[]][] = [
    ["default-src", ["'self'"]],
    // Dev needs eval for React's error overlay and stack reconstruction.
    ["script-src", ["'self'", "'unsafe-inline'", ...(dev ? ["'unsafe-eval'"] : [])]],
    // Tailwind and component `style={{…}}` attributes.
    ["style-src", ["'self'", "'unsafe-inline'"]],
    // `blob:` for the KYC selfie preview and receipt/CSV downloads; `data:` for inline SVG.
    ["img-src", ["'self'", "blob:", "data:", ...IMAGE_HOSTS]],
    // next/font self-hosts every family, Switzer included.
    ["font-src", ["'self'", "data:"]],
    // The browser only talks to our own server (/api/bff, Server Actions). Dev adds HMR.
    ["connect-src", ["'self'", ...(dev ? ["ws:", "wss:"] : [])]],
    // The liveness camera stream and any blob previews.
    ["media-src", ["'self'", "blob:"]],
    ["worker-src", ["'self'", "blob:"]],
    ["object-src", ["'none'"]],
    ["frame-src", ["'none'"]],
    ["base-uri", ["'self'"]],
    ["form-action", ["'self'"]],
    // Nobody may frame PaySplit (clickjacking).
    ["frame-ancestors", ["'none'"]],
  ];
  // No `upgrade-insecure-requests`: every URL is relative and HSTS already forces HTTPS,
  // while the upgrade breaks a production build served over http://localhost.
  return directives.map(([name, values]) => `${name} ${values.join(" ")}`).join("; ");
}

export type Header = { key: string; value: string };

export function securityHeaders({ dev }: { dev: boolean }): Header[] {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy({ dev }) },
    // HTTPS only for two years, subdomains included (ignored by browsers over http).
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
    // Older browsers that ignore `frame-ancestors`.
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    // Full URLs (with ?tx= ids) stay on our origin; other sites see only the origin.
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    // Only the camera is used (KYC liveness), and only by our own pages.
    {
      key: "Permissions-Policy",
      value:
        "camera=(self), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=(), browsing-topics=()",
    },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ];
}
