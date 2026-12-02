/**
 * Typed upstream paths (relative to `/api/v1`) and the BFF allowlist (ADR-0003 §5).
 * No server-only imports: the browser client builds `/api/bff/...` URLs from these.
 */

const seg = (value: string) => encodeURIComponent(value);

export const endpoints = {
  health: () => "/health",
  auth: {
    signup: () => "/auth/signup",
    verifyEmail: () => "/auth/email/verify",
    resendCode: () => "/auth/email/resend",
    setPassword: () => "/auth/password/set",
    login: () => "/auth/login",
    me: () => "/auth/me",
    logout: () => "/auth/logout",
    changePassword: () => "/auth/password/change",
    forgotPassword: () => "/auth/password/forgot",
    verifyResetCode: () => "/auth/password/verify-code",
    resetPassword: () => "/auth/password/reset",
  },
  kyc: {
    countries: () => "/kyc/countries",
    status: () => "/kyc/status",
    profile: () => "/kyc/profile",
    nigeria: () => "/kyc/identity/nigeria",
    international: () => "/kyc/identity/international",
    liveness: () => "/kyc/liveness",
  },
  salaryAccount: {
    get: () => "/salary-account",
    identity: () => "/salary-account/identity",
    simulateCredit: () => "/salary-account/simulate-credit",
  },
  notifications: {
    list: () => "/notifications",
    read: (id: string) => `/notifications/${seg(id)}/read`,
    readAll: () => "/notifications/read-all",
  },
  users: {
    profile: () => "/users/me/profile",
    me: () => "/users/me",
    notificationPreferences: () => "/users/me/notification-preferences",
    profileImage: () => "/users/me/profile-image",
  },
  setup: {
    income: () => "/setup/income",
    progress: () => "/setup/progress",
  },
  categories: {
    list: () => "/categories",
  },
  wallets: {
    list: () => "/wallets",
    accentColors: () => "/wallets/accent-colors",
    activity: () => "/wallets/activity",
    detail: (id: string) => `/wallets/${seg(id)}`,
    transactions: (id: string) => `/wallets/${seg(id)}/transactions`,
    move: (id: string) => `/wallets/${seg(id)}/move`,
  },
  banks: {
    list: () => "/banks",
  },
  beneficiaries: {
    list: () => "/beneficiaries",
    resolve: () => "/beneficiaries/resolve",
    detail: (id: string) => `/beneficiaries/${seg(id)}`,
    transactions: (id: string) => `/beneficiaries/${seg(id)}/transactions`,
  },
  splitRules: {
    list: () => "/split-rules",
    summary: () => "/split-rules/summary",
    detail: (id: string) => `/split-rules/${seg(id)}`,
  },
  splitRuns: {
    list: () => "/split-runs",
    detail: (id: string) => `/split-runs/${seg(id)}`,
  },
  transactions: {
    list: () => "/transactions",
    export: () => "/transactions/export",
    detail: (id: string) => `/transactions/${seg(id)}`,
  },
  dashboard: {
    summary: () => "/dashboard/summary",
    cashFlow: () => "/dashboard/cash-flow",
  },
} as const;

// ---------------------------------------------------------------------------
// BFF allowlist: customer GET endpoints only. Never /admin (A28), never mutations.
// ---------------------------------------------------------------------------

export type BffRoute = {
  /** Path segments; `:id` matches one opaque identifier. */
  pattern: readonly string[];
  /** Query parameters forwarded upstream; anything else is dropped. */
  query: readonly string[];
  /** Streams a file download instead of JSON. */
  download?: { filename: (now: Date) => string };
};

const PAGE = ["page", "limit"] as const;
const TX_FILTERS = ["type", "direction", "status", "search", "from", "to"] as const;

const route = (path: string, query: readonly string[] = [], extra: Partial<BffRoute> = {}) =>
  ({ pattern: path.split("/").filter(Boolean), query, ...extra }) satisfies BffRoute;

export const BFF_ALLOWLIST: readonly BffRoute[] = [
  route("auth/me"),
  route("kyc/countries"),
  route("kyc/status"),
  route("salary-account"),
  route("notifications", [...PAGE, "unreadOnly"]),
  route("users/me/profile"),
  route("users/me/notification-preferences"),
  route("setup/income"),
  route("setup/progress"),
  route("categories"),
  route("wallets"),
  route("wallets/accent-colors"),
  route("wallets/activity", [...PAGE, "direction", "search"]),
  route("wallets/:id"),
  route("wallets/:id/transactions", [...PAGE, "filter", "search"]),
  route("banks"),
  route("beneficiaries", [...PAGE, "status", "search"]),
  route("beneficiaries/:id"),
  route("beneficiaries/:id/transactions", [...PAGE, "search"]),
  route("split-rules/summary"),
  route("split-rules", [...PAGE, "status", "search"]),
  route("split-rules/:id"),
  route("split-runs", PAGE),
  route("split-runs/:id"),
  route("transactions", [...PAGE, ...TX_FILTERS]),
  route("transactions/export", TX_FILTERS, {
    download: {
      filename: (now) => `paysplit-statement-${now.toISOString().slice(0, 10)}.csv`,
    },
  }),
  route("transactions/:id"),
  route("dashboard/summary"),
  route("dashboard/cash-flow", ["from", "to"]),
];

/** Upstream IDs are UUIDs (`format: uuid`); nothing else can stand in for `:id`. */
const ID_SEGMENT = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LITERAL_SEGMENT = /^[a-z0-9-]+$/;

/**
 * Finds the allowlist entry for a path (segments as received by the catch-all route).
 * Literal segments win over `:id` (so `wallets/activity` is not read as a wallet id).
 */
export function matchBffRoute(segments: readonly string[]): BffRoute | null {
  if (segments.length === 0 || segments[0] === "admin") return null;
  if (!segments.every((s) => ID_SEGMENT.test(s) || LITERAL_SEGMENT.test(s))) return null;

  let best: { route: BffRoute; literals: number } | null = null;
  for (const candidate of BFF_ALLOWLIST) {
    if (candidate.pattern.length !== segments.length) continue;
    let literals = 0;
    const matches = candidate.pattern.every((part, i) => {
      const value = segments[i] as string;
      if (part === ":id") return ID_SEGMENT.test(value);
      if (part === value) {
        literals += 1;
        return true;
      }
      return false;
    });
    if (matches && (!best || literals > best.literals)) best = { route: candidate, literals };
  }
  return best?.route ?? null;
}

/** Keeps only the query parameters the route allows. */
export function filterQuery(route: BffRoute, search: URLSearchParams): URLSearchParams {
  const allowed = new Set(route.query);
  const result = new URLSearchParams();
  search.forEach((value, key) => {
    if (allowed.has(key)) result.append(key, value);
  });
  return result;
}

/** `/api/bff/wallets?page=2` for a path from {@link endpoints}. */
export function bffPath(path: string, query?: URLSearchParams | Record<string, unknown>): string {
  const params =
    query instanceof URLSearchParams
      ? query
      : new URLSearchParams(
          Object.entries(query ?? {}).flatMap(([key, value]) =>
            value === undefined || value === null || value === ""
              ? []
              : (Array.isArray(value) ? value : [value]).map((v) => [key, String(v)]),
          ),
        );
  const qs = params.toString();
  return `/api/bff${path}${qs ? `?${qs}` : ""}`;
}
