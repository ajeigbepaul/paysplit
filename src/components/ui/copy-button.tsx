"use client";

import { Copy, TickCircle } from "iconsax-reactjs";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils/cn";

import { buttonVariants } from "./button";
import { toast } from "./toaster";

export interface CopyButtonProps {
  /** Text placed on the clipboard (e.g. the salary account number). */
  value: string;
  /** Accessible name, e.g. "Copy account number". */
  label: string;
  /** Message after copying (toast and live region). */
  copiedMessage?: string;
  /** Show the label as visible text instead of an icon-only button. */
  showLabel?: boolean;
  className?: string;
}

/**
 * Copies a value, confirms with a toast, and announces "Copied" through its
 * own polite live region (so it works even if toasts are dismissed).
 */
export function CopyButton({
  value,
  label,
  copiedMessage = "Copied to clipboard",
  showLabel = false,
  className,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(copiedMessage);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy. Select the text and copy it manually.");
    }
  };

  const IconComponent = copied ? TickCircle : Copy;

  return (
    <>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={showLabel ? undefined : label}
        className={cn(
          showLabel
            ? buttonVariants({ variant: "secondary", size: "sm" })
            : "inline-flex size-9 cursor-pointer items-center justify-center rounded-md text-brand-strong transition-colors hover:bg-primary-50",
          className,
        )}
      >
        <IconComponent
          size={18}
          variant={copied ? "Bold" : "Linear"}
          aria-hidden="true"
          className={cn(copied && "text-success-text")}
        />
        {showLabel && (copied ? "Copied" : label)}
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {copied ? "Copied" : ""}
      </span>
    </>
  );
}
