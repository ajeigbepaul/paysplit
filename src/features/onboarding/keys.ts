/**
 * TanStack query keys and Next cache tags, defined together so they can't drift (ADR-0005).
 *
 * `onboardingKeys.current()` is the single source of truth for onboarding state
 * (API-FINDINGS A21): seeded from `/auth/me` and patched from every mutation response
 * that carries `onboarding`. Invalidating `onboardingKeys.all` refreshes both entries.
 */
export const onboardingKeys = {
  all: ["onboarding"] as const,
  current: () => [...onboardingKeys.all, "current"] as const,
  setupProgress: () => [...onboardingKeys.all, "setup-progress"] as const,
};

export const onboardingTags = {
  current: (userId: string) => `user:${userId}:onboarding`,
  setupProgress: (userId: string) => `user:${userId}:setup-progress`,
};
