import type { WalletActivityQuery, WalletTransactionsQuery } from "./schemas";

/** Query keys and cache tags for wallets (ADR-0005). */
export const walletKeys = {
  all: ["wallets"] as const,
  list: () => [...walletKeys.all, "list"] as const,
  accentColors: () => ["reference", "accent-colors"] as const,
  activity: (query: WalletActivityQuery) => [...walletKeys.all, "activity", query] as const,
  detail: (id: string) => [...walletKeys.all, "detail", id] as const,
  transactions: (id: string, query: WalletTransactionsQuery) =>
    [...walletKeys.detail(id), "transactions", query] as const,
};

export const walletTags = {
  all: (userId: string) => `user:${userId}:wallets`,
  detail: (userId: string, id: string) => `user:${userId}:wallet:${id}`,
};
