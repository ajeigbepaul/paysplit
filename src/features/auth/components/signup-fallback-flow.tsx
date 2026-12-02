"use client";

import { useCallback, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { AuthDialogHeader } from "@/features/auth/components/auth-dialog";
import { CreatePasswordStep, VerifyEmailStep } from "@/features/auth/components/signup-steps";

/**
 * `/signup/verify`: resumes signup outside the modal flow (a refresh mid-signup, or a
 * login that returned ACCOUNT_SETUP_INCOMPLETE). Same steps 2 and 3 as `SignupFlow`;
 * a setup token already in the cookie skips straight to the password step.
 */
export function SignupFallbackFlow({
  email,
  hasSetupToken,
  reason,
}: {
  email: string;
  hasSetupToken: boolean;
  reason?: string;
}) {
  const [verified, setVerified] = useState(hasSetupToken);
  const onVerified = useCallback(() => setVerified(true), []);

  if (verified) return <CreatePasswordStep />;

  if (!email) {
    return (
      <div className="flex flex-col gap-5">
        <AuthDialogHeader title="Please check your email" />
        <Alert variant="error" live>
          The verification link is missing your email address. Return to login and try again.
        </Alert>
      </div>
    );
  }

  return (
    <VerifyEmailStep
      email={email}
      onVerified={onVerified}
      notice={
        reason === "incomplete" ? (
          <Alert variant="info">
            Your account needs email verification. We sent a new code when you tried to log in.
          </Alert>
        ) : undefined
      }
    />
  );
}
