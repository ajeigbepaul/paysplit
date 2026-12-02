import { onboardingKeys, onboardingTags } from "@/features/onboarding/keys";

/** Query keys and cache tags for the setup wizard (ADR-0005). */
export const setupKeys = {
  all: ["setup"] as const,
  income: () => [...setupKeys.all, "income"] as const,
  /** Progress lives under onboarding so one invalidation refreshes both. */
  progress: onboardingKeys.setupProgress,
};

export const setupTags = {
  income: (userId: string) => `user:${userId}:income`,
  progress: onboardingTags.setupProgress,
};
