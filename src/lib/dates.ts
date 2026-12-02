import { TZDate, tz } from "@date-fns/tz";
import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  format,
  getDaysInMonth,
  isValid,
  parseISO,
  startOfDay,
  startOfMonth,
  subMonths,
} from "date-fns";

/**
 * Every date the user sees, and every date we send to the API, is in Lagos time
 * (API-FINDINGS A20). Lagos is UTC+1 all year (no DST), but we never hard-code the
 * offset: the IANA zone does the work.
 */
export const LAGOS_TZ = "Africa/Lagos";
const inLagos = tz(LAGOS_TZ);

export type DateInput = Date | string | number;

/** `YYYY-MM-DD`, the format of every API date filter. */
export type ApiDate = string & { readonly __brand: "ApiDate" };

const API_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function toDate(input: DateInput): Date {
  const date = typeof input === "string" ? parseISO(input) : new Date(input);
  if (!isValid(date)) throw new RangeError(`Invalid date: ${String(input)}`);
  return date;
}

/** The same instant, viewed in Lagos time. */
export function toLagos(input: DateInput): TZDate {
  return new TZDate(toDate(input).getTime(), LAGOS_TZ);
}

/** Midnight today in Lagos. `now` is injectable for tests. */
export function todayInLagos(now: DateInput = Date.now()): TZDate {
  return startOfDay(toLagos(now), { in: inLagos });
}

// ---------------------------------------------------------------------------
// Display
// ---------------------------------------------------------------------------

export const DATE_FORMATS = {
  /** 2 Dec 2026 */
  date: "d MMM yyyy",
  /** 2 Dec 2026, 3:04 PM */
  dateTime: "d MMM yyyy, h:mm a",
  /** 3:04 PM */
  time: "h:mm a",
  /** December 2026 */
  monthYear: "MMMM yyyy",
} as const;

/** Formats an instant in Lagos time. Use {@link DATE_FORMATS} for consistency. */
export function formatDate(input: DateInput, pattern: string = DATE_FORMATS.date): string {
  return format(toDate(input), pattern, { in: inLagos });
}

export function formatDateTime(input: DateInput): string {
  return formatDate(input, DATE_FORMATS.dateTime);
}

// ---------------------------------------------------------------------------
// API dates
// ---------------------------------------------------------------------------

/** The Lagos calendar date of an instant, as `YYYY-MM-DD`. */
export function toApiDate(input: DateInput): ApiDate {
  return format(toDate(input), "yyyy-MM-dd", { in: inLagos }) as ApiDate;
}

export function isApiDate(value: string): value is ApiDate {
  const match = API_DATE_PATTERN.exec(value);
  if (!match) return false;
  const [, y, m, d] = match.map(Number) as [number, number, number, number];
  return m >= 1 && m <= 12 && d >= 1 && d <= getDaysInMonth(new Date(y, m - 1, 1));
}

/** `YYYY-MM-DD` → midnight of that day in Lagos. Throws on an invalid date. */
export function parseApiDate(value: string): TZDate {
  if (!isApiDate(value)) throw new RangeError(`Invalid API date: ${value}`);
  const [y, m, d] = value.split("-").map(Number) as [number, number, number];
  return new TZDate(y, m - 1, d, LAGOS_TZ);
}

// ---------------------------------------------------------------------------
// Payday (PRD FR-08)
// ---------------------------------------------------------------------------

/**
 * The day a salary is expected in a given month. `paydayDay` is 1–31; a day past the
 * end of a short month means its last day (31 → 30 Apr, 28/29 Feb).
 */
export function paydayInMonth(year: number, monthIndex: number, paydayDay: number): TZDate {
  if (!Number.isInteger(paydayDay) || paydayDay < 1 || paydayDay > 31) {
    throw new RangeError(`paydayDay must be an integer from 1 to 31, received ${paydayDay}`);
  }
  const firstOfMonth = new TZDate(year, monthIndex, 1, LAGOS_TZ);
  const day = Math.min(paydayDay, getDaysInMonth(firstOfMonth));
  return new TZDate(year, monthIndex, day, LAGOS_TZ);
}

/**
 * The next expected salary date (Lagos midnight). Today counts if today is payday.
 */
export function nextSalaryDate(paydayDay: number, now: DateInput = Date.now()): TZDate {
  const today = todayInLagos(now);
  const thisMonth = paydayInMonth(today.getFullYear(), today.getMonth(), paydayDay);
  if (differenceInCalendarDays(thisMonth, today, { in: inLagos }) >= 0) return thisMonth;
  const nextMonth = addMonths(startOfMonth(today, { in: inLagos }), 1, { in: inLagos });
  return paydayInMonth(nextMonth.getFullYear(), nextMonth.getMonth(), paydayDay);
}

/** Whole Lagos calendar days from today until `date` (0 = today, negative = past). */
export function daysUntil(date: DateInput, now: DateInput = Date.now()): number {
  return differenceInCalendarDays(toLagos(date), todayInLagos(now), { in: inLagos });
}

// ---------------------------------------------------------------------------
// Cash-flow chart (API-FINDINGS A20)
// ---------------------------------------------------------------------------

export type CashFlowGranularity = "daily" | "monthly";

/** The API switches to daily buckets for ranges up to 62 days. */
export const DAILY_BUCKET_MAX_DAYS = 62;

export type DateRange = { from: ApiDate; to: ApiDate };

/** The API's default window: the first day eight months ago through today (9 buckets). */
export function defaultCashFlowRange(now: DateInput = Date.now()): DateRange {
  const today = todayInLagos(now);
  const from = subMonths(startOfMonth(today, { in: inLagos }), 8, { in: inLagos });
  return { from: toApiDate(from), to: toApiDate(today) };
}

/**
 * The bucket size the API will use for a range. "Up to 62 days" is read as at most 62
 * days between `from` and `to` (the docs do not say whether the range is counted
 * inclusively), so prefer {@link inferGranularity} on real bucket keys when available.
 */
export function cashFlowGranularity(range: DateRange): CashFlowGranularity {
  const days = differenceInCalendarDays(parseApiDate(range.to), parseApiDate(range.from), {
    in: inLagos,
  });
  if (days < 0) throw new RangeError("`from` must not be after `to`");
  return days <= DAILY_BUCKET_MAX_DAYS ? "daily" : "monthly";
}

/** Infers the granularity from a bucket key: `YYYY-MM` is monthly, `YYYY-MM-DD` daily. */
export function inferGranularity(bucketKey: string): CashFlowGranularity {
  return /^\d{4}-\d{2}$/.test(bucketKey) ? "monthly" : "daily";
}

function bucketStart(bucketKey: string): TZDate {
  if (/^\d{4}-\d{2}$/.test(bucketKey)) return parseApiDate(`${bucketKey}-01`);
  if (isApiDate(bucketKey)) return parseApiDate(bucketKey);
  return toLagos(bucketKey);
}

/**
 * The x-axis label for a cash-flow bucket.
 * - Monthly: `Jan`, or `Jan 2026` when the series spans years.
 * - Daily: `5 Jan`.
 * Accepts `YYYY-MM`, `YYYY-MM-DD` or an ISO timestamp.
 */
export function cashFlowBucketLabel(
  bucketKey: string,
  granularity: CashFlowGranularity = inferGranularity(bucketKey),
  options: { withYear?: boolean } = {},
): string {
  const start = bucketStart(bucketKey);
  if (granularity === "monthly") return format(start, options.withYear ? "MMM yyyy" : "MMM");
  return format(start, options.withYear ? "d MMM yyyy" : "d MMM");
}

/** Every daily key in a range, inclusive; useful to fill gaps in a sparse series. */
export function eachApiDate(range: DateRange): ApiDate[] {
  const start = parseApiDate(range.from);
  const days = differenceInCalendarDays(parseApiDate(range.to), start, { in: inLagos });
  return Array.from({ length: Math.max(0, days + 1) }, (_, i) =>
    toApiDate(addDays(start, i, { in: inLagos })),
  );
}
