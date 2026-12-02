"use client";

import { InfoCircle } from "iconsax-reactjs";
import { cloneElement, useId } from "react";

import { cn } from "@/lib/utils/cn";

import { Label } from "./label";

interface ControlProps {
  id?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-required"?: boolean | "true" | "false";
}

export interface FormFieldProps {
  label: React.ReactNode;
  /** Helper text under the control. Linked with `aria-describedby`. */
  description?: React.ReactNode;
  /** Error message. Sets `aria-invalid` and is linked with `aria-describedby`. */
  error?: React.ReactNode;
  /** Visual asterisk plus `aria-required` on the control. */
  required?: boolean;
  optional?: boolean;
  /** Id for the control. Generated when omitted. */
  id?: string;
  /**
   * For controls that are a group of inputs (OTP boxes, radio cards, segmented
   * controls): the label is not a `<label for>` but names the group through
   * `aria-labelledby`.
   */
  group?: boolean;
  /** Visually hide the label (it stays the accessible name). */
  hideLabel?: boolean;
  className?: string;
  /** Exactly one control element. It receives the id and ARIA wiring. */
  children: React.ReactElement<ControlProps>;
}

/**
 * Label + control + description + error, wired for assistive technology:
 * `id`/`htmlFor`, `aria-describedby` (description and error), `aria-invalid`
 * and `aria-required` are merged onto the child control.
 */
export function FormField({
  label,
  description,
  error,
  required,
  optional,
  id: idProp,
  group = false,
  hideLabel = false,
  className,
  children,
}: FormFieldProps) {
  const autoId = useId();
  const id = idProp ?? children.props.id ?? `field-${autoId}`;
  const labelId = `${id}-label`;
  const descriptionId = description ? `${id}-description` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  // Keep any ids the control already points at (e.g. a password checklist).
  const describedBy =
    [children.props["aria-describedby"], descriptionId, errorId].filter(Boolean).join(" ") ||
    undefined;
  const invalid = Boolean(error);

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {group ? (
        <div
          id={labelId}
          className={cn("text-sm font-medium text-ink-700", hideLabel && "sr-only")}
        >
          {label}
          {required && (
            <span aria-hidden="true" className="ml-0.5 text-error-text">
              *
            </span>
          )}
        </div>
      ) : (
        <Label
          id={labelId}
          htmlFor={id}
          required={required}
          optional={optional}
          className={cn(hideLabel && "sr-only")}
        >
          {label}
        </Label>
      )}

      {cloneElement(children, {
        id,
        "aria-labelledby": group ? labelId : children.props["aria-labelledby"],
        "aria-describedby": describedBy,
        "aria-invalid": invalid || children.props["aria-invalid"] || undefined,
        "aria-required": required || children.props["aria-required"] || undefined,
      })}

      {description && (
        <p id={descriptionId} className="text-sm text-text-subtle">
          {description}
        </p>
      )}
      {error && (
        <p id={errorId} className="flex items-start gap-1.5 text-sm text-error-text">
          <InfoCircle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
