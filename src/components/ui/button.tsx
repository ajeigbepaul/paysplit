import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";

import { cn } from "@/lib/utils/cn";

import { Spinner } from "./spinner";

/**
 * Figma "Component 1": Primary, Hover/Pressed, Inactive, Outline, Textlink × Large/Small.
 *
 * Contrast (ADR-0007, ADR-0013, FIGMA-GAPS G-14):
 * - primary keeps the Primary 500 fill with Figma's white label (2.63:1, a project-owner
 *   decision that knowingly misses AA); hover/pressed darken to 600 / 700.
 * - outline and link text use Primary 700 (6.36:1); destructive is white on
 *   the AA error shade (5.31:1).
 */
export const buttonVariants = cva(
  [
    "relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 font-medium whitespace-nowrap select-none",
    "transition-colors duration-150",
    "disabled:pointer-events-none aria-disabled:pointer-events-none",
    "[&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        primary: [
          // Figma "Primary": #33A7F5 fill, white label (owner decision, G-14). Figma's
          // "Hovered" keeps the same fill; a slight dim gives pointer feedback.
          // Figma "Inactive": Primary 50 fill with a Primary 500 label.
          "bg-brand text-on-brand",
          "hover:opacity-90 active:opacity-80",
          "disabled:not-data-loading:bg-primary-50 disabled:not-data-loading:text-brand aria-disabled:bg-primary-50 aria-disabled:text-brand",
        ],
        secondary: [
          // Figma "Outline": no border or fill, Primary 500 label and icon.
          "text-brand",
          "hover:bg-primary-50 active:bg-primary-100",
          "disabled:not-data-loading:opacity-50 aria-disabled:opacity-50",
        ],
        ghost: [
          "text-text hover:bg-ink-100 active:bg-ink-200",
          "disabled:not-data-loading:text-gray-700 aria-disabled:text-gray-700",
        ],
        link: [
          "h-auto px-0 text-text-link underline-offset-4 hover:underline",
          "disabled:not-data-loading:text-gray-700 aria-disabled:text-gray-700",
        ],
        destructive: [
          "bg-error-text text-white hover:bg-error-strong active:bg-error-strong",
          "disabled:not-data-loading:bg-gray-100 disabled:not-data-loading:text-gray-700 aria-disabled:bg-gray-100 aria-disabled:text-gray-700",
        ],
      },
      size: {
        lg: "h-input rounded-lg px-5 text-md",
        sm: "h-input-sm rounded-input px-3.5 text-sm",
        icon: "size-10 rounded-lg",
      },
      fullWidth: {
        true: "w-full",
      },
    },
    compoundVariants: [
      // Links are inline text, not boxes: no height or padding. `!` because the size's
      // `h-input*` utility comes later in the stylesheet and would otherwise win.
      // min-h-6 keeps the WCAG 2.5.8 24 px target.
      { variant: "link", size: ["lg", "sm"], className: "h-auto! min-h-6 px-0" },
    ],
    defaultVariants: { variant: "primary", size: "lg" },
  },
);

type ButtonVariant = NonNullable<VariantProps<typeof buttonVariants>["variant"]>;

export interface ButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    Omit<VariantProps<typeof buttonVariants>, "variant"> {
  /** `outline` is an alias for `secondary` (Figma calls it "Outline"). */
  variant?: ButtonVariant | "outline";
  /** Render the single child (e.g. a `<Link>`) with button styling instead of a `<button>`. */
  asChild?: boolean;
  /** Shows a spinner, sets `aria-busy` and disables the button. */
  loading?: boolean;
  /** Optional icon after the label (Figma's trailing arrow). */
  trailingIcon?: React.ReactNode;
  /** Optional icon before the label. */
  leadingIcon?: React.ReactNode;
  ref?: React.Ref<HTMLButtonElement>;
}

export function Button({
  className,
  variant = "primary",
  size,
  fullWidth,
  asChild = false,
  loading = false,
  disabled,
  trailingIcon,
  leadingIcon,
  type,
  children,
  ...props
}: ButtonProps) {
  const resolvedVariant: ButtonVariant = variant === "outline" ? "secondary" : variant;
  const classes = cn(buttonVariants({ variant: resolvedVariant, size, fullWidth }), className);

  if (asChild) {
    return (
      <Slot.Root className={classes} aria-disabled={disabled || undefined} {...props}>
        {children}
      </Slot.Root>
    );
  }

  return (
    <button
      type={type ?? "button"}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      data-loading={loading || undefined}
      {...props}
    >
      {loading ? <Spinner size={18} /> : leadingIcon}
      {children}
      {!loading && trailingIcon}
    </button>
  );
}
