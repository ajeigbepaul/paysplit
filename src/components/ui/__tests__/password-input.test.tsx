import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { FormField } from "../form-field";
import { PasswordInput, PasswordRequirements } from "../password-input";

describe("PasswordRequirements", () => {
  it("states each rule as met or not met in text, not colour alone", () => {
    render(<PasswordRequirements value="abcdefgh1" />);
    const list = screen.getByRole("list", { name: "Password requirements" });
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(5);

    const byText = (text: string) => items.find((li) => li.textContent?.startsWith(text))!;
    expect(byText("At least 8 characters")).toHaveTextContent("(met)");
    expect(byText("One lowercase letter")).toHaveTextContent("(met)");
    expect(byText("One number")).toHaveTextContent("(met)");
    expect(byText("One uppercase letter")).toHaveTextContent("(not met)");
    expect(byText("One special character")).toHaveTextContent("(not met)");
  });

  it("accepts custom rules", () => {
    render(
      <PasswordRequirements
        value="pass"
        rules={[{ id: "len", label: "At least 4 characters", test: (v) => v.length >= 4 }]}
      />,
    );
    expect(screen.getByRole("listitem")).toHaveTextContent("At least 4 characters (met)");
  });
});

describe("PasswordInput", () => {
  it("toggles visibility with an accessible button", async () => {
    const user = userEvent.setup();
    render(
      <FormField label="Password">
        <PasswordInput />
      </FormField>,
    );
    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("type", "password");

    const toggle = screen.getByRole("button", { name: "Show password" });
    expect(toggle).toHaveAttribute("aria-controls", input.id);
    await user.click(toggle);
    expect(input).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Hide password" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});
