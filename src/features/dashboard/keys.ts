import type { CashFlowQuery } from "./schemas";

/** Query keys and cache tags for the dashboard (ADR-0005). */
export const dashboardKeys = {
  all: ["dashboard"] as const,
  summary: () => [...dashboardKeys.all, "summary"] as const,
  cashFlow: (query: CashFlowQuery) => [...dashboardKeys.all, "cash-flow", query] as const,
};

export const dashboardTags = {
  /** Also the private-cache tag for the summary (ADR-0005 §1). */
  summary: (userId: string) => `user:${userId}:dashboard`,
  cashFlow: (userId: string) => `user:${userId}:cash-flow`,
};
