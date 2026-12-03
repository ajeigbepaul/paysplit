import { format, parseISO } from "date-fns";

import { formatKobo, type Kobo } from "@/lib/money";

import type { SplitRule } from "./schemas";

/** Figma "Method" column: "₦50,000" for fixed rules, "15%" for percentage rules. */
export function ruleMethodLabel(rule: Pick<SplitRule, "method" | "value">): string {
  return rule.method === "percentage"
    ? `${rule.value}%`
    : formatKobo(rule.value as Kobo, { decimals: "auto" });
}

/** Figma "Date Created": "Nov 21, 2025 | 12:00PM". */
export function ruleDateLabel(iso: string | undefined): string | null {
  if (!iso) return null;
  const date = parseISO(iso);
  if (Number.isNaN(date.getTime())) return null;
  return `${format(date, "MMM d, yyyy")} | ${format(date, "h:mma")}`;
}

/** Figma "Destination": "Mrs. Funke Adebayo (GTBank)" / "Emergency Fund (wallet)". */
export function ruleDestinationLabel(rule: Pick<SplitRule, "destination" | "destinationType">) {
  const dest = rule.destination;
  if (dest?.label) return dest.label;
  if (!dest?.name) return null;
  return rule.destinationType === "wallet" ? `${dest.name} (wallet)` : dest.name;
}

/**
 * Figma allocation-bar colours, in order, for segments the API sends without one
 * (beneficiaries have `color: null`).
 */
export const SEGMENT_COLORS = ["#33A7F5", "#33F5F1", "#121212", "#0C466D", "#0F3795"] as const;

/**
 * A segment's colour: the API's hex, else a Figma colour picked from the rule id, so a
 * rule keeps its colour when others are paused or deleted.
 */
export function segmentColor(color: string | null | undefined, key: string | number): string {
  if (typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color)) return color;
  const text = String(key);
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  return SEGMENT_COLORS[hash % SEGMENT_COLORS.length]!;
}
