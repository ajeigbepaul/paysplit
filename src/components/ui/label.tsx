"use client";

import { Label as LabelPrimitive } from "radix-ui";

import { cn } from "@/lib/utils/cn";

export interface LabelProps extends React.ComponentProps<typeof LabelPrimitive.Root> {
  /** Adds a visual asterisk; the input itself carries `required`/`aria-required`. */
  required?: boolean;
  /** Adds "(optional)" after the label text. */
  optional?: boolean;
}

/** Figma `Text sm/Medium`, Gray/700 (ink-700). */
export function Label({ className, required, optional, children, ...props }: LabelProps) {
  return (
    <LabelPrimitive.Root
      className={cn(
        "text-sm font-medium text-ink-700 peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
        className,
      )}
      {...props}
    >
      {children}
      {required && (
        <span aria-hidden="true" className="ml-0.5 text-error-text">
          *
        </span>
      )}
      {optional && <span className="ml-1 font-normal text-text-subtle">(optional)</span>}
    </LabelPrimitive.Root>
  );
}
