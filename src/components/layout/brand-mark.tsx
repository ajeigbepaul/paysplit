import { Forbidden } from "iconsax-reactjs";

import { cn } from "@/lib/utils/cn";

/**
 * PaySplit logo mark. Figma uses the Iconsax "vuesax/bold/forbidden" icon:
 * Primary 500 in the landing top bar, black at 48 px on the auth modals.
 * Decorative: it always sits next to the "Paysplit" wordmark or a titled dialog.
 */
export function BrandMark({
  size = 30,
  tone = "brand",
  className,
}: {
  size?: number;
  tone?: "brand" | "ink";
  className?: string;
}) {
  return (
    <Forbidden
      size={size}
      variant="Bold"
      aria-hidden="true"
      className={cn("shrink-0", tone === "brand" ? "text-brand" : "text-black", className)}
      color="currentColor"
    />
  );
}
