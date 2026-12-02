"use client";

import Link from "next/link";
import { useActionState, useCallback, useState } from "react";

import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { signupAction } from "@/features/auth/actions";
import { AuthActionError, authFieldError } from "@/features/auth/components/action-feedback";
import {
  AuthDialogActions,
  AuthDialogFooter,
  AuthDialogHeader,
} from "@/features/auth/components/auth-dialog";
import { CreatePasswordStep, VerifyEmailStep } from "@/features/auth/components/signup-steps";
import type { AuthActionState } from "@/features/auth/types";

type SignupValues = { firstName: string; lastName: string; email: string };

/**
 * Signup in three modals, matching the API (A3):
 * 1. Figma "Create an account" (name and email) → `POST /auth/signup`
 * 2. Figma "Please check your email" (6-digit code) → `POST /auth/email/verify`
 * 3. "Create your password" (no Figma frame; G-01) → `POST /auth/password/set`
 */
export function SignupFlow({ initialEmail = "" }: { initialEmail?: string }) {
  const [verified, setVerified] = useState(false);
  const onVerified = useCallback(() => setVerified(true), []);
  const [values, setValues] = useState<SignupValues>({
    firstName: "",
    lastName: "",
    email: initialEmail,
  });
  const [signupState, signupFormAction, signupPending] = useActionState<AuthActionState, FormData>(
    signupAction,
    null,
  );

  const update = (field: keyof SignupValues) => (event: React.ChangeEvent<HTMLInputElement>) => {
    // Read the value now: React runs the updater later, when `currentTarget` is already null.
    const { value } = event.currentTarget;
    setValues((current) => ({ ...current, [field]: value }));
  };

  if (verified) return <CreatePasswordStep />;
  if (signupState?.ok) return <VerifyEmailStep email={values.email} onVerified={onVerified} />;

  return (
    <div className="flex flex-col gap-5">
      <AuthDialogHeader
        title="Create an account"
        description="Enter your email to create account"
      />
      <AuthActionError state={signupState} />
      <form action={signupFormAction} className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="First Name" required error={authFieldError(signupState, "firstName")}>
            <Input
              name="firstName"
              placeholder="Enter first name"
              autoComplete="given-name"
              value={values.firstName}
              onChange={update("firstName")}
              required
              disabled={signupPending}
            />
          </FormField>
          <FormField label="Last Name" required error={authFieldError(signupState, "lastName")}>
            <Input
              name="lastName"
              placeholder="Enter last name"
              autoComplete="family-name"
              value={values.lastName}
              onChange={update("lastName")}
              required
              disabled={signupPending}
            />
          </FormField>
        </div>
        <p className="-mt-2 text-sm text-text-muted">
          Use your name as it appears on your BVN or NIN record.
        </p>
        <FormField label="Email" required error={authFieldError(signupState, "email")}>
          <Input
            name="email"
            placeholder="Enter your email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            value={values.email}
            onChange={update("email")}
            required
            disabled={signupPending}
          />
        </FormField>
        <AuthDialogActions>
          <Button type="submit" fullWidth loading={signupPending}>
            Confirm
          </Button>
          <AuthDialogFooter>
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-medium text-text-link underline underline-offset-4 hover:no-underline"
            >
              Sign in
            </Link>
          </AuthDialogFooter>
        </AuthDialogActions>
      </form>
    </div>
  );
}
