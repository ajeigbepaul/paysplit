import { Slot } from "radix-ui";

import { cn } from "@/lib/utils/cn";

export interface VisuallyHiddenProps extends React.HTMLAttributes<HTMLSpanElement> {
  asChild?: boolean;
}

/** Hidden on screen, still read by assistive technology (Tailwind `sr-only`). */
export function VisuallyHidden({ asChild, className, ...props }: VisuallyHiddenProps) {
  const Comp = asChild ? Slot.Root : "span";
  return <Comp className={cn("sr-only", className)} {...props} />;
}
