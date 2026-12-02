"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { OtpInput } from "@/components/ui/otp-input";
import { PasswordInput, PasswordRequirements } from "@/components/ui/password-input";
import {
  forgotPasswordAction,
  resetPasswordAction,
  verifyResetCodeAction,
} from "@/features/auth/actions";
import { AuthActionError, authFieldError } from "@/features/auth/components/action-feedback";
import type { AuthActionState } from "@/features/auth/types";

export function ForgotPasswordFlow({ initialEmail = "" }: { initialEmail?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [forgotState, forgotFormAction, forgotPending] = useActionState<AuthActionState, FormData>(
    forgotPasswordAction,
    null,
  );
  const [verifyState, verifyFormAction, verifyPending] = useActionState<AuthActionState, FormData>(
    verifyResetCodeAction,
    null,
  );
  const [resetState, resetFormAction, resetPending] = useActionState<AuthActionState, FormData>(
    resetPasswordAction,
    null,
  );
  const [resendState, resendFormAction, resendPending] = useActionState<AuthActionState, FormData>(
    forgotPasswordAction,
    null,
  );

  useEffect(() => {
    if (resetState?.ok) router.replace("/login?reset=success");
  }, [forgotState, resetState, router, verifyState]);

  const step = resetState?.ok
    ? "done"
    : verifyState?.ok
      ? "password"
      : forgotState?.ok
        ? "code"
        : "email";

  if (step === "done") return null;

  if (step === "email") {
    return (
      <div className="flex flex-col gap-5">
        <p className="text-sm leading-6 text-text-muted">
          Enter the email address on your account. If it exists, we&apos;ll send a reset code.
        </p>
        <AuthActionError state={forgotState} />
        <form action={forgotFormAction} className="flex flex-col gap-4">
          <FormField label="Email address" required error={authFieldError(forgotState, "email")}>
            <Input
              name="email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              value={email}
              onChange={(event) => setEmail(event.currentTarget.value)}
              required
              disabled={forgotPending}
            />
          </FormField>
          <Button type="submit" fullWidth loading={forgotPending}>
            Send reset code
          </Button>
        </form>
        <p className="text-center text-sm text-text-muted">
          Remembered it?{" "}
          <Link
            href="/login"
            className="font-medium text-text-link underline-offset-4 hover:underline"
          >
            Back to login
          </Link>
        </p>
      </div>
    );
  }

  if (step === "code") {
    return (
      <div className="flex flex-col gap-5">
        <p className="text-sm leading-6 text-text-muted">
          If that address is registered, a six-digit code was sent to{" "}
          <strong className="text-text">{email}</strong>.
        </p>
        <AuthActionError state={verifyState} />
        <form action={verifyFormAction} className="flex flex-col gap-4">
          <input type="hidden" name="email" value={email} />
          <OtpInput
            label="Reset code"
            name="code"
            value={code}
            onChange={setCode}
            disabled={verifyPending}
            aria-required="true"
          />
          <Button type="submit" fullWidth loading={verifyPending} disabled={code.length !== 6}>
            Verify code
          </Button>
        </form>
        <div className="flex flex-col items-center gap-2 text-sm text-text-muted">
          <form action={resendFormAction}>
            <input type="hidden" name="email" value={email} />
            <Button type="submit" variant="link" size="sm" loading={resendPending}>
              Send another code
            </Button>
          </form>
          {resendState?.ok && (
            <p role="status" className="text-success-text">
              If your account can receive a code, a new one has been sent.
            </p>
          )}
          {!resendState?.ok && resendState && <AuthActionError state={resendState} />}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm leading-6 text-text-muted">
        Choose a new password for <strong className="text-text">{email}</strong>.
      </p>
      <AuthActionError state={resetState} />
      <form action={resetFormAction} className="flex flex-col gap-4">
        <input type="hidden" name="email" value={email} />
        <FormField label="New password" required error={authFieldError(resetState, "newPassword")}>
          <PasswordInput
            name="newPassword"
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.currentTarget.value)}
            aria-describedby="reset-password-rules"
            required
            disabled={resetPending}
          />
        </FormField>
        <PasswordRequirements id="reset-password-rules" value={newPassword} />
        <FormField
          label="Confirm new password"
          required
          error={authFieldError(resetState, "confirmPassword")}
        >
          <PasswordInput
            name="confirmPassword"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.currentTarget.value)}
            required
            disabled={resetPending}
          />
        </FormField>
        <Button type="submit" fullWidth loading={resetPending}>
          Update password
        </Button>
      </form>
    </div>
  );
}
