"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createAction } from "@/lib/api/action";
import { endpoints } from "@/lib/api/endpoints";
import { apiFetch } from "@/lib/api/http";
import { uuidSchema } from "@/lib/api/schema-helpers";

/** Mark notifications read (the bell, the dashboard deck and `/notifications` share them). */

/** `POST /notifications/{id}/read`. */
export const markNotificationReadAction = createAction(
  z.object({ id: uuidSchema }),
  async ({ id }, { token }) => {
    await apiFetch(endpoints.notifications.read(id), { method: "POST", token });
    revalidatePath("/notifications");
  },
);

/** `POST /notifications/read-all`. */
export const markAllNotificationsReadAction = createAction(
  z.object({}),
  async (_input, { token }) => {
    await apiFetch(endpoints.notifications.readAll(), { method: "POST", token });
    revalidatePath("/notifications");
    revalidatePath("/dashboard");
  },
);
