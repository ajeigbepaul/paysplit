"use client";

import { useActionState, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { resendSignupCodeAction } from "@/features/auth/actions";
import { AuthActionError } from "@/features/auth/components/action-feedback";
import type { AuthActionState } from "@/features/auth/types";

export function ResendSignupCode({ email }: { email: string }) {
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
      <form action={action}>
        <input type="hidden" name="email" value={email} />
        <Button type="submit" variant="link" size="sm" loading={pending} disabled={remaining > 0}>
          {remaining > 0 ? `Resend code in ${remaining}s` : "Resend code"}
        </Button>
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
