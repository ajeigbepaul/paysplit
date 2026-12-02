"use client";

import { useActionState, useEffect, useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { resendSignupCodeAction } from "@/features/auth/actions";
import { AuthActionError } from "@/features/auth/components/action-feedback";
import type { AuthActionState } from "@/features/auth/types";

export function ResendSignupCode({ email }: { email: string }) {
  const formId = useId();
  const [remaining, setRemaining] = useState(0);
  const [state, action, pending] = useActionState<
    AuthActionState<{ resendAvailableInSeconds?: number }>,
    FormData
  >(async (previous, formData) => {
    const result = await resendSignupCodeAction(previous, formData);
    if (result?.ok && result.data.resendAvailableInSeconds) {
      setRemaining(result.data.resendAvailableInSeconds);
    }
    return result;
  }, null);

  useEffect(() => {
    if (remaining <= 0) return;
    const timer = setTimeout(() => setRemaining((value) => Math.max(0, value - 1)), 1000);
    return () => clearTimeout(timer);
  }, [remaining]);

  return (
    <div className="flex flex-col items-center gap-2 text-sm text-text-muted">
      {/* Figma: "Didn’t get a code? Click to resend." A separate form, so it can't submit the OTP. */}
      <p className="flex flex-wrap items-center justify-center gap-1">
        Didn’t get a code?
        <Button
          type="submit"
          form={formId}
          variant="link"
          size="sm"
          loading={pending}
          disabled={remaining > 0}
          className="text-text-muted underline"
        >
          {remaining > 0 ? `Resend in ${remaining}s` : "Click to resend."}
        </Button>
      </p>
      <form id={formId} action={action} hidden>
        <input type="hidden" name="email" value={email} />
      </form>
      {state?.ok && remaining === 0 && (
        <p role="status" className="text-success-text">
          If your account can receive a code, a new one has been sent.
        </p>
      )}
      {!state?.ok && state && <AuthActionError state={state} />}
    </div>
  );
}
