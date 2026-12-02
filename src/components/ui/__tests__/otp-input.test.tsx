import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { OtpInput } from "../otp-input";

function boxes() {
  return screen.getAllByRole("textbox") as HTMLInputElement[];
}

function values() {
  return boxes().map((b) => b.value);
}

function Controlled({ onComplete }: { onComplete?: (v: string) => void }) {
  const [value, setValue] = useState("");
  return (
    <>
      <OtpInput
        label="Verification code"
        value={value}
        onChange={setValue}
        onComplete={onComplete}
      />
      <output data-testid="value">{value}</output>
    </>
  );
}

describe("OtpInput", () => {
  it("is one labelled group of six numeric boxes with one-time-code autofill on the first", () => {
    render(<OtpInput label="Verification code" />);
    expect(screen.getByRole("group", { name: "Verification code" })).toBeInTheDocument();
    const inputs = boxes();
    expect(inputs).toHaveLength(6);
    expect(inputs[0]).toHaveAttribute("autocomplete", "one-time-code");
    expect(inputs[1]).toHaveAttribute("autocomplete", "off");
    inputs.forEach((input, i) => {
      expect(input).toHaveAttribute("inputmode", "numeric");
      expect(input).toHaveAccessibleName(`Digit ${i + 1} of 6`);
    });
  });

  it("typing fills a box and moves focus forward; letters are ignored", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<Controlled onComplete={onComplete} />);
    await user.click(boxes()[0]!);
    await user.keyboard("12a3456");
    expect(values()).toEqual(["1", "2", "3", "4", "5", "6"]);
    expect(screen.getByTestId("value")).toHaveTextContent("123456");
    expect(onComplete).toHaveBeenCalledWith("123456");
    expect(boxes()[5]).toHaveFocus();
  });

  it("pasting a full code fills every box", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<Controlled onComplete={onComplete} />);
    await user.click(boxes()[2]!);
    await user.paste("98 76-54");
    expect(values()).toEqual(["9", "8", "7", "6", "5", "4"]);
    expect(onComplete).toHaveBeenCalledWith("987654");
    expect(boxes()[5]).toHaveFocus();
  });

  it("Backspace clears the current box, then steps back", async () => {
    const user = userEvent.setup();
    render(<Controlled />);
    await user.click(boxes()[0]!);
    await user.keyboard("123");
    expect(boxes()[3]).toHaveFocus();
    await user.keyboard("{Backspace}");
    // Box 4 was empty: focus moves back and clears box 3.
    expect(boxes()[2]).toHaveFocus();
    expect(values()).toEqual(["1", "2", "", "", "", ""]);
    await user.keyboard("{Backspace}");
    expect(boxes()[1]).toHaveFocus();
    expect(screen.getByTestId("value")).toHaveTextContent(/^1$/);
  });

  it("arrow keys, Home and End move between boxes", async () => {
    const user = userEvent.setup();
    render(<OtpInput label="Code" defaultValue="123456" />);
    await user.click(boxes()[2]!);
    await user.keyboard("{ArrowRight}");
    expect(boxes()[3]).toHaveFocus();
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(boxes()[1]).toHaveFocus();
    await user.keyboard("{End}");
    expect(boxes()[5]).toHaveFocus();
    await user.keyboard("{Home}");
    expect(boxes()[0]).toHaveFocus();
    // Arrow keys at the edges stay put.
    await user.keyboard("{ArrowLeft}");
    expect(boxes()[0]).toHaveFocus();
  });

  it("marks every box invalid when the field has an error", () => {
    render(<OtpInput label="Code" aria-invalid aria-describedby="otp-error" />);
    boxes().forEach((b) => expect(b).toHaveAttribute("aria-invalid", "true"));
    expect(screen.getByRole("group")).toHaveAttribute("aria-describedby", "otp-error");
  });

  it("submits the whole code under its name, not just the first digit", async () => {
    // Regression: `name` sat on the first box only, so forms received "1" instead of "123456".
    const user = userEvent.setup();
    render(
      <form data-testid="form">
        <OtpInput label="Code" name="code" />
      </form>,
    );

    await user.click(boxes()[0]!);
    await user.keyboard("123456");

    const data = new FormData(screen.getByTestId("form") as HTMLFormElement);
    expect(data.getAll("code")).toEqual(["123456"]);
    boxes().forEach((b) => expect(b).not.toHaveAttribute("name"));
  });
});
