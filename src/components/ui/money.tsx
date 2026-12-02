import { asKobo, formatKobo, type FormatKoboOptions } from "@/lib/money";
import { cn } from "@/lib/utils/cn";

export interface MoneyProps extends FormatKoboOptions {
  /** Integer kobo from the API (ADR-0004). */
  kobo: number;
  className?: string;
  /** Colour inflows/outflows (always paired with the +/− sign, never colour alone). */
  tone?: "auto" | "none";
}

/** Displays an amount. The only way UI code renders money. */
export function Money({
  kobo,
  decimals = "auto",
  signDisplay,
  tone = "none",
  className,
}: MoneyProps) {
  const value = asKobo(kobo);
  const toneClass =
    tone === "auto" && value !== 0
      ? value > 0
        ? "text-amount-credit"
        : "text-amount-debit"
      : undefined;
  return (
    <span className={cn("tabular-nums", toneClass, className)}>
      {formatKobo(value, { decimals, signDisplay })}
    </span>
  );
}
