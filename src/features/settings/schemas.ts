import { z } from "zod";
import { MB, imageFileSchema, optionalText, personNameSchema } from "@/lib/api/schema-helpers";
import { userSchema } from "@/features/auth/schemas";
import { incomeSchema } from "@/features/setup/schemas";

/** Profile, preferences and avatar (api-analysis §4.10; A27). */

export const NOTIFICATION_CHANNELS = ["push", "sms", "email"] as const;
export const NOTIFICATION_EVENTS = [
  "salaryReceived",
  "splitCompleted",
  "transferUpdates",
  "accountUpdates",
] as const;

export const channelPreferencesSchema = z.looseObject({
  salaryReceived: z.boolean().optional(),
  splitCompleted: z.boolean().optional(),
  transferUpdates: z.boolean().optional(),
  accountUpdates: z.boolean().optional(),
});

/** `GET /users/me/notification-preferences`. Only email is delivered today. */
export const notificationPreferencesSchema = z.looseObject({
  push: channelPreferencesSchema.optional(),
  sms: channelPreferencesSchema.optional(),
  email: channelPreferencesSchema.optional(),
});

export type NotificationPreferences = z.infer<typeof notificationPreferencesSchema>;

/** `GET /users/me/profile`: user, account ID, member since, tier, account details, income, prefs. */
export const profileSchema = z.looseObject({
  user: userSchema.optional(),
  accountId: optionalText,
  memberSince: optionalText,
  tier: optionalText,
  accountDetails: z
    .looseObject({
      accountNumber: optionalText,
      accountName: optionalText,
      bankName: optionalText,
      status: optionalText,
    })
    .nullable()
    .optional(),
  income: incomeSchema.nullable().optional(),
  notificationPreferences: notificationPreferencesSchema.optional(),
  kycStatus: optionalText,
});

export type Profile = z.infer<typeof profileSchema>;

// ---------------------------------------------------------------------------
// Requests
// ---------------------------------------------------------------------------

/** `PATCH /users/me` (UpdateProfileDto). Names lock after KYC approval (409 `NAME_LOCKED`). */
export const updateProfileRequestSchema = z.object({
  firstName: personNameSchema.optional(),
  lastName: personNameSchema.optional(),
  phoneNumber: z
    .string()
    .trim()
    .regex(/^\+?[0-9][0-9\s-]{5,18}[0-9]$/, "Enter a valid phone number")
    .optional(),
});

/** `PUT /users/me/notification-preferences`: partial. */
export const updateNotificationPreferencesRequestSchema = z.object({
  push: channelPreferencesSchema.strict().partial().optional(),
  sms: channelPreferencesSchema.strict().partial().optional(),
  email: channelPreferencesSchema.strict().partial().optional(),
});

/**
 * `PUT /users/me/profile-image` (multipart `image`). The API allows 5 MB; we cap at 4 MB
 * because of Vercel's ~4.5 MB request body limit and compress client-side (A27).
 */
export const PROFILE_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export const PROFILE_IMAGE_MAX_BYTES = 4 * MB;
export const profileImageRequestSchema = z.object({
  image: imageFileSchema(PROFILE_IMAGE_TYPES, PROFILE_IMAGE_MAX_BYTES),
});

export const profileImageResponseSchema = z.looseObject({ profileImageUrl: z.string().min(1) });

export type UpdateProfileRequest = z.infer<typeof updateProfileRequestSchema>;
export type UpdateNotificationPreferencesRequest = z.infer<
  typeof updateNotificationPreferencesRequestSchema
>;
