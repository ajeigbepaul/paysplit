import "./dom-polyfills";

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { Combobox, type ComboboxOption } from "../combobox";
import { FormField } from "../form-field";

const banks: ComboboxOption[] = [
  { value: "044", label: "Access Bank" },
  { value: "058", label: "Guaranty Trust Bank", keywords: "GTBank GTCO" },
  { value: "033", label: "United Bank for Africa", keywords: "UBA" },
  { value: "057", label: "Zenith Bank" },
];

function BankPicker({ onChange }: { onChange?: (v: string) => void }) {
  const [value, setValue] = useState<string | null>(null);
  return (
    <FormField label="Bank">
      <Combobox
        options={banks}
        value={value}
        onValueChange={(v) => {
          setValue(v);
          onChange?.(v);
        }}
        placeholder="Search banks"
      />
    </FormField>
  );
}

describe("Combobox", () => {
  it("filters as you type and selects with the keyboard", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<BankPicker onChange={onChange} />);

    const input = screen.getByRole("combobox", { name: "Bank" });
    expect(input).toHaveAttribute("aria-expanded", "false");

    await user.click(input);
    await user.keyboard("bank");
    expect(input).toHaveAttribute("aria-expanded", "true");
    const listbox = screen.getByRole("listbox");
    expect(input).toHaveAttribute("aria-controls", listbox.id);

    // "bank" matches Access Bank, Guaranty Trust Bank, United Bank for Africa, Zenith Bank.
    expect(screen.getAllByRole("option")).toHaveLength(4);
    const first = screen.getByRole("option", { name: "Access Bank" });
    expect(input).toHaveAttribute("aria-activedescendant", first.id);

    await user.keyboard("{ArrowDown}{ArrowDown}");
    const uba = screen.getByRole("option", { name: "United Bank for Africa" });
    expect(input).toHaveAttribute("aria-activedescendant", uba.id);

    await user.keyboard("{Enter}");
    expect(onChange).toHaveBeenCalledWith("033");
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(input).toHaveValue("United Bank for Africa");
    expect(input).toHaveFocus();
  });

  it("matches keywords and wraps with ArrowUp", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<BankPicker onChange={onChange} />);
    const input = screen.getByRole("combobox", { name: "Bank" });
    await user.click(input);
    await user.keyboard("gtco");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    await user.keyboard("{ArrowUp}{Enter}");
    expect(onChange).toHaveBeenCalledWith("058");
  });

  it("Escape closes without changing the value", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<BankPicker onChange={onChange} />);
    const input = screen.getByRole("combobox", { name: "Bank" });
    await user.click(input);
    await user.keyboard("zen{Escape}");
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(onChange).not.toHaveBeenCalled();
    expect(input).toHaveValue("");
  });

  it("says when nothing matches", async () => {
    const user = userEvent.setup();
    render(<BankPicker />);
    await user.click(screen.getByRole("combobox", { name: "Bank" }));
    await user.keyboard("xyz");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByText("No results found")).toBeInTheDocument();
  });
});
