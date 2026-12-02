/** Query keys and cache tags for the salary account (ADR-0005). */
export const salaryAccountKeys = {
  all: ["salary-account"] as const,
  detail: () => [...salaryAccountKeys.all, "detail"] as const,
};

export const salaryAccountTags = {
  detail: (userId: string) => `user:${userId}:salary-account`,
};
