"use client";

import { CloseCircle, Eye, EyeSlash, TickCircle } from "iconsax-reactjs";
import { useId, useState } from "react";

import { cn } from "@/lib/utils/cn";

import { Input, type InputProps } from "./input";

export type PasswordInputProps = Omit<InputProps, "type" | "endAdornment">;

/** Password field with a show/hide toggle (Figma login modal). */
export function PasswordInput({ id: idProp, autoComplete, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const autoId = useId();
  const id = idProp ?? `password-${autoId}`;

  return (
    <Input
      {...props}
      id={id}
      type={visible ? "text" : "password"}
      autoComplete={autoComplete ?? "current-password"}
      spellCheck={false}
      endAdornment={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-controls={id}
          aria-pressed={visible}
          disabled={props.disabled}
          className="inline-flex size-9 cursor-pointer items-center justify-center rounded-md text-text-muted hover:bg-ink-100 hover:text-text disabled:cursor-not-allowed"
        >
          {visible ? (
            <EyeSlash size={20} aria-hidden="true" />
          ) : (
            <Eye size={20} aria-hidden="true" />
          )}
        </button>
      }
    />
  );
}

export interface PasswordRule {
  id: string;
  /** Requirement text shown to the user, e.g. "At least 8 characters". */
  label: string;
  test: (value: string) => boolean;
}

/** PRD FR-01 password policy. Callers can pass their own list. */
export const defaultPasswordRules: PasswordRule[] = [
  { id: "length", label: "At least 8 characters", test: (v) => v.length >= 8 },
  { id: "upper", label: "One uppercase letter", test: (v) => /[A-Z]/.test(v) },
  { id: "lower", label: "One lowercase letter", test: (v) => /[a-z]/.test(v) },
  { id: "number", label: "One number", test: (v) => /\d/.test(v) },
  { id: "symbol", label: "One special character", test: (v) => /[^A-Za-z0-9]/.test(v) },
];

export interface PasswordRequirementsProps {
  value: string;
  rules?: PasswordRule[];
  /** Give it an id and reference it from the password input's `aria-describedby`. */
  id?: string;
  /** Accessible name for the list (default "Password requirements"). */
  label?: string;
  className?: string;
}

/**
 * Live checklist of password rules. Each rule shows an icon *and* a text
 * state ("met"/"not met") so it never relies on colour alone (WCAG 1.4.1).
 */
export function PasswordRequirements({
  value,
  rules = defaultPasswordRules,
  id,
  label = "Password requirements",
  className,
}: PasswordRequirementsProps) {
  return (
    <ul id={id} aria-label={label} className={cn("grid gap-1.5", className)}>
      {rules.map((rule) => {
        const met = rule.test(value);
        return (
          <li
            key={rule.id}
            data-met={met}
            className={cn(
              "flex items-center gap-2 text-sm",
              met ? "text-success-text" : "text-text-muted",
            )}
          >
            {met ? (
              <TickCircle size={16} variant="Bold" aria-hidden="true" className="shrink-0" />
            ) : (
              <CloseCircle size={16} aria-hidden="true" className="shrink-0" />
            )}
            <span>
              {rule.label}
              <span className="sr-only">{met ? " (met)" : " (not met)"}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
