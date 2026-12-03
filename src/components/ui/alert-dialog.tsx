"use client";

import { AlertDialog as AlertDialogPrimitive } from "radix-ui";

import { cn } from "@/lib/utils/cn";

import { topRightPlacement } from "./dialog";

import { buttonVariants } from "./button";

export const AlertDialog = AlertDialogPrimitive.Root;
export const AlertDialogTrigger = AlertDialogPrimitive.Trigger;

export interface AlertDialogContentProps extends React.ComponentProps<
  typeof AlertDialogPrimitive.Content
> {
  /** Iconsax icon shown in a tinted circle above the title (Figma sign-out modal). */
  icon?: React.ReactNode;
  tone?: "destructive" | "brand";
}

/**
 * Confirmation that needs an explicit answer (sign out, delete wallet / rule /
 * beneficiary; FIGMA-GAPS G-07). Esc or Cancel dismisses; clicking outside
 * does not. Initial focus goes to Cancel, the safe choice.
 */
export function AlertDialogContent({
  className,
  icon,
  tone = "destructive",
  placement = "center",
  inset = 0,
  style,
  children,
  ...props
}: AlertDialogContentProps & { placement?: "center" | "top-right"; inset?: number }) {
  return (
    <AlertDialogPrimitive.Portal>
      <AlertDialogPrimitive.Overlay className="fixed inset-0 z-50 bg-overlay backdrop-blur-[2px] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
      <AlertDialogPrimitive.Content
        className={cn(
          "fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-5 rounded-card bg-surface-raised p-6 text-center shadow-modal outline-none",
          "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
          "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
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
        {icon && (
          <span
            aria-hidden="true"
            className={cn(
              "flex size-14 items-center justify-center rounded-full",
              tone === "destructive"
                ? "bg-error-bg text-error-text"
                : "bg-primary-50 text-brand-strong",
            )}
          >
            {icon}
          </span>
        )}
        {children}
      </AlertDialogPrimitive.Content>
    </AlertDialogPrimitive.Portal>
  );
}

export function AlertDialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Title>) {
  return (
    <AlertDialogPrimitive.Title
      className={cn("text-xl font-semibold text-text", className)}
      {...props}
    />
  );
}

export function AlertDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Description>) {
  return (
    <AlertDialogPrimitive.Description
      className={cn("-mt-3 text-sm text-text-muted", className)}
      {...props}
    />
  );
}

export function AlertDialogFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("grid w-full grid-cols-1 gap-3 sm:grid-cols-2", className)} {...props} />
  );
}

export function AlertDialogCancel({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Cancel>) {
  return (
    <AlertDialogPrimitive.Cancel
      className={cn(buttonVariants({ variant: "secondary", size: "lg" }), className)}
      {...props}
    />
  );
}

export interface AlertDialogActionProps extends React.ComponentProps<
  typeof AlertDialogPrimitive.Action
> {
  tone?: "destructive" | "brand";
}

export function AlertDialogAction({
  className,
  tone = "destructive",
  ...props
}: AlertDialogActionProps) {
  return (
    <AlertDialogPrimitive.Action
      className={cn(
        buttonVariants({ variant: tone === "destructive" ? "destructive" : "primary", size: "lg" }),
        className,
      )}
      {...props}
    />
  );
}
