"use client";

import { useCallback, useId, useRef, useState } from "react";

import { cn } from "@/lib/utils/cn";

export interface OtpInputProps {
  /** Number of digits. The API uses 6. */
  length?: number;
  /** Controlled value (digits only). */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Fired once every box is filled. */
  onComplete?: (value: string) => void;
  /**
   * Visible group label. Omit when a FormField (`group`) or a heading already
   * names the group via `aria-labelledby`.
   */
  label?: React.ReactNode;
  id?: string;
  name?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  className?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-required"?: boolean | "true" | "false";
}

const onlyDigits = (s: string) => s.replace(/\D/g, "");

/**
 * Six single-digit boxes that behave as one field (Figma "Please check your
 * email"). Typing advances, Backspace goes back, arrows/Home/End move, and a
 * pasted or autofilled code (`autocomplete="one-time-code"`) fills every box.
 */
export function OtpInput({
  length = 6,
  value: valueProp,
  defaultValue = "",
  onChange,
  onComplete,
  label,
  id: idProp,
  name,
  disabled,
  autoFocus,
  className,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  "aria-required": ariaRequired,
}: OtpInputProps) {
  const autoId = useId();
  const id = idProp ?? `otp-${autoId}`;
  const labelId = `${id}-group-label`;
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const [internal, setInternal] = useState(onlyDigits(defaultValue).slice(0, length));
  const value = valueProp !== undefined ? onlyDigits(valueProp).slice(0, length) : internal;
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");
  const invalid = ariaInvalid === true || ariaInvalid === "true";

  const focusBox = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(length - 1, index));
      const el = inputs.current[clamped];
      el?.focus();
      el?.select();
    },
    [length],
  );

  // The code is one contiguous string, like a single text field: clearing a
  // middle box closes the gap, and typing past the end writes at the end.
  const commit = (next: string[]) => {
    const joined = next.join("");
    if (valueProp === undefined) setInternal(joined);
    onChange?.(joined);
    if (joined.length === length) onComplete?.(joined);
  };

  /** Write `chars` starting at box `start`; returns the index after the last write. */
  const fillFrom = (start: number, chars: string) => {
    const next = [...digits];
    let i = start;
    for (const ch of chars) {
      if (i >= length) break;
      next[i] = ch;
      i += 1;
    }
    commit(next);
    return i;
  };

  const handleChange = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const typed = onlyDigits(e.target.value);
    if (typed.length === 0) {
      const next = [...digits];
      next[index] = "";
      commit(next);
      return;
    }
    const previous = digits[index] ?? "";
    // One new digit typed into a filled box: keep the digit that is new.
    const chars =
      typed.length === 2 && previous && typed.includes(previous)
        ? typed.replace(previous, "") || previous
        : typed;
    const after = fillFrom(Math.min(index, value.length), chars);
    focusBox(after >= length ? length - 1 : after);
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    switch (e.key) {
      case "Backspace": {
        e.preventDefault();
        const next = [...digits];
        if (next[index]) {
          next[index] = "";
          commit(next);
        } else if (index > 0) {
          next[index - 1] = "";
          commit(next);
          focusBox(index - 1);
        }
        break;
      }
      case "Delete": {
        e.preventDefault();
        const next = [...digits];
        next[index] = "";
        commit(next);
        break;
      }
      case "ArrowLeft":
        e.preventDefault();
        focusBox(index - 1);
        break;
      case "ArrowRight":
        e.preventDefault();
        focusBox(index + 1);
        break;
      case "Home":
        e.preventDefault();
        focusBox(0);
        break;
      case "End":
        e.preventDefault();
        focusBox(length - 1);
        break;
      default:
        break;
    }
  };

  const handlePaste = (index: number, e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = onlyDigits(e.clipboardData.getData("text"));
    e.preventDefault();
    if (!pasted) return;
    // A full code always fills from the first box, wherever the caret was.
    const start = pasted.length >= length ? 0 : Math.min(index, value.length);
    const after = fillFrom(start, pasted.slice(0, length));
    focusBox(after >= length ? length - 1 : after);
  };

  const labelledBy = [label ? labelId : undefined, ariaLabelledBy].filter(Boolean).join(" ");

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label && (
        <div id={labelId} className="text-sm font-medium text-ink-700">
          {label}
        </div>
      )}
      <div
        role="group"
        aria-labelledby={labelledBy || undefined}
        aria-describedby={ariaDescribedBy}
        className="flex gap-2 sm:gap-3"
      >
        {digits.map((digit, i) => (
          <input
            key={i}
            ref={(el) => {
              inputs.current[i] = el;
            }}
            id={i === 0 ? id : `${id}-${i}`}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            // The first box accepts a full autofilled code; the rest take one digit.
            maxLength={i === 0 ? length : 1}
            aria-label={`Digit ${i + 1} of ${length}`}
            aria-invalid={invalid || undefined}
            aria-required={ariaRequired}
            disabled={disabled}
            // eslint-disable-next-line jsx-a11y/no-autofocus -- opt-in, used when the OTP modal opens
            autoFocus={autoFocus && i === 0}
            value={digit}
            onChange={(e) => handleChange(i, e)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onPaste={(e) => handlePaste(i, e)}
            onFocus={(e) => e.currentTarget.select()}
            className={cn(
              "size-12 rounded-input border border-border-input bg-surface-raised text-center text-xl font-semibold text-text tabular-nums shadow-xs sm:size-14",
              "transition-colors outline-none hover:border-border-strong focus:border-brand",
              "aria-[invalid=true]:border-error-text",
              "disabled:cursor-not-allowed disabled:bg-ink-50",
              digit && "border-brand",
            )}
          />
        ))}
      </div>
      {/* The boxes are display-only; the form submits the whole code under `name`. */}
      {name && <input type="hidden" name={name} value={value} />}
    </div>
  );
}
