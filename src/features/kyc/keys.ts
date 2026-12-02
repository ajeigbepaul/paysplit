/** Query keys and cache tags for KYC (ADR-0005). Countries are shared reference data. */
export const kycKeys = {
  all: ["kyc"] as const,
  status: () => [...kycKeys.all, "status"] as const,
  countries: () => ["reference", "countries"] as const,
};

export const kycTags = {
  /** Shared `'use cache'` tag: no user data. */
  countries: "ref:countries",
  status: (userId: string) => `user:${userId}:kyc`,
} as const;
