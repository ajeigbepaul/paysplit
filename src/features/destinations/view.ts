import { format, parseISO } from "date-fns";

/** Figma "Nov 25th" for the beneficiary's next split; null when unknown. */
export function nextSplitLabel(value: string | null | undefined): string | null {
  if (!value) return null;
  const parsed = parseISO(value);
  return Number.isNaN(parsed.getTime()) ? null : format(parsed, "MMM do");
}

/** Figma "Last Modified: Nov, 21 2025". */
export function lastModifiedLabel(value: string | null | undefined): string | null {
  if (!value) return null;
  const parsed = parseISO(value);
  return Number.isNaN(parsed.getTime()) ? null : format(parsed, "MMM, d yyyy");
}

/** "20%" or "₦500,000" for a linked rule. */
export function ruleValueLabel(rule: {
  displayValue?: string;
  method?: string;
  value?: number;
}): string {
  if (rule.displayValue) return rule.displayValue.replace(/\.00$/, "");
  if (rule.method === "percentage" && typeof rule.value === "number") return `${rule.value}%`;
  if (typeof rule.value === "number")
    return `₦${(rule.value / 100).toLocaleString("en-NG", { maximumFractionDigits: 2 })}`;
  return "—";
}
