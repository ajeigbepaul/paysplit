import { TZDate } from "@date-fns/tz";
import { format, parseISO } from "date-fns";

import { cashFlowBucketKey, type CashFlow } from "./schemas";

/** Dates and greetings follow Lagos time, like every date in the API (A20). */
export const LAGOS = "Africa/Lagos";

/** "Good Morning" (05–11), "Good Afternoon" (12–16), "Good Evening" otherwise. */
export function greeting(now: Date): string {
  const hour = new TZDate(now, LAGOS).getHours();
  if (hour >= 5 && hour < 12) return "Good Morning";
  if (hour >= 12 && hour < 17) return "Good Afternoon";
  return "Good Evening";
}

/** Figma "Saturday, December 25th, 2025": weekday and the rest, split for styling. */
export function longDate(now: Date): { weekday: string; date: string } {
  const lagos = new TZDate(now, LAGOS);
  return { weekday: format(lagos, "EEEE"), date: format(lagos, "MMMM do, yyyy") };
}

/** "2026-12-27" → "Dec 27, 2026"; anything unreadable → null. */
export function shortDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const parsed = parseISO(value);
  return Number.isNaN(parsed.getTime()) ? null : format(parsed, "MMM d, yyyy");
}

/** "2026-04" → "Apr 26"; "2026-04-05" → "Apr 5". */
export function bucketLabel(period: string | undefined): string {
  if (!period) return "";
  if (/^\d{4}-\d{2}$/.test(period)) return format(parseISO(`${period}-01`), "MMM yy");
  const parsed = parseISO(period);
  return Number.isNaN(parsed.getTime()) ? period : format(parsed, "MMM d");
}

export type ChartBar = {
  key: string;
  label: string;
  /** Money into wallets (kobo), drawn above the zero line. */
  wallets: number;
  /** Money to beneficiaries (kobo), drawn below it. */
  beneficiaries: number;
  inflow: number;
};

/** Cash-flow buckets → bars: wallets above zero, beneficiaries below (Figma). */
export function toChartBars(cashFlow: CashFlow): ChartBar[] {
  return cashFlow.buckets.map((bucket, index) => {
    const key = cashFlowBucketKey(bucket) ?? String(index);
    return {
      key,
      label: bucketLabel(key),
      wallets: bucket.toWallets ?? 0,
      beneficiaries: bucket.toBeneficiaries ?? 0,
      inflow: bucket.inflow ?? bucket.salary ?? 0,
    };
  });
}

/**
 * A symmetric axis that fits the tallest bar on either side, rounded up to a
 * "nice" naira step. Returns the max in kobo and three ticks per side.
 */
export function chartScale(bars: ChartBar[]): { max: number; ticks: number[] } {
  const peak = Math.max(0, ...bars.map((b) => Math.max(b.wallets, b.beneficiaries)));
  if (peak === 0) return { max: 6_500, ticks: [6_500, 4_500, 2_500] };
  const naira = peak / 100;
  const magnitude = 10 ** Math.floor(Math.log10(naira));
  const step =
    [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s * 3 >= naira) ?? 10 * magnitude;
  const max = step * 3 * 100;
  return { max, ticks: [max, (max * 2) / 3, max / 3] };
}

/** Short naira for axis labels: ₦65, ₦4.5k, ₦1.2m. */
export function compactNaira(kobo: number): string {
  const naira = Math.abs(kobo) / 100;
  const sign = kobo < 0 ? "-" : "";
  const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, ""));
  if (naira >= 1_000_000) return `${sign}₦${fmt(naira / 1_000_000)}m`;
  if (naira >= 1_000) return `${sign}₦${fmt(naira / 1_000)}k`;
  return `${sign}₦${fmt(naira)}`;
}

/** Percent of `part` in `whole`, 0–100, or 0 when there is no baseline. */
export function percentOf(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return Math.min(100, Math.max(0, (part / whole) * 100));
}
