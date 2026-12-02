"use client";

import { CloseCircle, InfoCircle, TickCircle, Warning2 } from "iconsax-reactjs";
import { Toaster as SonnerToaster, toast } from "sonner";

import { Spinner } from "./spinner";

export { toast };

/**
 * App-wide toast region (sonner). Mounted once in the root layout.
 * Sonner renders an `aria-live` region; each type carries an icon plus text.
 */
export function Toaster() {
  return (
    <SonnerToaster
      position="top-right"
      closeButton
      duration={5000}
      containerAriaLabel="Notifications"
      icons={{
        success: <TickCircle size={20} variant="Bold" aria-hidden="true" />,
        error: <CloseCircle size={20} variant="Bold" aria-hidden="true" />,
        warning: <Warning2 size={20} variant="Bold" aria-hidden="true" />,
        info: <InfoCircle size={20} variant="Bold" aria-hidden="true" />,
        loading: <Spinner size={18} />,
      }}
      toastOptions={{
        closeButtonAriaLabel: "Dismiss notification",
        classNames: {
          toast:
            "!rounded-xl !border !border-border !bg-surface-raised !text-text !shadow-popover !font-sans !gap-3",
          title: "!text-sm !font-semibold",
          description: "!text-sm !text-text-muted",
          success: "[&_[data-icon]]:!text-success-text",
          error: "[&_[data-icon]]:!text-error-text",
          warning: "[&_[data-icon]]:!text-warning-text",
          info: "[&_[data-icon]]:!text-info-text",
          actionButton: "!bg-brand !text-on-brand !font-medium",
          cancelButton: "!bg-ink-100 !text-text",
          closeButton: "!border-border !bg-surface-raised !text-text-muted",
        },
      }}
    />
  );
}
