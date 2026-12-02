"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useState } from "react";

import { BrandMark } from "@/components/layout/brand-mark";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils/cn";

/**
 * Open state for a dialog that *is* a route (auth modals, welcome). Cache Components keeps
 * visited routes alive in a hidden <Activity>, but the Radix portal escapes that hiding, so
 * a stale modal would stay open under the next one. Close while hidden, reopen when shown
 * (Next docs: guides/preserving-ui-state).
 */
export function useRouteDialogOpen(): boolean {
  const [open, setOpen] = useState(true);
  useLayoutEffect(() => {
    // Activity re-runs this when the route is shown again (e.g. Back to /login); reopening
    // here is the point, not a render-derived value, so the rule does not apply.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(true);
    return () => setOpen(false);
  }, []);
  return open;
}

/**
 * The auth modal shell from the Figma Authentication frames: 540 wide, radius 20,
 * over the landing page with a 40% black glass overlay. Closing returns to `/`.
 *
 * Pass `title`/`description` for a fixed header, or omit them and render
 * `<AuthDialogHeader>` inside `children` when the header changes per step
 * (signup: details → "Please check your email").
 */
export function AuthDialog({
  title,
  description,
  children,
}: {
  title?: string;
  description?: React.ReactNode;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const open = useRouteDialogOpen();

  return (
    <Dialog open={open} onOpenChange={(next) => !next && router.replace("/")}>
      <DialogContent
        size="sm"
        hideClose
        overlayClassName="bg-overlay-landing backdrop-blur-md"
        className={cn(
          "gap-5 px-6 pt-6 pb-6 sm:max-w-[540px] sm:rounded-modal",
          // Figma auth fields and buttons are 60 high with a 12 radius (the app default is 48/8).
          "[&_.h-input]:h-15 [&_.rounded-input]:rounded-lg",
          // Figma auth labels have no asterisk: every field here is required, and each
          // input still carries `required`/`aria-required`.
          "[&_label>span[aria-hidden=true]]:hidden",
          // Figma auth checkbox is 16 px (app default 20); the whole label is the click target.
          "[&_button[role=checkbox]]:size-4",
        )}
      >
        {title && <AuthDialogHeader title={title} description={description} />}
        {children}
        <DialogClose
          aria-label="Close"
          className="absolute top-4 right-4 inline-flex size-11 cursor-pointer items-center justify-center rounded-input text-text-subtle transition-colors hover:bg-ink-100 hover:text-text"
        >
          {/* Figma "x-close": a plain 2 px X (Iconsax has no unframed close icon). */}
          <svg viewBox="0 0 24 24" className="size-6" fill="none" aria-hidden="true">
            <path
              d="M18 6 6 18M6 6l12 12"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}

/** Figma "_Modal header": 48 px mark, 24/28 medium title, 14/20 muted subtitle, all centred. */
export function AuthDialogHeader({
  title,
  description,
}: {
  title: string;
  description?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-4 px-8 text-center">
      <BrandMark size={48} tone="ink" />
      <div className="flex flex-col gap-1">
        <DialogTitle className="text-2xl leading-7 font-medium text-black">{title}</DialogTitle>
        {description ? (
          <DialogDescription className="text-sm text-text-muted">{description}</DialogDescription>
        ) : (
          <DialogDescription className="sr-only">{title}</DialogDescription>
        )}
      </div>
    </div>
  );
}

/**
 * Figma "_Modal actions": a full-width divider, then the primary action and the
 * footer link. Bleeds to the modal edges to match the frame.
 */
export function AuthDialogActions({
  children,
  divider = true,
}: {
  children: React.ReactNode;
  divider?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3",
        // Figma: 32 above the divider (form gap 16 + 16), 24 below it.
        divider && "-mx-6 mt-4 border-t border-border px-6 pt-6",
      )}
    >
      {children}
    </div>
  );
}

/** Footer line under the primary action ("Don’t have an account? Create One"). */
export function AuthDialogFooter({ children }: { children: React.ReactNode }) {
  return <p className="text-center text-md text-text-auth-footer">{children}</p>;
}
