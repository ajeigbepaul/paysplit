import { describe, expect, it } from "vitest";
import { lastFour, maskAccountNumber, maskIdNumber, maskTail } from "./mask";

describe("maskAccountNumber", () => {
  it("shows only the last four digits of a NUBAN", () => {
    expect(maskAccountNumber("0123452345")).toBe("******2345");
  });

  it("ignores spaces and dashes", () => {
    expect(maskAccountNumber("012 345 2345")).toBe("******2345");
    expect(maskAccountNumber("012-345-2345")).toBe("******2345");
  });

  it("returns an empty string for missing values", () => {
    expect(maskAccountNumber(null)).toBe("");
    expect(maskAccountNumber(undefined)).toBe("");
    expect(maskAccountNumber("")).toBe("");
  });

  it("masks short values completely", () => {
    expect(maskAccountNumber("1234")).toBe("****");
    expect(maskAccountNumber("12")).toBe("**");
  });
});

describe("maskIdNumber", () => {
  it("masks an 11-digit BVN or NIN", () => {
    expect(maskIdNumber("22345678901")).toBe("*******8901");
  });
});

describe("maskTail", () => {
  it("supports a custom number of visible characters", () => {
    expect(maskTail("22345678901", 2)).toBe("*********01");
    expect(maskTail("22345678901", 0)).toBe("***********");
  });
});

describe("lastFour", () => {
  it("renders a compact suffix", () => {
    expect(lastFour("0123452345")).toBe("•••• 2345");
    expect(lastFour("123")).toBe("••••");
    expect(lastFour(null)).toBe("");
  });
});
