"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { changePasswordRequestSchema } from "@/features/auth/schemas";
import { createAction } from "@/lib/api/action";
import { endpoints } from "@/lib/api/endpoints";
import { apiFetch } from "@/lib/api/http";

import {
  NOTIFICATION_CHANNELS,
  NOTIFICATION_EVENTS,
  profileImageRequestSchema,
  profileImageResponseSchema,
  updateProfileRequestSchema,
} from "./schemas";

/**
 * Profile & Settings mutations: personal details, notification toggles, profile photo
 * and password. Income reuses the setup action (`PUT /setup/income`).
 */

function refresh() {
  revalidatePath("/settings");
  revalidatePath("/dashboard");
}

/** `PATCH /users/me`. Names are omitted once locked (KYC approved). */
export const updateProfileAction = createAction(
  updateProfileRequestSchema,
  async (input, { token }) => {
    await apiFetch(endpoints.users.me(), { method: "PATCH", json: input, token });
    refresh();
  },
);

/** `PUT /users/me/notification-preferences` with one toggle (the API merges). */
export const setNotificationPreferenceAction = createAction(
  z.object({
    channel: z.enum(NOTIFICATION_CHANNELS),
    event: z.enum(NOTIFICATION_EVENTS),
    enabled: z.boolean(),
  }),
  async ({ channel, event, enabled }, { token }) => {
    await apiFetch(endpoints.users.notificationPreferences(), {
      method: "PUT",
      json: { [channel]: { [event]: enabled } },
      token,
    });
    revalidatePath("/settings");
  },
);

/** `PUT /users/me/profile-image` (multipart `image`). */
export const uploadProfileImageAction = createAction(
  profileImageRequestSchema,
  async ({ image }, { token }) => {
    const formData = new FormData();
    formData.set("image", image);
    const res = await apiFetch(endpoints.users.profileImage(), {
      method: "PUT",
      formData,
      token,
      schema: profileImageResponseSchema,
    });
    refresh();
    return { profileImageUrl: res.profileImageUrl };
  },
);

/** `DELETE /users/me/profile-image`. */
export const removeProfileImageAction = createAction(z.object({}), async (_input, { token }) => {
  await apiFetch(endpoints.users.profileImage(), { method: "DELETE", token });
  refresh();
});

/** `POST /auth/password/change`. The session stays signed in. */
export const changePasswordAction = createAction(
  changePasswordRequestSchema,
  async (input, { token }) => {
    await apiFetch(endpoints.auth.changePassword(), { method: "POST", json: input, token });
    revalidatePath("/settings");
  },
);
