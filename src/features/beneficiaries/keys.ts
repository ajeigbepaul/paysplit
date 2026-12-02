import type {
  BeneficiariesQuery,
  BeneficiaryTransactionsQuery,
  ResolveAccountRequest,
} from "./schemas";

/** Query keys and cache tags for banks and beneficiaries (ADR-0005). */
export const bankKeys = {
  /** Same for every user, but needs a Bearer token: browser cache only (`staleTime: 24h`). */
  all: ["reference", "banks"] as const,
  /** Account-name resolve, keyed by bank and account (`staleTime: 30m`). */
  resolve: (input: ResolveAccountRequest) =>
    ["reference", "resolve-account", input.bankCode, input.accountNumber] as const,
};

export const beneficiaryKeys = {
  all: ["beneficiaries"] as const,
  lists: () => [...beneficiaryKeys.all, "list"] as const,
  list: (query: BeneficiariesQuery) => [...beneficiaryKeys.lists(), query] as const,
  detail: (id: string) => [...beneficiaryKeys.all, "detail", id] as const,
  transactions: (id: string, query: BeneficiaryTransactionsQuery) =>
    [...beneficiaryKeys.detail(id), "transactions", query] as const,
};

export const beneficiaryTags = {
  all: (userId: string) => `user:${userId}:beneficiaries`,
  detail: (userId: string, id: string) => `user:${userId}:beneficiary:${id}`,
};
