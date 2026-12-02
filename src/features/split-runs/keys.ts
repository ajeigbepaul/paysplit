import type { SplitRunsQuery } from "./schemas";

/** Query keys and cache tags for split runs (ADR-0005). */
export const splitRunKeys = {
  all: ["split-runs"] as const,
  lists: () => [...splitRunKeys.all, "list"] as const,
  list: (query: SplitRunsQuery) => [...splitRunKeys.lists(), query] as const,
  detail: (id: string) => [...splitRunKeys.all, "detail", id] as const,
};

export const splitRunTags = {
  all: (userId: string) => `user:${userId}:split-runs`,
  detail: (userId: string, id: string) => `user:${userId}:split-run:${id}`,
};
