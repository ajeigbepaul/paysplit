"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { OtpInput } from "@/components/ui/otp-input";
import { PasswordInput, PasswordRequirements } from "@/components/ui/password-input";
import {
  completeSetupPasswordAction,
  signupAction,
  verifySignupAndSetPasswordAction,
} from "@/features/auth/actions";
import { AuthActionError, authFieldError } from "@/features/auth/components/action-feedback";
import { ResendSignupCode } from "@/features/auth/components/resend-signup-code";
import type { AuthActionState } from "@/features/auth/types";

type SignupValues = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
};

export function SignupFlow({ initialEmail = "" }: { initialEmail?: string }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [values, setValues] = useState<SignupValues>({
    firstName: "",
    lastName: "",
    email: initialEmail,
    password: "",
    confirmPassword: "",
  });
  const [signupState, signupFormAction, signupPending] = useActionState<AuthActionState, FormData>(
    signupAction,
    null,
  );
  const [verifyState, verifyFormAction, verifyPending] = useActionState<AuthActionState, FormData>(
    verifySignupAndSetPasswordAction,
    null,
  );
  const [passwordState, passwordFormAction, passwordPending] = useActionState<
    AuthActionState,
    FormData
  >(completeSetupPasswordAction, null);

  useEffect(() => {
    if (verifyState?.ok || passwordState?.ok) router.replace("/welcome");
  }, [passwordState, router, verifyState]);

  const step =
    passwordState?.ok || verifyState?.ok
      ? "done"
      : verifyState && !verifyState.ok && verifyState.error.code === "SETUP_PASSWORD_PENDING"
        ? "password"
        : signupState?.ok
          ? "verify"
          : "register";

  const update = (field: keyof SignupValues) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setValues((current) => ({ ...current, [field]: event.currentTarget.value }));
  };

  if (step === "verify") {
    return (
      <div className="flex flex-col gap-5">
        <p className="text-sm leading-6 text-text-muted">
          We sent a six-digit verification code to{" "}
          <strong className="text-text">{values.email}</strong>. Enter it below to finish creating
          your account.
        </p>
        <AuthActionError state={verifyState} />
        <form action={verifyFormAction} className="flex flex-col gap-4">
          <input type="hidden" name="email" value={values.email} />
          <input type="hidden" name="password" value={values.password} />
          <input type="hidden" name="confirmPassword" value={values.confirmPassword} />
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
        <ResendSignupCode email={values.email} />
      </div>
    );
  }

  if (step === "done") return null;

  if (step === "password") {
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
              value={values.password}
              onChange={update("password")}
              aria-describedby="signup-password-rules"
              required
              disabled={passwordPending}
            />
          </FormField>
          <PasswordRequirements id="signup-password-rules" value={values.password} />
          <FormField
            label="Confirm password"
            required
            error={authFieldError(passwordState, "confirmPassword")}
          >
            <PasswordInput
              name="confirmPassword"
              autoComplete="new-password"
              value={values.confirmPassword}
              onChange={update("confirmPassword")}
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

  return (
    <div className="flex flex-col gap-5">
      <AuthActionError state={signupState} />
      <form action={signupFormAction} className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="First name" required error={authFieldError(signupState, "firstName")}>
            <Input
              name="firstName"
              autoComplete="given-name"
              value={values.firstName}
              onChange={update("firstName")}
              required
              disabled={signupPending}
            />
          </FormField>
          <FormField label="Last name" required error={authFieldError(signupState, "lastName")}>
            <Input
              name="lastName"
              autoComplete="family-name"
              value={values.lastName}
              onChange={update("lastName")}
              required
              disabled={signupPending}
            />
          </FormField>
        </div>
        <FormField label="Email address" required error={authFieldError(signupState, "email")}>
          <Input
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            value={values.email}
            onChange={update("email")}
            required
            disabled={signupPending}
          />
        </FormField>
        <p className="-mt-2 text-xs leading-5 text-text-muted">
          Enter your name as it appears on your BVN or NIN record.
        </p>
        <FormField label="Password" required error={authFieldError(signupState, "password")}>
          <PasswordInput
            name="password"
            autoComplete="new-password"
            value={values.password}
            onChange={update("password")}
            aria-describedby="signup-password-rules"
            required
            disabled={signupPending}
          />
        </FormField>
        <PasswordRequirements id="signup-password-rules" value={values.password} />
        <FormField
          label="Confirm password"
          required
          error={authFieldError(signupState, "confirmPassword")}
        >
          <PasswordInput
            name="confirmPassword"
            autoComplete="new-password"
            value={values.confirmPassword}
            onChange={update("confirmPassword")}
            required
            disabled={signupPending}
          />
        </FormField>
        <Button type="submit" fullWidth loading={signupPending} className="mt-1">
          Create account
        </Button>
      </form>
      <p className="text-center text-sm text-text-muted">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-text-link underline-offset-4 hover:underline"
        >
          Log in
        </Link>
      </p>
    </div>
  );
}
