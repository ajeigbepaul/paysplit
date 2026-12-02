/**
 * Money is integer kobo end-to-end (ADR-0004). This is the only module that does
 * arithmetic on amounts. No floating-point maths touches a money value:
 * - Parsing is pure string work, combined with BigInt.
 * - Formatting hands `Intl.NumberFormat` an exact decimal string, never `kobo / 100`.
 * - Percentages become integer basis points before they meet an amount.
 */

declare const koboBrand: unique symbol;

/** An integer number of kobo (₦1 = 100 kobo). Signed: outflows can be negative. */
export type Kobo = number & { readonly [koboBrand]: "Kobo" };

export const KOBO_PER_NAIRA = 100;
export const ZERO_KOBO = 0 as Kobo;
/** Largest amount we can represent exactly (about ₦90 trillion). */
export const MAX_KOBO = Number.MAX_SAFE_INTEGER as Kobo;

export function isKobo(value: unknown): value is Kobo {
  return typeof value === "number" && Number.isSafeInteger(value);
}

/** Brands a number as kobo. Throws on anything that is not a safe integer. */
export function asKobo(value: number): Kobo {
  if (!isKobo(value)) {
    throw new RangeError(`Expected an integer number of kobo, received ${String(value)}`);
  }
  return value;
}

function fromBigInt(value: bigint): Kobo {
  if (value > BigInt(Number.MAX_SAFE_INTEGER) || value < BigInt(Number.MIN_SAFE_INTEGER)) {
    throw new RangeError("Amount exceeds the largest supported value");
  }
  return Number(value) as Kobo;
}

/** Adds amounts exactly. Throws if the total leaves the safe-integer range. */
export function sumKobo(values: Iterable<Kobo>): Kobo {
  let total = 0n;
  for (const value of values) total += BigInt(asKobo(value));
  return fromBigInt(total);
}

export function subtractKobo(a: Kobo, b: Kobo): Kobo {
  return fromBigInt(BigInt(asKobo(a)) - BigInt(asKobo(b)));
}

// ---------------------------------------------------------------------------
// Input: naira string → kobo
// ---------------------------------------------------------------------------

/** `₦`, the `NGN` code, thousands separators and any whitespace (incl. NBSP). */
const DECORATION = /[₦,\s]|NGN/gi;
const NAIRA_PATTERN = /^(\d*)(?:\.(\d{0,2}))?$/;

/**
 * Parses what a user typed in a naira field into kobo.
 *
 * Accepts `"850,000"`, `"₦850,000.50"`, `"1000."`, `".5"`. Rejects negatives, more than
 * two decimal places, non-numeric input and values above {@link MAX_KOBO}.
 * Returns `null` rather than throwing, so forms can show their own message.
 */
export function parseNairaToKobo(input: string): Kobo | null {
  const cleaned = input.replace(DECORATION, "");
  const match = NAIRA_PATTERN.exec(cleaned);
  if (!match) return null;

  const naira = match[1] ?? "";
  const fraction = match[2] ?? "";
  if (naira === "" && fraction === "") return null;

  const kobo = BigInt(naira || "0") * 100n + BigInt(fraction.padEnd(2, "0"));
  if (kobo > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  return Number(kobo) as Kobo;
}

/**
 * The exact decimal naira string for an amount, e.g. `85000050` → `"850000.50"`.
 * Used to prefill inputs and as the exact value handed to `Intl`.
 */
export function koboToNairaString(kobo: Kobo): string {
  const value = asKobo(kobo);
  const sign = value < 0 ? "-" : "";
  const digits = String(Math.abs(value)).padStart(3, "0");
  return `${sign}${digits.slice(0, -2)}.${digits.slice(-2)}`;
}

// ---------------------------------------------------------------------------
// Output: kobo → display string
// ---------------------------------------------------------------------------

export type FormatKoboOptions = {
  /**
   * - `"always"` (default): `₦850,000.00`
   * - `"auto"`: hides `.00` for whole-naira amounts (`₦850,000`), keeps real kobo (`₦850,000.50`)
   * - `"never"`: whole naira only, rounded half away from zero (`₦850,001`)
   */
  decimals?: "always" | "auto" | "never";
  /** `"exceptZero"` prefixes `+` on inflows; `"auto"` (default) only shows `-`. */
  signDisplay?: "auto" | "exceptZero" | "never";
};

const formatterCache = new Map<string, Intl.NumberFormat>();

function getFormatter(fractionDigits: 0 | 2, signDisplay: string): Intl.NumberFormat {
  const key = `${fractionDigits}|${signDisplay}`;
  let formatter = formatterCache.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
      signDisplay: signDisplay as Intl.NumberFormatOptions["signDisplay"],
    });
    formatterCache.set(key, formatter);
  }
  return formatter;
}

/** Formats kobo as naira, e.g. `85000000` → `₦850,000.00`. */
export function formatKobo(kobo: Kobo, options: FormatKoboOptions = {}): string {
  const { decimals = "always", signDisplay = "auto" } = options;
  const exact = koboToNairaString(kobo);
  const isWholeNaira = asKobo(kobo) % KOBO_PER_NAIRA === 0;
  const fractionDigits = decimals === "never" || (decimals === "auto" && isWholeNaira) ? 0 : 2;
  return getFormatter(fractionDigits, signDisplay).format(exact as Intl.StringNumericLiteral);
}

// ---------------------------------------------------------------------------
// Percentages (split rules with method "percentage")
// ---------------------------------------------------------------------------

const PERCENT_PATTERN = /^(\d{1,3})(?:\.(\d{1,2}))?$/;

/** Percent → integer basis points (hundredths of a percent), or `null` if invalid. */
function toBasisPoints(input: string): number | null {
  const match = PERCENT_PATTERN.exec(input);
  if (!match) return null;
  const whole = Number(match[1]);
  const fraction = Number((match[2] ?? "").padEnd(2, "0"));
  const basisPoints = whole * 100 + fraction;
  return basisPoints > 10_000 ? null : basisPoints;
}

/**
 * Parses a percentage between 0 and 100 with at most two decimal places.
 * Accepts `"12.5"`, `"12.5%"`, `" 20 "` or a number. The value stays a plain number:
 * it is only ever sent to the API as a rule `value`, never used as an amount.
 */
export function parsePercent(input: string | number): number | null {
  if (typeof input === "number" && !Number.isFinite(input)) return null;
  const cleaned = String(input).replace(/[%\s]/g, "");
  const basisPoints = toBasisPoints(cleaned);
  return basisPoints === null ? null : basisPoints / 100;
}

/** `floor(baseline × percent / 100)`, computed exactly with integer basis points. */
export function percentOfKobo(baseline: Kobo, percent: number): Kobo {
  const basisPoints = toBasisPoints(String(percent));
  if (basisPoints === null) {
    throw new RangeError(`Invalid percentage: ${String(percent)}`);
  }
  const base = asKobo(baseline);
  if (base < 0) throw new RangeError("The baseline cannot be negative");
  // BigInt division truncates, which is a floor for non-negative values.
  return fromBigInt((BigInt(base) * BigInt(basisPoints)) / 10_000n);
}

// ---------------------------------------------------------------------------
// Allocation preview (split-rule form only; never used for split-run amounts)
// ---------------------------------------------------------------------------

export type AllocationRuleInput = {
  /** `fixed`: `value` is kobo. `percentage`: `value` is a percent (≤2 dp). */
  method: "fixed" | "percentage";
  value: number;
};

export type ProjectedAllocation<R extends AllocationRuleInput> = {
  rule: R;
  amount: Kobo;
};

export type AllocationProjection<R extends AllocationRuleInput> = {
  baseline: Kobo;
  items: ProjectedAllocation<R>[];
  totalAllocated: Kobo;
  /** What is left of the baseline; never negative. */
  remainder: Kobo;
  /** How far the rules exceed the baseline; `0` when they fit. */
  overAllocatedBy: Kobo;
  isOverAllocated: boolean;
};

/**
 * Projects rules against a monthly baseline for the split-rule form preview and the
 * over-allocation warning (ADR-0004, API-FINDINGS A17).
 *
 * - Fixed values are added as-is.
 * - Percentages are rounded **down**, so a preview never exceeds the funds available.
 * - The caller decides which rules to include (e.g. only `active` ones).
 */
export function projectAllocation<R extends AllocationRuleInput>(
  rules: readonly R[],
  baselineKobo: Kobo,
): AllocationProjection<R> {
  const baseline = asKobo(baselineKobo);
  if (baseline < 0) throw new RangeError("The baseline cannot be negative");

  const items = rules.map((rule): ProjectedAllocation<R> => {
    if (rule.method === "fixed") {
      const amount = asKobo(rule.value);
      if (amount < 0) throw new RangeError("A fixed allocation cannot be negative");
      return { rule, amount };
    }
    return { rule, amount: percentOfKobo(baseline, rule.value) };
  });

  const totalAllocated = sumKobo(items.map((item) => item.amount));
  const difference = subtractKobo(baseline, totalAllocated);
  return {
    baseline,
    items,
    totalAllocated,
    remainder: difference > 0 ? difference : ZERO_KOBO,
    overAllocatedBy: difference < 0 ? asKobo(-difference) : ZERO_KOBO,
    isOverAllocated: difference < 0,
  };
}
