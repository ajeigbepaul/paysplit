import "server-only";

import * as React from "react";
import type { Route } from "next";
import { redirect } from "next/navigation";

import { meResponseSchema, type Me } from "@/features/auth/schemas";
import { endpoints } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { serverFetch } from "@/lib/api/server-client";
import { loginUrl } from "@/lib/auth-routes";

/**
 * `GET /auth/me` for the signed-in user, memoised per request. A 401 (expired or
 * revoked token, A1/A2) sends the user to login with a "session ended" notice and
 * returns them to `returnTo` afterwards; other failures propagate to the error boundary.
 */
export const getCurrentUser = React.cache(async (returnTo: string): Promise<Me> => {
  try {
    return await serverFetch(endpoints.auth.me(), { schema: meResponseSchema });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      redirect(loginUrl(returnTo, { expired: true }) as Route);
    }
    throw error;
  }
});

/** "Paul" from the user's first name, falling back to the email's local part. */
export function displayFirstName(me: { user: Pick<Me["user"], "firstName" | "email"> }): string {
  const first = me.user.firstName?.trim();
  if (first) return first;
  const local = me.user.email?.split("@")[0]?.trim();
  return local || "there";
}
