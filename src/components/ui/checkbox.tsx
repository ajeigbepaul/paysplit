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
        "peer relative size-5 shrink-0 cursor-pointer rounded-xs border border-ink-500 bg-surface-raised shadow-xs",
        "after:absolute after:-inset-1 after:content-['']",
        "hover:border-brand-strong data-[state=checked]:border-brand-strong data-[state=checked]:bg-brand-strong data-[state=checked]:text-white",
        "data-[state=indeterminate]:border-brand-strong data-[state=indeterminate]:bg-brand-strong data-[state=indeterminate]:text-white",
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
