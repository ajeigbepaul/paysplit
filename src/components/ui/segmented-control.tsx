"use client";

import { RadioGroup as RadioGroupPrimitive } from "radix-ui";

import { cn } from "@/lib/utils/cn";

export interface SegmentedOption {
  value: string;
  label: React.ReactNode;
  disabled?: boolean;
}

export interface SegmentedControlProps extends Omit<
  React.ComponentProps<typeof RadioGroupPrimitive.Root>,
  "children" | "orientation"
> {
  options: SegmentedOption[];
  size?: "md" | "sm";
}

/**
 * Pill toggle with exactly one active segment (Figma "Fixed / Percentage",
 * "BVN / NIN"). Built on RadioGroup so it can never be empty and reads as
 * "radio, 1 of 2, checked". Name it with `aria-label` or `aria-labelledby`.
 */
export function SegmentedControl({
  options,
  size = "md",
  className,
  ...props
}: SegmentedControlProps) {
  return (
    <RadioGroupPrimitive.Root
      orientation="horizontal"
      className={cn("inline-flex w-full rounded-lg bg-ink-100 p-1 sm:w-auto", className)}
      {...props}
    >
      {options.map((option) => (
        <RadioGroupPrimitive.Item
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          className={cn(
            "flex flex-1 cursor-pointer items-center justify-center rounded-md px-4 font-medium whitespace-nowrap text-text-muted transition-colors sm:flex-none",
            size === "md" ? "h-10 text-sm" : "h-8 text-xs",
            "hover:text-text",
            "data-[state=checked]:bg-surface-raised data-[state=checked]:font-semibold data-[state=checked]:text-text data-[state=checked]:shadow-sm",
            "disabled:cursor-not-allowed disabled:opacity-50",
          )}
        >
          {option.label}
        </RadioGroupPrimitive.Item>
      ))}
    </RadioGroupPrimitive.Root>
  );
}
