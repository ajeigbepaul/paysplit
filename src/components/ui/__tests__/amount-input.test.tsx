import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";

import { AmountInput, formatNairaInput } from "../amount-input";

describe("formatNairaInput", () => {
  it.each([
    ["", ""],
    ["500000", "500,000"],
    ["1234567.5", "1,234,567.5"],
    ["1234.567", "1,234.56"],
    ["850,000", "850,000"],
    ["₦85,0000", "850,000"],
    ["007", "7"],
    [".5", "0.5"],
    ["12.", "12."],
    ["abc", ""],
  ])("%j → %j", (raw, expected) => {
    expect(formatNairaInput(raw)).toBe(expected);
  });

  it("adds an inline ₦ when asked", () => {
    expect(formatNairaInput("500000", { symbol: true })).toBe("₦500,000");
    expect(formatNairaInput("₦", { symbol: true })).toBe("");
  });
});

function Harness({ symbol }: { symbol?: "inline" }) {
  const [value, setValue] = useState("");
  return <AmountInput aria-label="Amount" symbol={symbol} value={value} onValueChange={setValue} />;
}

describe("AmountInput", () => {
  it("groups thousands as the user types", async () => {
    render(<Harness symbol="inline" />);
    const input = screen.getByRole("textbox", { name: "Amount" });
    await userEvent.type(input, "500000");
    expect(input).toHaveValue("₦500,000");
  });

  it("keeps the caret after the edited digit when commas move", async () => {
    render(<Harness />);
    const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Amount" });
    await userEvent.type(input, "50000");
    expect(input).toHaveValue("50,000");
    input.setSelectionRange(1, 1); // after the 5
    await userEvent.type(input, "1", { initialSelectionStart: 1, initialSelectionEnd: 1 });
    expect(input).toHaveValue("510,000");
    expect(input.selectionStart).toBe(2);
  });
});
