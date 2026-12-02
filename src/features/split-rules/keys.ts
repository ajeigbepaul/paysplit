import type { SplitRulesQuery } from "./schemas";

/** Query keys and cache tags for split rules (ADR-0005). */
export const splitRuleKeys = {
  all: ["split-rules"] as const,
  summary: () => [...splitRuleKeys.all, "summary"] as const,
  lists: () => [...splitRuleKeys.all, "list"] as const,
  list: (query: SplitRulesQuery) => [...splitRuleKeys.lists(), query] as const,
  detail: (id: string) => [...splitRuleKeys.all, "detail", id] as const,
};

export const splitRuleTags = {
  /** Also the private-cache tag for the rules summary (ADR-0005 §1). */
  all: (userId: string) => `user:${userId}:rules`,
  detail: (userId: string, id: string) => `user:${userId}:rule:${id}`,
};
