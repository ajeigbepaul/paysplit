"use client";

import { cn } from "@/lib/utils/cn";

import { Input, type InputProps } from "./input";

/**
 * Keeps only characters that can appear in a typed decimal amount. This is
 * input hygiene, not money parsing: converting to kobo is `lib/money`'s job
 * (ADR-0004), so the value stays a string here.
 */
export function sanitizeDecimalInput(raw: string, { allowComma = true } = {}): string {
  const allowed = allowComma ? /[^\d.,]/g : /[^\d.]/g;
  const cleaned = raw.replace(allowed, "");
  const firstDot = cleaned.indexOf(".");
  if (firstDot === -1) return cleaned;
  // At most one decimal point.
  return cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, "");
}

interface DecimalInputProps extends Omit<InputProps, "type" | "onChange" | "value"> {
  value?: string;
  /** Called with the sanitised string. */
  onValueChange?: (value: string) => void;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
}

export type AmountInputProps = DecimalInputProps;

/**
 * Naira amount (Figma "Monthly salary", "Target amount"). `₦` prefix,
 * decimal keypad on mobile, tabular figures. Include the currency in the
 * label (e.g. "Amount (₦)") — the prefix is decorative.
 */
export function AmountInput({
  value,
  onValueChange,
  onChange,
  className,
  inputClassName,
  ...props
}: AmountInputProps) {
  return (
    <Input
      {...props}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      value={value}
      onChange={(e) => {
        const next = sanitizeDecimalInput(e.target.value);
        onValueChange?.(next);
        onChange?.(e);
      }}
      className={className}
      inputClassName={cn("tabular-nums", inputClassName)}
      startAdornment={
        <span aria-hidden="true" className="font-medium text-text">
          ₦
        </span>
      }
    />
  );
}

export type PercentInputProps = DecimalInputProps;

/** Percentage value for split rules. Range checks belong to the form schema. */
export function PercentInput({
  value,
  onValueChange,
  onChange,
  className,
  inputClassName,
  ...props
}: PercentInputProps) {
  return (
    <Input
      {...props}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      value={value}
      onChange={(e) => {
        const next = sanitizeDecimalInput(e.target.value, { allowComma: false });
        onValueChange?.(next);
        onChange?.(e);
      }}
      className={className}
      inputClassName={cn("tabular-nums", inputClassName)}
      endAdornment={
        <span aria-hidden="true" className="pr-2 font-medium text-text">
          %
        </span>
      }
    />
  );
}
