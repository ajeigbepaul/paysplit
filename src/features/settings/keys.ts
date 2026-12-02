/** Query keys and cache tags for profile and preferences (ADR-0005). */
export const settingsKeys = {
  all: ["settings"] as const,
  profile: () => [...settingsKeys.all, "profile"] as const,
  notificationPreferences: () => [...settingsKeys.all, "notification-preferences"] as const,
};

export const settingsTags = {
  profile: (userId: string) => `user:${userId}:profile`,
  notificationPreferences: (userId: string) => `user:${userId}:notification-preferences`,
};
