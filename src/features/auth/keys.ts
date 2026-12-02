/** Query keys and cache tags for the signed-in user (ADR-0005). */
export const authKeys = {
  all: ["auth"] as const,
  me: () => [...authKeys.all, "me"] as const,
};

export const authTags = {
  me: (userId: string) => `user:${userId}:me`,
};
