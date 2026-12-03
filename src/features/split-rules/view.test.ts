import { describe, expect, it } from "vitest";

import {
  ruleDateLabel,
  ruleDestinationLabel,
  ruleMethodLabel,
  SEGMENT_COLORS,
  segmentColor,
} from "./view";

describe("split-rule view helpers", () => {
  it("labels fixed rules in naira and percentage rules with %", () => {
    expect(ruleMethodLabel({ method: "fixed", value: 5_000_000 })).toBe("₦50,000");
    expect(ruleMethodLabel({ method: "percentage", value: 15 })).toBe("15%");
    expect(ruleMethodLabel({ method: "percentage", value: 12.5 })).toBe("12.5%");
  });

  it("formats the created date as Figma does", () => {
    expect(ruleDateLabel("2025-11-21T12:00:00")).toBe("Nov 21, 2025 | 12:00PM");
    expect(ruleDateLabel(undefined)).toBeNull();
    expect(ruleDateLabel("not a date")).toBeNull();
  });

  it("prefers the API's destination label, else adds (wallet)", () => {
    expect(
      ruleDestinationLabel({
        destinationType: "beneficiary",
        destination: { name: "Funke", label: "Funke (GTBank)" },
      }),
    ).toBe("Funke (GTBank)");
    expect(
      ruleDestinationLabel({ destinationType: "wallet", destination: { name: "Emergency Fund" } }),
    ).toBe("Emergency Fund (wallet)");
    expect(ruleDestinationLabel({ destinationType: "wallet", destination: null })).toBeNull();
  });

  it("uses the API colour, else a stable Figma colour per rule", () => {
    expect(segmentColor("#8B3DF5", "a")).toBe("#8B3DF5");
    const picked = segmentColor(null, "rule-1");
    expect(SEGMENT_COLORS).toContain(picked);
    expect(segmentColor(undefined, "rule-1")).toBe(picked);
    expect(segmentColor("purple", "rule-1")).toBe(picked);
  });
});
