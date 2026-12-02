import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Button } from "../button";

describe("Button", () => {
  it("is a type=button by default and fires onClick", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Continue</Button>);
    const button = screen.getByRole("button", { name: "Continue" });
    expect(button).toHaveAttribute("type", "button");
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("while loading: is disabled, aria-busy, shows a spinner and ignores clicks", async () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick} trailingIcon={<svg data-testid="arrow" />}>
        Save
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button.querySelector("svg.animate-spin")).toBeInTheDocument();
    // The trailing icon is swapped out while busy.
    expect(screen.queryByTestId("arrow")).not.toBeInTheDocument();
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("when disabled: is not clickable and not busy", async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Activate
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Activate" });
    expect(button).toBeDisabled();
    expect(button).not.toHaveAttribute("aria-busy");
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("renders its child with button styles when asChild is set", () => {
    render(
      <Button asChild variant="link">
        <a href="/dashboard">Go to Dashboard</a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Go to Dashboard" });
    expect(link).toHaveAttribute("href", "/dashboard");
    expect(link.className).toContain("text-text-link");
  });

  it("maps the Figma 'outline' name onto the secondary variant", () => {
    render(<Button variant="outline">Previous</Button>);
    // Figma "Outline" is borderless with a Primary 500 label.
    expect(screen.getByRole("button", { name: "Previous" }).className).toContain("text-brand");
  });
});
