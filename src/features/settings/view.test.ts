import { describe, expect, it } from "vitest";

import { ordinal } from "./view";

describe("ordinal", () => {
  it("labels paydays as Figma does", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 28, 31].map(ordinal)).toEqual([
      "1st",
      "2nd",
      "3rd",
      "4th",
      "11th",
      "12th",
      "13th",
      "21st",
      "22nd",
      "23rd",
      "28th",
      "31st",
    ]);
  });
});
