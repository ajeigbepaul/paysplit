import { z } from "zod";
import {
  emailSchema,
  idSchema,
  optionalText,
  otpCodeSchema,
  passwordSchema,
  personNameSchema,
} from "@/lib/api/schema-helpers";
import { onboardingSchema } from "@/features/onboarding/schemas";

/**
 * Auth requests and responses (api-analysis §1, ADR-0003, ADR-0012).
 * Token key names are undocumented (A6): responses accept the common spellings and
 * normalise to `{ token }`. Tokens only ever live on the server.
 */

const mustMatch = (a: string, b: string) => (data: Record<string, unknown>) => data[a] === data[b];

// ---------------------------------------------------------------------------
// Requests (exactly what the API accepts)
// ---------------------------------------------------------------------------

/** `POST /auth/signup` (SignupDto). No password: see ADR-0012. */
export const signupRequestSchema = z.object({
  firstName: personNameSchema,
  lastName: personNameSchema,
  email: emailSchema,
});

/** `POST /auth/email/verify` and `/auth/password/verify-code` (VerifyCodeDto). */
export const verifyCodeRequestSchema = z.object({
  email: emailSchema,
  code: otpCodeSchema,
});

/** `POST /auth/email/resend`, `/auth/password/forgot`. */
export const emailOnlyRequestSchema = z.object({ email: emailSchema });

/** `POST /auth/password/set` (SetPasswordDto), authorised with the setupToken. */
export const setPasswordRequestSchema = z
  .object({ password: passwordSchema, confirmPassword: z.string() })
  .refine(mustMatch("password", "confirmPassword"), {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

/** `POST /auth/login` (LoginDto). The password is not complexity-checked on login. */
export const loginRequestSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password"),
  rememberMe: z
    .union([z.boolean(), z.literal("true"), z.literal("false"), z.literal("on")])
    .default(false)
    .transform((value) => value === true || value === "true" || value === "on"),
});

/** `POST /auth/password/change` (ChangePasswordDto). */
export const changePasswordRequestSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine(mustMatch("newPassword", "confirmPassword"), {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "Choose a password you haven't used here",
    path: ["newPassword"],
  });

/** `POST /auth/password/reset` (ResetPasswordDto): no confirm field upstream. */
export const resetPasswordRequestSchema = z.object({
  email: emailSchema,
  newPassword: passwordSchema,
});

// ---------------------------------------------------------------------------
// Forms (what the UI collects; Server Actions validate with these)
// ---------------------------------------------------------------------------

/** PRD FR-01 registration form: password collected up front, kept in tab memory (ADR-0012). */
export const signupFormSchema = signupRequestSchema
  .extend({ password: passwordSchema, confirmPassword: z.string() })
  .refine(mustMatch("password", "confirmPassword"), {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

/** OTP modal → `verifyEmailAndSetPassword` Server Action (ADR-0012 §2.3). */
export const verifyEmailAndSetPasswordSchema = z
  .object({
    email: emailSchema,
    code: otpCodeSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine(mustMatch("password", "confirmPassword"), {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

/** Reset form adds a client-side confirmation the API doesn't take. */
export const resetPasswordFormSchema = resetPasswordRequestSchema
  .extend({ confirmPassword: z.string() })
  .refine(mustMatch("newPassword", "confirmPassword"), {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

export type SignupRequest = z.infer<typeof signupRequestSchema>;
export type SignupForm = z.infer<typeof signupFormSchema>;
export type LoginRequest = z.input<typeof loginRequestSchema>;
export type ChangePasswordRequest = z.infer<typeof changePasswordRequestSchema>;
export type ResetPasswordForm = z.infer<typeof resetPasswordFormSchema>;
export type VerifyEmailAndSetPasswordInput = z.infer<typeof verifyEmailAndSetPasswordSchema>;

// ---------------------------------------------------------------------------
// Responses
// ---------------------------------------------------------------------------

export const userSchema = z.looseObject({
  id: idSchema.optional(),
  email: z.string().optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  phoneNumber: optionalText,
  profileImageUrl: optionalText,
  emailVerified: z.boolean().optional(),
  createdAt: z.string().optional(),
});

export type User = z.infer<typeof userSchema>;

const TOKEN_KEYS = ["accessToken", "token", "access_token", "jwt"] as const;

function pickToken(data: Record<string, unknown>, keys: readonly string[]): string | undefined {
  for (const key of keys) {
    const value = data[key];
    if (typeof value === "string" && value.length > 0) return value;
  }
  return undefined;
}

/**
 * Login, `password/set` and `password/change` all return a token (+ user + onboarding).
 * Normalised to `{ token, user?, onboarding? }`; a missing token is a contract error.
 */
export const sessionResponseSchema = z
  .looseObject({ user: userSchema.optional(), onboarding: onboardingSchema.optional() })
  .transform((data, ctx) => {
    const token = pickToken(data, TOKEN_KEYS);
    if (!token) {
      ctx.addIssue({ code: "custom", message: "No access token in the response" });
      return z.NEVER;
    }
    return { token, user: data.user, onboarding: data.onboarding };
  });

export type SessionResponse = z.infer<typeof sessionResponseSchema>;

/** `POST /auth/email/verify` → `{ setupToken }` (short-lived; stays on the server). */
export const verifyEmailResponseSchema = z.looseObject({}).transform((data, ctx) => {
  const setupToken = pickToken(data, ["setupToken", "setup_token", ...TOKEN_KEYS]);
  if (!setupToken) {
    ctx.addIssue({ code: "custom", message: "No setup token in the response" });
    return z.NEVER;
  }
  return { setupToken };
});

/** `POST /auth/email/resend` → drives the resend countdown. */
export const resendCodeResponseSchema = z.looseObject({
  resendAvailableInSeconds: z.number().int().min(0).optional(),
  message: z.string().optional(),
});

/**
 * `GET /auth/me`: "the current user with onboarding status". Accepts `{ user, onboarding }`
 * or the user's fields flat at the top level; normalised to `{ user, onboarding? }`.
 */
export const meResponseSchema = z
  .looseObject({ user: userSchema.optional(), onboarding: onboardingSchema.optional() })
  .transform(({ user, onboarding, ...rest }) => ({
    user: user ?? userSchema.parse(rest),
    onboarding,
  }));

export type Me = z.infer<typeof meResponseSchema>;
