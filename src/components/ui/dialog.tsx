"use client";

import { CloseCircle } from "iconsax-reactjs";
import { Dialog as DialogPrimitive } from "radix-ui";

import { cn } from "@/lib/utils/cn";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;
export const DialogPortal = DialogPrimitive.Portal;

export function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      className={cn(
        "fixed inset-0 z-50 bg-overlay backdrop-blur-[2px]",
        "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0",
        className,
      )}
      {...props}
    />
  );
}

export interface DialogContentProps extends React.ComponentProps<typeof DialogPrimitive.Content> {
  /** Hide the top-right close button (e.g. a blocking step). Esc still closes unless prevented. */
  hideClose?: boolean;
  size?: "sm" | "md" | "lg";
  /** Extra classes for the backdrop, e.g. the auth modals' darker glass overlay. */
  overlayClassName?: string;
  /**
   * `center` (default), or `top-right`: pinned to the viewport's top-right corner from
   * `sm` up, as the Figma dashboard and transaction modals are drawn.
   */
  placement?: "center" | "top-right";
  /** Gap from the top and right edges for `top-right`, in px (Figma: 0, 28 or 38). */
  inset?: number;
}

/** Shared by Dialog and AlertDialog: the Figma corner placement from `sm` up. */
export const topRightPlacement = cn(
  "sm:top-[var(--dialog-inset)] sm:right-[var(--dialog-inset)] sm:bottom-auto sm:left-auto sm:translate-x-0 sm:translate-y-0",
  "sm:max-h-[calc(100dvh-2*var(--dialog-inset))]",
  "sm:data-[state=closed]:zoom-out-100 sm:data-[state=closed]:slide-out-to-right-4 sm:data-[state=open]:zoom-in-100 sm:data-[state=open]:slide-in-from-right-4",
);

const sizes = { sm: "sm:max-w-md", md: "sm:max-w-lg", lg: "sm:max-w-2xl" } as const;

/**
 * Centred modal from `sm` up; below `sm` it is a full-height bottom sheet
 * (FIGMA-GAPS G-13). Radix traps focus, restores it on close and closes on Esc.
 */
export function DialogContent({
  className,
  children,
  hideClose = false,
  size = "md",
  overlayClassName,
  placement = "center",
  inset = 0,
  style,
  ...props
}: DialogContentProps) {
  return (
    <DialogPortal>
      <DialogOverlay className={overlayClassName} />
      <DialogPrimitive.Content
        className={cn(
          "fixed z-50 flex flex-col gap-5 overflow-y-auto bg-surface-raised p-6 text-text shadow-modal outline-none",
          // Mobile: full-height sheet sliding up from the bottom.
          "inset-x-0 bottom-0 h-dvh max-h-dvh rounded-none",
          "data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom",
          // sm+: centred card.
          "sm:inset-auto sm:top-1/2 sm:left-1/2 sm:h-auto sm:max-h-[calc(100dvh-4rem)] sm:w-full sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-card",
          "sm:data-[state=open]:fade-in-0 sm:data-[state=open]:slide-in-from-bottom-0 sm:data-[state=open]:zoom-in-95",
          "sm:data-[state=closed]:fade-out-0 sm:data-[state=closed]:slide-out-to-bottom-0 sm:data-[state=closed]:zoom-out-95",
          sizes[size],
          placement === "top-right" && topRightPlacement,
          className,
        )}
        style={
          placement === "top-right"
            ? ({ ...style, "--dialog-inset": `${inset}px` } as React.CSSProperties)
            : style
        }
        {...props}
      >
        {children}
        {!hideClose && (
          <DialogPrimitive.Close
            aria-label="Close"
            className="absolute top-4 right-4 inline-flex size-10 cursor-pointer items-center justify-center rounded-full text-text-muted transition-colors hover:bg-ink-100 hover:text-text"
          >
            <CloseCircle size={24} aria-hidden="true" />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

export function DialogHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col gap-1 pr-10", className)} {...props} />;
}

export function DialogFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "mt-auto flex flex-col-reverse gap-3 pt-2 sm:mt-0 sm:flex-row sm:justify-end",
        className,
      )}
      {...props}
    />
  );
}

export function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      className={cn("text-xl font-semibold text-text", className)}
      {...props}
    />
  );
}

/** Figma modal subtitle (DM Sans → Inter, 14/20, Gray/600 → ink-600). */
export function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description className={cn("text-sm text-text-muted", className)} {...props} />
  );
}
