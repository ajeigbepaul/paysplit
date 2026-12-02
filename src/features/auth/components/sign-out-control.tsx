"use client";

import { LogoutCurve } from "iconsax-reactjs";
import { useActionState } from "react";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { AuthActionError } from "@/features/auth/components/action-feedback";
import { logoutAction } from "@/features/auth/actions";
import type { AuthActionState } from "@/features/auth/types";

/**
 * "Sign out of PaySplit?" confirmation. Uncontrolled with its own button by default;
 * pass `open`/`onOpenChange` and `trigger={null}` to open it from elsewhere (the
 * header's profile menu).
 */
export function SignOutControl({
  open,
  onOpenChange,
  trigger,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode | null;
} = {}) {
  const [state, action, pending] = useActionState<AuthActionState, FormData>(logoutAction, null);

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      {trigger !== null && (
        <AlertDialogTrigger asChild>
          {trigger ?? (
            <Button variant="outline" leadingIcon={<LogoutCurve size={18} aria-hidden="true" />}>
              Sign out
            </Button>
          )}
        </AlertDialogTrigger>
      )}
      <AlertDialogContent icon={<LogoutCurve size={26} aria-hidden="true" />}>
        <AlertDialogTitle>Sign out of PaySplit?</AlertDialogTitle>
        <AlertDialogDescription>
          You&apos;ll be signed out on all devices. You can sign in again at any time.
        </AlertDialogDescription>
        <AuthActionError state={state} />
        <form action={action} className="w-full">
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <Button type="submit" variant="destructive" loading={pending}>
              Sign out
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
