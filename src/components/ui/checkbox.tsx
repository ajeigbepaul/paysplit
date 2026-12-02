"use client";

import { Checkbox as CheckboxPrimitive } from "radix-ui";

import { cn } from "@/lib/utils/cn";

export type CheckboxProps = React.ComponentProps<typeof CheckboxPrimitive.Root>;

/**
 * 20 px box with a 28 px hit area (WCAG 2.5.8). Pair it with a `<Label htmlFor>`
 * (e.g. "Remember for 30 days").
 */
export function Checkbox({ className, ...props }: CheckboxProps) {
  return (
    <CheckboxPrimitive.Root
      className={cn(
        // Figma "_Checkbox base": white, 1 px Gray/300 #D0D5DD, radius 4 (owner decision: Figma over 1.4.11, G-14).
        "peer relative size-5 shrink-0 cursor-pointer rounded-xs border border-border-input bg-surface-raised shadow-xs",
        "after:absolute after:-inset-1 after:content-['']",
        "hover:border-brand data-[state=checked]:border-brand data-[state=checked]:bg-brand data-[state=checked]:text-white",
        "data-[state=indeterminate]:border-brand data-[state=indeterminate]:bg-brand data-[state=indeterminate]:text-white",
        "aria-[invalid=true]:border-error-text",
        "disabled:cursor-not-allowed disabled:bg-ink-50 disabled:opacity-60",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="flex items-center justify-center">
        {props.checked === "indeterminate" ? (
          <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
            <path d="M2.5 6h7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        ) : (
          <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
            <path
              d="M2 6.2 4.6 8.8 10 3.4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}
