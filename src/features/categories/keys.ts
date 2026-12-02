/** Query keys and cache tags for categories: shared reference data (ADR-0005). */
export const categoryKeys = {
  all: ["reference", "categories"] as const,
};

export const categoryTags = {
  /** Shared `'use cache'` tag: no user data. */
  all: "ref:categories",
} as const;
