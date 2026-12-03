import { describe, expect, it } from "vitest";

import { cashFlowSchema } from "./schemas";
import {
  bucketLabel,
  chartScale,
  compactNaira,
  greeting,
  longDate,
  percentOf,
  shortDate,
  toChartBars,
} from "./view";

describe("dashboard view helpers", () => {
  it("greets by Lagos time (UTC+1)", () => {
    expect(greeting(new Date("2026-12-03T06:00:00Z"))).toBe("Good Morning"); // 07:00
    expect(greeting(new Date("2026-12-03T12:30:00Z"))).toBe("Good Afternoon"); // 13:30
    expect(greeting(new Date("2026-12-03T16:30:00Z"))).toBe("Good Evening"); // 17:30
    expect(greeting(new Date("2026-12-03T02:00:00Z"))).toBe("Good Evening"); // 03:00
  });

  it("formats the hero date in Lagos", () => {
    expect(longDate(new Date("2025-12-24T23:30:00Z"))).toEqual({
      weekday: "Thursday",
      date: "December 25th, 2025",
    });
  });

  it("formats API dates and bucket labels", () => {
    expect(shortDate("2026-12-27")).toBe("Dec 27, 2026");
    expect(shortDate(null)).toBeNull();
    expect(shortDate("soon")).toBeNull();
    expect(bucketLabel("2026-04")).toBe("Apr 26");
    expect(bucketLabel("2026-04-05")).toBe("Apr 5");
  });

  it("turns live cash-flow buckets into bars and a symmetric scale", () => {
    const cashFlow = cashFlowSchema.parse({
      buckets: [
        {
          period: "2026-11",
          inflow: 85_000_000,
          toWallets: 17_000_000,
          toBeneficiaries: 10_000_000,
        },
        { period: "2026-12", inflow: 0, toWallets: 0, toBeneficiaries: 0, movedBack: 0 },
      ],
    });
    const bars = toChartBars(cashFlow);
    expect(bars[0]).toMatchObject({
      label: "Nov 26",
      wallets: 17_000_000,
      beneficiaries: 10_000_000,
    });
    const scale = chartScale(bars);
    expect(scale.max).toBeGreaterThanOrEqual(17_000_000);
    expect(scale.ticks).toHaveLength(3);
    expect(chartScale([]).max).toBe(6_500);
  });

  it("shortens axis amounts", () => {
    expect(compactNaira(6_500)).toBe("₦65");
    expect(compactNaira(-450_000)).toBe("-₦4.5k");
    expect(compactNaira(25_000_000)).toBe("₦250k");
    expect(compactNaira(120_000_000)).toBe("₦1.2m");
  });

  it("clamps percentages", () => {
    expect(percentOf(50, 200)).toBe(25);
    expect(percentOf(5, 0)).toBe(0);
    expect(percentOf(300, 200)).toBe(100);
  });
});
