import { describe, expect, it } from "vitest";
import {
  MAX_KOBO,
  ZERO_KOBO,
  asKobo,
  formatKobo,
  isKobo,
  koboToNairaString,
  parseNairaToKobo,
  parsePercent,
  percentOfKobo,
  projectAllocation,
  subtractKobo,
  sumKobo,
  type Kobo,
} from "./money";

const k = (value: number) => asKobo(value);

describe("isKobo / asKobo", () => {
  it("accepts safe integers, including negatives and zero", () => {
    expect(isKobo(0)).toBe(true);
    expect(isKobo(-500)).toBe(true);
    expect(isKobo(Number.MAX_SAFE_INTEGER)).toBe(true);
    expect(asKobo(85_000_000)).toBe(85_000_000);
  });

  it.each([0.5, Number.NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, "100", null])(
    "rejects %s",
    (value) => {
      expect(isKobo(value)).toBe(false);
    },
  );

  it("throws a RangeError for non-integers", () => {
    expect(() => asKobo(10.5)).toThrow(RangeError);
  });
});

describe("parseNairaToKobo", () => {
  it.each([
    ["0", 0],
    ["1", 100],
    ["1000", 100_000],
    ["1,000", 100_000],
    ["850,000", 85_000_000],
    ["₦850,000", 85_000_000],
    ["₦ 850,000.50", 85_000_050],
    ["NGN 1,250.75", 125_075],
    ["1000.5", 100_050],
    ["1000.05", 100_005],
    ["1000.", 100_000],
    [".5", 50],
    ["0.01", 1],
    ["  42  ", 4_200],
    ["1 000", 100_000],
    ["007", 700],
    ["90071992547409.91", Number.MAX_SAFE_INTEGER],
  ])("parses %j as %i kobo", (input, expected) => {
    expect(parseNairaToKobo(input)).toBe(expected);
  });

  it.each([
    "",
    " ",
    ".",
    "₦",
    "-5",
    "-0.50",
    "+5",
    "1000.555",
    "1.2.3",
    "abc",
    "12a",
    "1e3",
    "Infinity",
    "NaN",
    "90071992547409.92",
    "99999999999999999999",
  ])("rejects %j", (input) => {
    expect(parseNairaToKobo(input)).toBeNull();
  });

  it("never loses precision on the classic float trap", () => {
    // parseFloat("0.29") * 100 === 28.999999999999996
    expect(parseNairaToKobo("0.29")).toBe(29);
    expect(parseNairaToKobo("1.15")).toBe(115);
    expect(parseNairaToKobo("4.35")).toBe(435);
  });
});

describe("koboToNairaString", () => {
  it.each([
    [0, "0.00"],
    [5, "0.05"],
    [50, "0.50"],
    [100, "1.00"],
    [85_000_050, "850000.50"],
    [-123_450, "-1234.50"],
    [-7, "-0.07"],
    [Number.MAX_SAFE_INTEGER, "90071992547409.91"],
  ])("%i → %s", (kobo, expected) => {
    expect(koboToNairaString(k(kobo))).toBe(expected);
  });

  it("round-trips with parseNairaToKobo", () => {
    for (const kobo of [0, 1, 99, 100, 12_345, 85_000_050, Number.MAX_SAFE_INTEGER]) {
      expect(parseNairaToKobo(koboToNairaString(k(kobo)))).toBe(kobo);
    }
  });
});

describe("formatKobo", () => {
  it("formats as NGN with two decimals by default", () => {
    expect(formatKobo(k(85_000_000))).toBe("₦850,000.00");
    expect(formatKobo(k(85_000_050))).toBe("₦850,000.50");
    expect(formatKobo(k(1))).toBe("₦0.01");
    expect(formatKobo(ZERO_KOBO)).toBe("₦0.00");
  });

  it("shows a minus sign for negative amounts", () => {
    expect(formatKobo(k(-123_450))).toBe("-₦1,234.50");
  });

  it("can prefix + on inflows", () => {
    expect(formatKobo(k(1_230), { signDisplay: "exceptZero" })).toBe("+₦12.30");
    expect(formatKobo(k(-1_230), { signDisplay: "exceptZero" })).toBe("-₦12.30");
    expect(formatKobo(ZERO_KOBO, { signDisplay: "exceptZero" })).toBe("₦0.00");
    expect(formatKobo(k(-1_230), { signDisplay: "never" })).toBe("₦12.30");
  });

  it("hides .00 only for whole-naira amounts with decimals: auto", () => {
    expect(formatKobo(k(85_000_000), { decimals: "auto" })).toBe("₦850,000");
    expect(formatKobo(k(85_000_050), { decimals: "auto" })).toBe("₦850,000.50");
  });

  it("rounds to whole naira with decimals: never", () => {
    expect(formatKobo(k(85_000_000), { decimals: "never" })).toBe("₦850,000");
    expect(formatKobo(k(85_000_049), { decimals: "never" })).toBe("₦850,000");
    expect(formatKobo(k(85_000_050), { decimals: "never" })).toBe("₦850,001");
  });

  it("formats the largest safe amount exactly", () => {
    expect(formatKobo(MAX_KOBO)).toBe("₦90,071,992,547,409.91");
  });

  it("reuses cached formatters across calls", () => {
    const first = formatKobo(k(100), { decimals: "auto" });
    const second = formatKobo(k(100), { decimals: "auto" });
    expect(first).toBe(second);
  });

  it("refuses a non-integer amount", () => {
    expect(() => formatKobo(10.5 as Kobo)).toThrow(RangeError);
  });
});

describe("sumKobo / subtractKobo", () => {
  it("adds and subtracts exactly", () => {
    expect(sumKobo([k(1), k(2), k(3)])).toBe(6);
    expect(sumKobo([])).toBe(0);
    expect(subtractKobo(k(100), k(250))).toBe(-150);
  });

  it("throws when the result leaves the safe range", () => {
    expect(() => sumKobo([MAX_KOBO, k(1)])).toThrow(RangeError);
    expect(() => subtractKobo(k(Number.MIN_SAFE_INTEGER), k(1))).toThrow(RangeError);
  });
});

describe("parsePercent", () => {
  it.each([
    ["0", 0],
    ["20", 20],
    ["12.5", 12.5],
    ["12.50", 12.5],
    ["33.33", 33.33],
    ["100", 100],
    ["100.00", 100],
    [" 15 %", 15],
    [7.25, 7.25],
    [100, 100],
  ])("parses %j as %d", (input, expected) => {
    expect(parsePercent(input)).toBe(expected);
  });

  it.each(["", ".", "-1", "100.01", "101", "12.345", "abc", "1e2", Number.NaN, Infinity, -5])(
    "rejects %j",
    (input) => {
      expect(parsePercent(input)).toBeNull();
    },
  );
});

describe("percentOfKobo", () => {
  it("floors to the kobo", () => {
    expect(percentOfKobo(k(85_000_000), 20)).toBe(17_000_000);
    expect(percentOfKobo(k(85_000_000), 12.5)).toBe(10_625_000);
    // 1/3 of 100 kobo is 33.33…; never round up.
    expect(percentOfKobo(k(100), 33.33)).toBe(33);
    expect(percentOfKobo(k(99), 50)).toBe(49);
    expect(percentOfKobo(k(1), 99.99)).toBe(0);
  });

  it("avoids float error for awkward percentages", () => {
    // In floats, 85,000,000 × 4.35 / 100 is 3,697,499.9999… → a naive floor loses a kobo.
    expect(Math.floor((85_000_000 * 4.35) / 100)).toBe(3_697_499);
    expect(percentOfKobo(k(85_000_000), 4.35)).toBe(3_697_500);
    expect(percentOfKobo(k(100_000), 0.29)).toBe(290);
  });

  it("stays exact for very large baselines", () => {
    expect(percentOfKobo(MAX_KOBO, 100)).toBe(Number.MAX_SAFE_INTEGER);
    expect(percentOfKobo(MAX_KOBO, 50)).toBe(Math.floor(Number.MAX_SAFE_INTEGER / 2));
  });

  it("rejects invalid input", () => {
    expect(() => percentOfKobo(k(100), 100.5)).toThrow(RangeError);
    expect(() => percentOfKobo(k(100), -1)).toThrow(RangeError);
    expect(() => percentOfKobo(k(100), 0.001)).toThrow(RangeError);
    expect(() => percentOfKobo(k(-100), 10)).toThrow(RangeError);
  });
});

describe("projectAllocation", () => {
  const salary = k(85_000_000);

  it("adds fixed rules as-is and floors percentages", () => {
    const rules = [
      { id: "rent", method: "fixed" as const, value: 30_000_000 },
      { id: "savings", method: "percentage" as const, value: 20 },
      { id: "fun", method: "percentage" as const, value: 33.33 },
    ];
    const result = projectAllocation(rules, salary);

    expect(result.items.map((item) => [item.rule.id, item.amount])).toEqual([
      ["rent", 30_000_000],
      ["savings", 17_000_000],
      ["fun", 28_330_500],
    ]);
    expect(result.baseline).toBe(salary);
    expect(result.totalAllocated).toBe(75_330_500);
    expect(result.remainder).toBe(9_669_500);
    expect(result.overAllocatedBy).toBe(0);
    expect(result.isOverAllocated).toBe(false);
  });

  it("reports exact allocation as fully used, not over", () => {
    const result = projectAllocation(
      [
        { method: "percentage", value: 60 },
        { method: "percentage", value: 40 },
      ],
      salary,
    );
    expect(result.totalAllocated).toBe(salary);
    expect(result.remainder).toBe(0);
    expect(result.isOverAllocated).toBe(false);
  });

  it("flags over-allocation and by how much", () => {
    const result = projectAllocation(
      [
        { method: "fixed", value: 80_000_000 },
        { method: "percentage", value: 10 },
      ],
      salary,
    );
    expect(result.totalAllocated).toBe(88_500_000);
    expect(result.remainder).toBe(0);
    expect(result.overAllocatedBy).toBe(3_500_000);
    expect(result.isOverAllocated).toBe(true);
  });

  it("handles no rules and a zero baseline", () => {
    expect(projectAllocation([], salary)).toMatchObject({
      totalAllocated: 0,
      remainder: salary,
      isOverAllocated: false,
    });
    expect(projectAllocation([{ method: "percentage", value: 50 }], ZERO_KOBO)).toMatchObject({
      totalAllocated: 0,
      remainder: 0,
      isOverAllocated: false,
    });
    expect(projectAllocation([{ method: "fixed", value: 1 }], ZERO_KOBO)).toMatchObject({
      overAllocatedBy: 1,
      isOverAllocated: true,
    });
  });

  it("rejects invalid rules and baselines", () => {
    expect(() => projectAllocation([{ method: "fixed", value: 10.5 }], salary)).toThrow(RangeError);
    expect(() => projectAllocation([{ method: "fixed", value: -1 }], salary)).toThrow(RangeError);
    expect(() => projectAllocation([{ method: "percentage", value: 120 }], salary)).toThrow(
      RangeError,
    );
    expect(() => projectAllocation([], k(-1))).toThrow(RangeError);
  });
});
