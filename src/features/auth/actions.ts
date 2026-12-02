"use server";

import { redirect } from "next/navigation";
import type { Route } from "next";
import { z } from "zod";

import {
  emailOnlyRequestSchema,
  loginRequestSchema,
  resendCodeResponseSchema,
  resetPasswordFormSchema,
  sessionResponseSchema,
  type SessionResponse,
  setPasswordRequestSchema,
  signupFormSchema,
  signupRequestSchema,
  verifyCodeRequestSchema,
  verifyEmailAndSetPasswordSchema,
  verifyEmailResponseSchema,
} from "@/features/auth/schemas";
import { ActionFailure, createAction } from "@/lib/api/action";
import { apiFetch } from "@/lib/api/http";
import { APP_ERROR_CODES } from "@/lib/api/error-messages";
import { endpoints } from "@/lib/api/endpoints";
import { HOME_AFTER_LOGIN, safeNextPath } from "@/lib/auth-routes";
import {
  clearSession,
  clearSetupToken,
  setSession,
  setSetupToken,
  getSetupToken,
} from "@/lib/session";

import type { AuthActionState } from "./types";

const login = createAction(
  loginRequestSchema,
  async (input) => {
    const response = await apiFetch(endpoints.auth.login(), {
      method: "POST",
      json: input,
      schema: sessionResponseSchema,
    });
    await setSession(response.token, { rememberMe: input.rememberMe });
  },
  { auth: "public", errorContext: "login" },
);

export async function loginAction(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const result = await login(formData);
  if (result.ok) {
    const nextPath = safeNextPath(formData.get("next")?.toString());
    if (nextPath) redirect(nextPath as Route);
    redirect(HOME_AFTER_LOGIN);
  }
  if (result.error.code === "ACCOUNT_SETUP_INCOMPLETE") {
    const email = formData.get("email")?.toString() ?? "";
    redirect(`/signup/verify?email=${encodeURIComponent(email)}&reason=incomplete`);
  }
  return result;
}

const signup = createAction(
  signupFormSchema,
  async ({ firstName, lastName, email }) => {
    await apiFetch(endpoints.auth.signup(), {
      method: "POST",
      json: signupRequestSchema.parse({ firstName, lastName, email }),
    });
  },
  { auth: "public", errorContext: "signup" },
);

export async function signupAction(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  return signup(formData);
}

const verifySignupAndSetPassword = createAction(
  verifyEmailAndSetPasswordSchema,
  async ({ email, code, password, confirmPassword }) => {
    const { setupToken } = await apiFetch(endpoints.auth.verifyEmail(), {
      method: "POST",
      json: { email, code },
      schema: verifyEmailResponseSchema,
    });
    await setSetupToken(setupToken);

    let session: SessionResponse;
    try {
      session = await apiFetch(endpoints.auth.setPassword(), {
        method: "POST",
        json: { password, confirmPassword },
        token: setupToken,
        schema: sessionResponseSchema,
      });
    } catch {
      throw new ActionFailure({
        code: APP_ERROR_CODES.setupPasswordPending,
        message: "Your email is verified. Create your password to finish setting up your account.",
      });
    }
    await setSession(session.token, { rememberMe: false });
    await clearSetupToken();
  },
  { auth: "public" },
);

export async function verifySignupAndSetPasswordAction(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  return verifySignupAndSetPassword(formData);
}

const verifySignupCode = createAction(
  verifyCodeRequestSchema,
  async ({ email, code }) => {
    const { setupToken } = await apiFetch(endpoints.auth.verifyEmail(), {
      method: "POST",
      json: { email, code },
      schema: verifyEmailResponseSchema,
    });
    await setSetupToken(setupToken);
  },
  { auth: "public" },
);

export async function verifySignupCodeAction(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  return verifySignupCode(formData);
}

const completeSetupPassword = createAction(
  setPasswordRequestSchema,
  async ({ password, confirmPassword }) => {
    const setupToken = await getSetupToken();
    if (!setupToken) {
      throw new ActionFailure({
        code: "SETUP_SESSION_EXPIRED",
        message: "Your verification session has expired. Request a new code to continue.",
      });
    }
    const session = await apiFetch(endpoints.auth.setPassword(), {
      method: "POST",
      json: { password, confirmPassword },
      token: setupToken,
      schema: sessionResponseSchema,
    });
    await setSession(session.token, { rememberMe: false });
    await clearSetupToken();
  },
  { auth: "public", errorContext: "setPassword" },
);

export async function completeSetupPasswordAction(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  return completeSetupPassword(formData);
}

const resendSignupCode = createAction(
  emailOnlyRequestSchema,
  async ({ email }) => {
    const response = await apiFetch(endpoints.auth.resendCode(), {
      method: "POST",
      json: { email },
      schema: resendCodeResponseSchema,
    });
    return { resendAvailableInSeconds: response.resendAvailableInSeconds };
  },
  { auth: "public" },
);

export async function resendSignupCodeAction(
  _previous: AuthActionState<{ resendAvailableInSeconds?: number }>,
  formData: FormData,
): Promise<AuthActionState<{ resendAvailableInSeconds?: number }>> {
  return resendSignupCode(formData);
}

const forgotPassword = createAction(
  emailOnlyRequestSchema,
  async ({ email }) => {
    await apiFetch(endpoints.auth.forgotPassword(), { method: "POST", json: { email } });
  },
  { auth: "public" },
);

export async function forgotPasswordAction(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  return forgotPassword(formData);
}

const verifyResetCode = createAction(
  verifyCodeRequestSchema,
  async ({ email, code }) => {
    await apiFetch(endpoints.auth.verifyResetCode(), {
      method: "POST",
      json: { email, code },
    });
  },
  { auth: "public" },
);

export async function verifyResetCodeAction(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  return verifyResetCode(formData);
}

const resetPassword = createAction(
  resetPasswordFormSchema,
  async ({ email, newPassword }) => {
    await apiFetch(endpoints.auth.resetPassword(), {
      method: "POST",
      json: { email, newPassword },
    });
  },
  { auth: "public" },
);

export async function resetPasswordAction(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  return resetPassword(formData);
}

const logout = createAction(z.object({}), async (_input, { token }) => {
  await apiFetch(endpoints.auth.logout(), { method: "POST", token });
  await clearSession();
});

export async function logoutAction(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const result = await logout(formData);
  if (result.ok) redirect("/login");
  if (result.error.code === APP_ERROR_CODES.sessionExpired) {
    redirect("/login?reason=session-expired");
  }
  return result;
}
