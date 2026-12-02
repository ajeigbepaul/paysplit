import { cn } from "@/lib/utils/cn";

/**
 * Shared "field box" look (Figma input: 48 px, radius 8, 1 px Gray/300 border,
 * 14 px horizontal padding, shadow xs). Used by Input, Textarea, Select and
 * the composite inputs so they line up.
 *
 * Focus (owner decision): no outline ring on inputs; the border turns Primary 500,
 * the same "active" blue as Figma's OTP boxes. Buttons and links keep the ring.
 */
export const fieldBoxClasses = cn(
  "w-full rounded-input border border-border-input bg-surface-raised text-md text-text shadow-xs",
  "transition-colors hover:border-border-strong",
  "outline-none focus:border-brand",
  "aria-[invalid=true]:border-error-text",
  "disabled:cursor-not-allowed disabled:bg-ink-50 disabled:text-text-subtle",
);

/** Same box when the focusable element is inside (adornments, composite inputs). */
export const fieldGroupClasses = cn(
  "flex w-full items-center rounded-input border border-border-input bg-surface-raised text-md text-text shadow-xs",
  "transition-colors hover:border-border-strong",
  "has-[[aria-invalid=true]]:border-error-text",
  "has-[:disabled]:cursor-not-allowed has-[:disabled]:bg-ink-50",
  "has-[:focus]:border-brand",
);

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /** Content before the value, e.g. a currency symbol or icon. Decorative unless it has its own label. */
  startAdornment?: React.ReactNode;
  /** Content after the value, e.g. a unit or a button. */
  endAdornment?: React.ReactNode;
  /** Classes for the `<input>` when adornments wrap it (otherwise use `className`). */
  inputClassName?: string;
  ref?: React.Ref<HTMLInputElement>;
}

export function Input({
  className,
  inputClassName,
  startAdornment,
  endAdornment,
  type = "text",
  ...props
}: InputProps) {
  if (!startAdornment && !endAdornment) {
    return (
      <input
        type={type}
        className={cn(fieldBoxClasses, "h-input px-3.5", className, inputClassName)}
        {...props}
      />
    );
  }

  return (
    <div className={cn(fieldGroupClasses, "h-input", className)}>
      {startAdornment && (
        <span className="flex shrink-0 items-center pl-3.5 text-text-muted">{startAdornment}</span>
      )}
      <input
        type={type}
        className={cn(
          "h-full min-w-0 flex-1 bg-transparent px-3.5 outline-none focus-visible:outline-none disabled:cursor-not-allowed disabled:text-text-subtle",
          startAdornment && "pl-2",
          endAdornment && "pr-2",
          inputClassName,
        )}
        {...props}
      />
      {endAdornment && (
        <span className="flex shrink-0 items-center pr-1.5 text-text-muted">{endAdornment}</span>
      )}
    </div>
  );
}
