import type { TransactionsQuery } from "./schemas";

/** Query keys and cache tags for transactions (ADR-0005). */
export const transactionKeys = {
  all: ["transactions"] as const,
  lists: () => [...transactionKeys.all, "list"] as const,
  list: (query: TransactionsQuery) => [...transactionKeys.lists(), query] as const,
  /** Dashboard "Recent Activity & Splits" (`limit=5`). */
  recent: () => [...transactionKeys.all, "recent"] as const,
  detail: (id: string) => [...transactionKeys.all, "detail", id] as const,
};

export const transactionTags = {
  all: (userId: string) => `user:${userId}:transactions`,
  detail: (userId: string, id: string) => `user:${userId}:transaction:${id}`,
};
