"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { loginAction } from "@/features/auth/actions";
import { AuthActionError, authFieldError } from "@/features/auth/components/action-feedback";
import type { AuthActionState } from "@/features/auth/types";
import { SESSION_EXPIRED_REASON } from "@/lib/auth-routes";

export function LoginForm({
  nextPath,
  reason,
  resetComplete,
}: {
  nextPath: string | null;
  reason?: string;
  resetComplete?: boolean;
}) {
  const [state, action, pending] = useActionState<AuthActionState, FormData>(loginAction, null);
  const [rememberMe, setRememberMe] = useState(false);

  return (
    <div className="flex flex-col gap-5">
      {reason === SESSION_EXPIRED_REASON && (
        <div
          role="status"
          className="rounded-xl border border-warning-border bg-warning-bg p-3 text-sm text-warning-text"
        >
          Your session ended. Please sign in again.
        </div>
      )}
      {resetComplete && (
        <div
          role="status"
          className="rounded-xl border border-success-border bg-success-bg p-3 text-sm text-success-text"
        >
          Your password has been updated. Sign in with your new password.
        </div>
      )}
      <AuthActionError state={state} />

      <form action={action} className="flex flex-col gap-4">
        {nextPath && <input type="hidden" name="next" value={nextPath} />}
        <input type="hidden" name="rememberMe" value={rememberMe ? "true" : "false"} />
        <FormField label="Email address" required error={authFieldError(state, "email")}>
          <Input
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            required
            disabled={pending}
          />
        </FormField>
        <FormField label="Password" required error={authFieldError(state, "password")}>
          <PasswordInput
            name="password"
            autoComplete="current-password"
            required
            disabled={pending}
          />
        </FormField>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Checkbox
              id="rememberMe"
              checked={rememberMe}
              onCheckedChange={(checked) => setRememberMe(checked === true)}
              disabled={pending}
            />
            <Label htmlFor="rememberMe" className="cursor-pointer">
              Remember for 30 days
            </Label>
          </div>
          <Button asChild variant="link" size="sm">
            <Link href="/forgot-password">Forgot password?</Link>
          </Button>
        </div>

        <Button type="submit" fullWidth loading={pending} className="mt-1">
          Log in
        </Button>
      </form>

      <p className="text-center text-sm text-text-muted">
        New to PaySplit?{" "}
        <Link
          href="/signup"
          className="font-medium text-text-link underline-offset-4 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
