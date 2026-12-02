"use client";

import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { useId } from "react";

import { cn } from "@/lib/utils/cn";

export interface RadioCardOption {
  value: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Iconsax icon element, decorative. */
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface RadioCardGroupProps extends Omit<
  React.ComponentProps<typeof RadioGroupPrimitive.Root>,
  "children"
> {
  options: RadioCardOption[];
  /** Number of columns from `sm` up (cards stack on phones). */
  columns?: 1 | 2 | 3;
}

const columnClasses = { 1: "sm:grid-cols-1", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3" } as const;

/**
 * Figma radio-cards ("Move to Wallet / Send to Beneficiary", "Nigeria ID /
 * International ID"). A real radio group: arrow keys move, Space selects.
 * Name the group with `aria-labelledby` (FormField `group`) or `aria-label`.
 */
export function RadioCardGroup({ options, columns = 2, className, ...props }: RadioCardGroupProps) {
  const baseId = useId();
  return (
    <RadioGroupPrimitive.Root
      className={cn("grid grid-cols-1 gap-3", columnClasses[columns], className)}
      {...props}
    >
      {options.map((option) => {
        const titleId = `${baseId}-${option.value}-title`;
        const descriptionId = option.description ? `${baseId}-${option.value}-desc` : undefined;
        return (
          <RadioGroupPrimitive.Item
            key={option.value}
            value={option.value}
            disabled={option.disabled}
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            className={cn(
              // Figma radio card: padding 12, radius 14, #EAEAEA border; selected = 1 px black.
              "group relative flex cursor-pointer items-start gap-5 rounded-[14px] border border-radio-card-border bg-surface-raised p-3 text-left transition-colors",
              "hover:border-border-strong",
              "data-[state=checked]:border-black",
              "disabled:cursor-not-allowed disabled:opacity-60",
            )}
          >
            {option.icon && (
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-50 text-brand-strong group-data-[state=checked]:bg-white"
              >
                {option.icon}
              </span>
            )}
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span id={titleId} className="text-sm leading-[1.55] font-medium text-black">
                {option.title}
              </span>
              {option.description && (
                <span id={descriptionId} className="text-sm leading-[1.4] text-text-tertiary">
                  {option.description}
                </span>
              )}
            </span>
            {/* Radio dot: the selected state is shown by fill + border, not colour alone. */}
            <span
              aria-hidden="true"
              className="flex size-6 shrink-0 items-center justify-center rounded-full border-[1.5px] border-radio-ring bg-white group-data-[state=checked]:border-black"
            >
              <RadioGroupPrimitive.Indicator className="size-3 rounded-full bg-black" />
            </span>
          </RadioGroupPrimitive.Item>
        );
      })}
    </RadioGroupPrimitive.Root>
  );
}
