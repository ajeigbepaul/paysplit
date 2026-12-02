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
      // Figma "Tab / Outline Menu": #F9F9F9 track, padding 3, radius 14.
      className={cn("inline-flex w-full rounded-[14px] bg-tab-track p-[3px] sm:w-auto", className)}
      {...props}
    >
      {options.map((option) => (
        <RadioGroupPrimitive.Item
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          className={cn(
            // Inactive: #888888 text, no fill. Active: 5% black fill, 1 px white border, black text.
            "flex flex-1 cursor-pointer items-center justify-center rounded-[12px] border border-transparent px-3 whitespace-nowrap text-text-tertiary transition-colors sm:flex-none",
            size === "md" ? "h-[37px] text-sm leading-[1.5]" : "h-8 text-xs",
            "hover:text-black",
            "data-[state=checked]:border-white data-[state=checked]:bg-tab-active data-[state=checked]:font-medium data-[state=checked]:text-black",
            "disabled:cursor-not-allowed disabled:opacity-50",
          )}
        >
          {option.label}
        </RadioGroupPrimitive.Item>
      ))}
    </RadioGroupPrimitive.Root>
  );
}
