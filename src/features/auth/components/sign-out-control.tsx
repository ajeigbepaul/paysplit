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
      {/*
        Figma "Sign out of Paysplit?" (400 × 225, radius 20, Shadow/xl), pinned 28 px from
        the top-right corner: left-aligned text, a divider, then Cancel / Sign out.
      */}
      <AlertDialogContent
        placement="top-right"
        inset={28}
        className="w-[calc(100%-2rem)] max-w-[400px] items-stretch gap-0 rounded-[20px] bg-white p-0 text-left shadow-[0_20px_24px_-4px_rgb(16_24_40/0.1),0_8px_8px_-4px_rgb(16_24_40/0.04)]"
      >
        <div className="flex flex-col gap-1 px-6 pt-6 pb-5">
          <AlertDialogTitle className="text-lg leading-7 font-medium text-[#101828]">
            Sign out of Paysplit?
          </AlertDialogTitle>
          <AlertDialogDescription className="mt-0 font-dm text-sm leading-5 text-[#475467]">
            If you sign out You&apos;ll need to sign in again to access your account.
          </AlertDialogDescription>
        </div>
        <div className="px-6 pb-4 empty:hidden">
          <AuthActionError state={state} />
        </div>
        <form action={action} className="w-full border-t border-[#e4e7ec] px-6 pt-6 pb-6">
          <AlertDialogFooter className="grid-cols-2 gap-3">
            <AlertDialogCancel
              disabled={pending}
              className="h-15! rounded-[12px] border border-border-input bg-white text-md font-normal text-[#344054] shadow-xs hover:bg-ink-50"
            >
              Cancel
            </AlertDialogCancel>
            <Button
              type="submit"
              loading={pending}
              className="h-15! rounded-[12px] text-md font-medium shadow-xs"
            >
              Sign out
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
