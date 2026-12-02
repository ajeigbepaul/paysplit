import { cn } from "@/lib/utils/cn";

export interface SpinnerProps extends React.SVGAttributes<SVGSVGElement> {
  /** Pixel size of the spinner. */
  size?: number;
  /**
   * Accessible label. Omit when the spinner sits inside something that already
   * announces the busy state (e.g. a button with `aria-busy`).
   */
  label?: string;
}

/** Indeterminate loading indicator. Decorative unless `label` is given. */
export function Spinner({ size = 20, label, className, ...props }: SpinnerProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("shrink-0 animate-spin", className)}
      {...props}
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
