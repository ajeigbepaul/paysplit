"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { OtpInput } from "@/components/ui/otp-input";
import {
  defaultPasswordRules,
  PasswordInput,
  PasswordRequirements,
} from "@/components/ui/password-input";
import { completeSetupPasswordAction, verifySignupCodeAction } from "@/features/auth/actions";
import { AuthActionError, authFieldError } from "@/features/auth/components/action-feedback";
import { AuthDialogActions, AuthDialogHeader } from "@/features/auth/components/auth-dialog";
import { ResendSignupCode } from "@/features/auth/components/resend-signup-code";
import type { AuthActionState } from "@/features/auth/types";

/**
 * Signup step 2 of 3: Figma "Please check your email". Verifies the six-digit code;
 * the server keeps the returned setup token in an httpOnly cookie for step 3.
 */
export function VerifyEmailStep({
  email,
  notice,
  onVerified,
}: {
  email: string;
  /** Optional message above the code, e.g. why the user landed here from login. */
  notice?: React.ReactNode;
  onVerified: () => void;
}) {
  const formId = useId();
  const [code, setCode] = useState("");
  const [state, formAction, pending] = useActionState<AuthActionState, FormData>(
    verifySignupCodeAction,
    null,
  );

  useEffect(() => {
    if (state?.ok) onVerified();
  }, [state, onVerified]);

  return (
    <div className="flex flex-col gap-5">
      <AuthDialogHeader
        title="Please check your email"
        description={
          <>
            We’ve sent a code to <strong className="font-medium text-text">{email}</strong>
          </>
        }
      />
      {notice}
      <AuthActionError state={state} />
      <form id={formId} action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="email" value={email} />
        <OtpInput
          label={<span className="sr-only">Verification code</span>}
          name="code"
          value={code}
          onChange={setCode}
          disabled={pending}
          aria-required="true"
          className="[&_[role=group]]:justify-center"
        />
      </form>
      {/* Figma order: code → resend → button. The resend form is a sibling (forms can't nest). */}
      <ResendSignupCode email={email} />
      <Button type="submit" form={formId} fullWidth loading={pending} disabled={code.length !== 6}>
        Verify email
      </Button>
    </div>
  );
}

/**
 * Signup step 3 of 3: "Create your password". Not in Figma; built from the auth modal
 * pattern (FIGMA-GAPS G-01, ADR-0012). Sets the password with the setup token, which
 * also signs the user in, then continues to the welcome screen.
 */
export function CreatePasswordStep() {
  const router = useRouter();
  const rulesId = useId();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  // The five password rules plus a live "Passwords match" line, in one checklist.
  // The server still re-checks everything (setPasswordRequestSchema).
  const rules = [
    ...defaultPasswordRules,
    {
      id: "match",
      label: "Passwords match",
      test: (value: string) => confirmPassword.length > 0 && value === confirmPassword,
    },
  ];
  const [state, formAction, pending] = useActionState<AuthActionState, FormData>(
    completeSetupPasswordAction,
    null,
  );

  useEffect(() => {
    if (state?.ok) router.replace("/welcome");
  }, [state, router]);

  return (
    <div className="flex flex-col gap-5">
      <AuthDialogHeader
        title="Create your password"
        description="Your email is verified. Create a password to secure your account."
      />
      <AuthActionError state={state} />
      <form action={formAction} className="flex flex-col gap-4">
        <FormField label="Password" required error={authFieldError(state, "password")}>
          <PasswordInput
            name="password"
            placeholder="Enter your password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.currentTarget.value)}
            aria-describedby={rulesId}
            required
            disabled={pending}
          />
        </FormField>
        <FormField
          label="Confirm Password"
          required
          error={authFieldError(state, "confirmPassword")}
        >
          <PasswordInput
            name="confirmPassword"
            placeholder="Re-enter your password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.currentTarget.value)}
            aria-describedby={rulesId}
            required
            disabled={pending}
          />
        </FormField>
        {/* One checklist after both fields: the five rules, then "Passwords match". */}
        <PasswordRequirements id={rulesId} value={password} rules={rules} />
        <AuthDialogActions>
          <Button type="submit" fullWidth loading={pending}>
            Create password
          </Button>
        </AuthDialogActions>
      </form>
    </div>
  );
}
