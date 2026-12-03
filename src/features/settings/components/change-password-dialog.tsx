"use client";

import { useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { PasswordInput, PasswordRequirements } from "@/components/ui/password-input";
import { toast } from "@/components/ui/toaster";
import { FormDialog } from "@/features/destinations/components/form-dialog";
import type { ActionResult } from "@/lib/api/action";

import { changePasswordAction } from "../actions";

type Result = ActionResult<unknown> | null;
const FIELD = "h-15! rounded-[12px]";

function fieldError(result: Result, name: string) {
  return result && !result.ok ? result.error.fieldErrors?.[name]?.[0] : undefined;
}

/**
 * "Change password" (not drawn in Figma, G-49): current, new (with the sign-up rules)
 * and confirm, in the Figma modal shell. You stay signed in afterwards.
 */
export function ChangePasswordDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Change password"
      description="Enter your current password, then choose a new one."
    >
      {open && <ChangePasswordForm onDone={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function ChangePasswordForm({ onDone }: { onDone: () => void }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [result, setResult] = useState<Result>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          const res = await changePasswordAction({ currentPassword, newPassword, confirmPassword });
          setResult(res);
          if (res.ok) {
            toast.success("Password changed");
            onDone();
          }
        });
      }}
    >
      <div className="flex flex-col gap-5 px-6 pt-7 pb-8">
        {result && !result.ok && !Object.keys(result.error.fieldErrors ?? {}).length && (
          <Alert variant="error" live>
            {result.error.message}
          </Alert>
        )}
        <FormField label="Current password" required error={fieldError(result, "currentPassword")}>
          <PasswordInput
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.currentTarget.value)}
            autoComplete="current-password"
            className={FIELD}
          />
        </FormField>
        <FormField label="New password" required error={fieldError(result, "newPassword")}>
          <PasswordInput
            value={newPassword}
            onChange={(e) => setNewPassword(e.currentTarget.value)}
            autoComplete="new-password"
            aria-describedby="change-password-rules"
            className={FIELD}
          />
        </FormField>
        <PasswordRequirements id="change-password-rules" value={newPassword} />
        <FormField
          label="Confirm new password"
          required
          error={fieldError(result, "confirmPassword")}
        >
          <PasswordInput
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.currentTarget.value)}
            autoComplete="new-password"
            className={FIELD}
          />
        </FormField>
      </div>
      <div className="flex gap-3 border-t border-border p-6">
        <Button
          type="button"
          variant="outline"
          onClick={onDone}
          disabled={pending}
          className="h-15! min-w-0 flex-1 rounded-lg border border-border-input bg-white text-md font-normal text-neutral-text hover:bg-ink-50"
        >
          Cancel
        </Button>
        <Button type="submit" loading={pending} className="h-15! min-w-0 flex-1 rounded-lg text-md">
          Update password
        </Button>
      </div>
    </form>
  );
}
