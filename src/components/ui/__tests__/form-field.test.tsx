import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { FormField } from "../form-field";
import { Input } from "../input";
import { OtpInput } from "../otp-input";

describe("FormField", () => {
  it("labels the control and links the description", () => {
    render(
      <FormField label="Email address" description="We'll send a code to this address.">
        <Input type="email" />
      </FormField>,
    );
    const input = screen.getByRole("textbox", { name: "Email address" });
    expect(input).toHaveAccessibleDescription("We'll send a code to this address.");
    expect(input).not.toHaveAttribute("aria-invalid");
  });

  it("sets aria-invalid and describes the control with description and error", () => {
    render(
      <FormField
        label="Email address"
        description="Use your work email."
        error="Enter a valid email address"
        required
      >
        <Input type="email" />
      </FormField>,
    );
    const input = screen.getByRole("textbox", { name: /Email address/ });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute("aria-required", "true");

    const describedBy = input.getAttribute("aria-describedby")?.split(" ") ?? [];
    expect(describedBy).toHaveLength(2);
    expect(document.getElementById(describedBy[0]!)).toHaveTextContent("Use your work email.");
    expect(document.getElementById(describedBy[1]!)).toHaveTextContent(
      "Enter a valid email address",
    );
    expect(input).toHaveAccessibleDescription("Use your work email. Enter a valid email address");
  });

  it("uses a provided id", () => {
    render(
      <FormField label="First name" id="first-name">
        <Input />
      </FormField>,
    );
    expect(screen.getByLabelText("First name")).toHaveAttribute("id", "first-name");
  });

  it("names a group control through aria-labelledby", () => {
    render(
      <FormField label="Verification code" error="That code has expired" group>
        <OtpInput />
      </FormField>,
    );
    const group = screen.getByRole("group", { name: "Verification code" });
    expect(group).toHaveAccessibleDescription("That code has expired");
    screen
      .getAllByRole("textbox")
      .forEach((box) => expect(box).toHaveAttribute("aria-invalid", "true"));
  });
});
