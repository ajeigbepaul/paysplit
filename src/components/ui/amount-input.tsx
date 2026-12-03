"use client";

import { useLayoutEffect, useRef } from "react";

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

/**
 * Formats a typed naira amount as the user types: `500000` → `500,000`,
 * `1234.5` → `1,234.5`. Keeps at most two decimal places and an in-progress
 * trailing `.`. With `symbol`, a non-empty value starts with `₦` (Figma
 * "₦850,000"). The result still goes through `parseNairaToKobo` (ADR-0004).
 */
export function formatNairaInput(raw: string, { symbol = false } = {}): string {
  const cleaned = sanitizeDecimalInput(raw, { allowComma: false });
  if (!cleaned) return "";
  const dot = cleaned.indexOf(".");
  const whole = (dot === -1 ? cleaned : cleaned.slice(0, dot)).replace(/^0+(?=\d)/, "");
  const fraction = dot === -1 ? null : cleaned.slice(dot + 1, dot + 3);
  const grouped = (whole || (fraction !== null ? "0" : "")).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const text = fraction === null ? grouped : `${grouped}.${fraction}`;
  return symbol ? `₦${text}` : text;
}

/** How many digits (and the decimal point) come before `caret` in `text`. */
function significantBefore(text: string, caret: number) {
  return text.slice(0, caret).replace(/[^\d.]/g, "").length;
}

/** The caret position in `text` after `count` digits/decimal points. */
function caretAfter(text: string, count: number) {
  if (count === 0) return text.search(/[\d.]/) === -1 ? text.length : text.search(/[\d.]/);
  let seen = 0;
  for (let i = 0; i < text.length; i++) {
    if (/[\d.]/.test(text[i] ?? "")) seen++;
    if (seen === count) return i + 1;
  }
  return text.length;
}

interface DecimalInputProps extends Omit<InputProps, "type" | "onChange" | "value"> {
  value?: string;
  /** Called with the sanitised string. */
  onValueChange?: (value: string) => void;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
}

export interface AmountInputProps extends DecimalInputProps {
  /**
   * `adornment` (default): a decorative `₦` before the field.
   * `inline`: the `₦` is part of the value, as in Figma's setup forms ("₦850,000").
   */
  symbol?: "adornment" | "inline";
}

/**
 * Naira amount (Figma "Monthly salary", "Target amount"), grouped with commas as
 * the user types (`500000` → `500,000`) with the caret kept in place. Decimal
 * keypad on mobile, tabular figures. With the adornment, include the currency in
 * the label (e.g. "Amount (₦)").
 */
export function AmountInput({
  value,
  onValueChange,
  onChange,
  symbol = "adornment",
  className,
  inputClassName,
  ...props
}: AmountInputProps) {
  const ref = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);

  // Put the caret back after the same digit once commas have been added or removed.
  useLayoutEffect(() => {
    const input = ref.current;
    if (input && caret.current !== null && document.activeElement === input) {
      const position = caretAfter(input.value, caret.current);
      input.setSelectionRange(position, position);
    }
    caret.current = null;
  }, [value]);

  const inline = symbol === "inline";
  return (
    <Input
      {...props}
      ref={ref}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      value={value}
      onChange={(e) => {
        const raw = e.target.value;
        caret.current = significantBefore(raw, e.target.selectionStart ?? raw.length);
        onValueChange?.(formatNairaInput(raw, { symbol: inline }));
        onChange?.(e);
      }}
      className={cn(inline && "tabular-nums", className)}
      inputClassName={cn("tabular-nums", inputClassName)}
      startAdornment={
        inline ? undefined : (
          <span aria-hidden="true" className="font-medium text-text">
            ₦
          </span>
        )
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
