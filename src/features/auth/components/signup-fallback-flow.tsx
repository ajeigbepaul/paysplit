"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { OtpInput } from "@/components/ui/otp-input";
import { PasswordInput, PasswordRequirements } from "@/components/ui/password-input";
import { completeSetupPasswordAction, verifySignupCodeAction } from "@/features/auth/actions";
import { AuthActionError, authFieldError } from "@/features/auth/components/action-feedback";
import { ResendSignupCode } from "@/features/auth/components/resend-signup-code";
import type { AuthActionState } from "@/features/auth/types";

export function SignupFallbackFlow({
  email,
  hasSetupToken,
  reason,
}: {
  email: string;
  hasSetupToken: boolean;
  reason?: string;
}) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [verifyState, verifyFormAction, verifyPending] = useActionState<AuthActionState, FormData>(
    verifySignupCodeAction,
    null,
  );
  const [passwordState, passwordFormAction, passwordPending] = useActionState<
    AuthActionState,
    FormData
  >(completeSetupPasswordAction, null);

  useEffect(() => {
    if (passwordState?.ok) router.replace("/welcome");
  }, [passwordState, router, verifyState]);

  const step = passwordState?.ok || verifyState?.ok || hasSetupToken ? "password" : "verify";

  if (!email) {
    return (
      <Alert variant="error" live>
        The verification link is missing your email address. Return to login and try again.
      </Alert>
    );
  }

  if (step === "verify") {
    return (
      <div className="flex flex-col gap-5">
        {reason === "incomplete" && (
          <Alert variant="info">
            Your account needs email verification. We sent a new code when you tried to log in.
          </Alert>
        )}
        <p className="text-sm leading-6 text-text-muted">
          Enter the six-digit code sent to <strong className="text-text">{email}</strong>.
        </p>
        <AuthActionError state={verifyState} />
        <form action={verifyFormAction} className="flex flex-col gap-4">
          <input type="hidden" name="email" value={email} />
          <OtpInput
            label="Verification code"
            name="code"
            value={code}
            onChange={setCode}
            disabled={verifyPending}
            aria-required="true"
          />
          <Button type="submit" fullWidth loading={verifyPending} disabled={code.length !== 6}>
            Verify email
          </Button>
        </form>
        <ResendSignupCode email={email} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <Alert variant="info">
        Your email is verified. Set a password to finish creating your account.
      </Alert>
      <AuthActionError state={passwordState} />
      <form action={passwordFormAction} className="flex flex-col gap-4">
        <FormField label="Password" required error={authFieldError(passwordState, "password")}>
          <PasswordInput
            name="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.currentTarget.value)}
            aria-describedby="fallback-password-rules"
            required
            disabled={passwordPending}
          />
        </FormField>
        <PasswordRequirements id="fallback-password-rules" value={password} />
        <FormField
          label="Confirm password"
          required
          error={authFieldError(passwordState, "confirmPassword")}
        >
          <PasswordInput
            name="confirmPassword"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.currentTarget.value)}
            required
            disabled={passwordPending}
          />
        </FormField>
        <Button type="submit" fullWidth loading={passwordPending}>
          Create password
        </Button>
      </form>
    </div>
  );
}
