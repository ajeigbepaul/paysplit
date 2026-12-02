import { describe, expect, it } from "vitest";
import {
  cashFlowBucketLabel,
  cashFlowGranularity,
  daysUntil,
  defaultCashFlowRange,
  eachApiDate,
  formatDate,
  formatDateTime,
  inferGranularity,
  isApiDate,
  nextSalaryDate,
  parseApiDate,
  paydayInMonth,
  toApiDate,
  todayInLagos,
  type ApiDate,
} from "./dates";

const range = (from: string, to: string) => ({ from: from as ApiDate, to: to as ApiDate });

describe("Lagos display formatting", () => {
  it("formats an instant in Lagos time, not UTC or the host zone", () => {
    // 23:30 UTC on 31 Jan is 00:30 on 1 Feb in Lagos (UTC+1).
    expect(formatDate("2026-01-31T23:30:00Z")).toBe("1 Feb 2026");
    expect(formatDateTime("2026-01-31T23:30:00Z")).toBe("1 Feb 2026, 12:30 AM");
    expect(formatDate(Date.UTC(2026, 11, 2, 10, 0), "HH:mm")).toBe("11:00");
  });

  it("rejects invalid input", () => {
    expect(() => formatDate("not a date")).toThrow(RangeError);
  });
});

describe("API dates", () => {
  it("toApiDate uses the Lagos calendar day", () => {
    expect(toApiDate("2026-01-31T23:30:00Z")).toBe("2026-02-01");
    expect(toApiDate("2026-01-31T22:59:59Z")).toBe("2026-01-31");
    expect(toApiDate(new Date("2026-06-15T12:00:00+01:00"))).toBe("2026-06-15");
  });

  it("validates YYYY-MM-DD", () => {
    expect(isApiDate("2026-02-28")).toBe(true);
    expect(isApiDate("2028-02-29")).toBe(true);
    expect(isApiDate("2026-02-29")).toBe(false);
    expect(isApiDate("2026-13-01")).toBe(false);
    expect(isApiDate("2026-00-10")).toBe(false);
    expect(isApiDate("2026-1-01")).toBe(false);
    expect(isApiDate("2026-01-01T00:00")).toBe(false);
  });

  it("parseApiDate returns Lagos midnight", () => {
    expect(parseApiDate("2026-03-03").toISOString()).toBe("2026-03-03T00:00:00.000+01:00");
    expect(() => parseApiDate("2026-02-30")).toThrow(RangeError);
  });

  it("todayInLagos rolls over at Lagos midnight", () => {
    expect(toApiDate(todayInLagos("2026-12-01T23:15:00Z"))).toBe("2026-12-02");
  });
});

describe("payday and next salary date (FR-08)", () => {
  it.each([
    [2026, 0, 31, "2026-01-31"],
    [2026, 1, 31, "2026-02-28"],
    [2028, 1, 31, "2028-02-29"],
    [2026, 3, 31, "2026-04-30"],
    [2026, 1, 30, "2026-02-28"],
    [2026, 1, 15, "2026-02-15"],
    [2026, 11, 1, "2026-12-01"],
  ])("year %i month %i day %i → %s", (year, month, day, expected) => {
    expect(toApiDate(paydayInMonth(year, month, day))).toBe(expected);
  });

  it.each([0, 32, 1.5, Number.NaN])("rejects paydayDay %s", (day) => {
    expect(() => paydayInMonth(2026, 0, day)).toThrow(RangeError);
  });

  it("returns this month's payday when it is still ahead", () => {
    expect(toApiDate(nextSalaryDate(25, "2026-12-02T10:00:00Z"))).toBe("2026-12-25");
  });

  it("counts today as the next payday", () => {
    expect(toApiDate(nextSalaryDate(2, "2026-12-02T10:00:00Z"))).toBe("2026-12-02");
  });

  it("moves to next month once payday has passed, rolling the year", () => {
    expect(toApiDate(nextSalaryDate(1, "2026-12-02T10:00:00Z"))).toBe("2027-01-01");
  });

  it("clamps day 31 in short months", () => {
    expect(toApiDate(nextSalaryDate(31, "2026-02-10T10:00:00Z"))).toBe("2026-02-28");
    // 22:30 UTC on 31 Jan is still 31 Jan in Lagos: payday is today.
    expect(toApiDate(nextSalaryDate(31, "2026-01-31T22:30:00Z"))).toBe("2026-01-31");
    // 23:30 UTC is already 1 Feb in Lagos: the next payday is the last day of February.
    expect(toApiDate(nextSalaryDate(31, "2026-01-31T23:30:00Z"))).toBe("2026-02-28");
    expect(toApiDate(nextSalaryDate(30, "2026-03-31T10:00:00Z"))).toBe("2026-04-30");
  });

  it("uses the Lagos day, not UTC, near midnight", () => {
    // 23:30 UTC on the 14th is already the 15th in Lagos.
    expect(toApiDate(nextSalaryDate(14, "2026-05-14T23:30:00Z"))).toBe("2026-06-14");
  });

  it("daysUntil counts Lagos calendar days", () => {
    const now = "2026-12-02T10:00:00Z";
    expect(daysUntil("2026-12-02T22:00:00Z", now)).toBe(0);
    expect(daysUntil("2026-12-25T00:00:00+01:00", now)).toBe(23);
    expect(daysUntil("2026-11-30T12:00:00Z", now)).toBe(-2);
  });
});

describe("cash-flow buckets (A20)", () => {
  it("defaults to the first day eight months ago through today", () => {
    expect(defaultCashFlowRange("2026-12-02T10:00:00Z")).toEqual({
      from: "2026-04-01",
      to: "2026-12-02",
    });
    expect(defaultCashFlowRange("2026-03-15T10:00:00Z")).toEqual({
      from: "2025-07-01",
      to: "2026-03-15",
    });
  });

  it("uses daily buckets up to 62 days and monthly beyond", () => {
    expect(cashFlowGranularity(range("2026-01-01", "2026-01-01"))).toBe("daily");
    expect(cashFlowGranularity(range("2026-01-01", "2026-03-04"))).toBe("daily");
    expect(cashFlowGranularity(range("2026-01-01", "2026-03-05"))).toBe("monthly");
    expect(cashFlowGranularity(defaultCashFlowRange("2026-12-02T10:00:00Z"))).toBe("monthly");
  });

  it("rejects an inverted range", () => {
    expect(() => cashFlowGranularity(range("2026-02-01", "2026-01-01"))).toThrow(RangeError);
  });

  it("infers granularity from bucket keys", () => {
    expect(inferGranularity("2026-04")).toBe("monthly");
    expect(inferGranularity("2026-04-05")).toBe("daily");
  });

  it("labels buckets for both granularities", () => {
    expect(cashFlowBucketLabel("2026-04")).toBe("Apr");
    expect(cashFlowBucketLabel("2026-04", "monthly", { withYear: true })).toBe("Apr 2026");
    expect(cashFlowBucketLabel("2026-04-05")).toBe("5 Apr");
    expect(cashFlowBucketLabel("2026-04-05", "daily", { withYear: true })).toBe("5 Apr 2026");
    expect(cashFlowBucketLabel("2026-04-30T23:30:00Z", "daily")).toBe("1 May");
    expect(cashFlowBucketLabel("2026-04-01", "monthly")).toBe("Apr");
  });

  it("lists every day in a range", () => {
    expect(eachApiDate(range("2026-02-27", "2026-03-02"))).toEqual([
      "2026-02-27",
      "2026-02-28",
      "2026-03-01",
      "2026-03-02",
    ]);
    expect(eachApiDate(range("2026-03-02", "2026-03-01"))).toEqual([]);
  });
});
