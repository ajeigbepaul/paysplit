import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AllocationBar } from "../allocation-bar";

describe("AllocationBar", () => {
  it("is a named group whose legend lists every segment with a text percentage", () => {
    render(
      <AllocationBar
        label="Split allocation"
        segments={[
          { id: "rent", label: "Rent", percent: 40, color: "blue" },
          { id: "savings", label: "Savings", percent: 25.5, color: "green" },
        ]}
      />,
    );
    const group = screen.getByRole("group", { name: "Split allocation" });
    const items = within(group).getAllByRole("listitem");
    expect(items.map((li) => li.textContent)).toEqual([
      "Rent40%",
      "Savings25.5%",
      "Salary remaining34.5%",
    ]);
    expect(within(group).getByText("65.5% allocated")).toBeInTheDocument();
    expect(group).not.toHaveAttribute("data-over-allocated");
    expect(within(group).queryByText(/Over-allocated/)).not.toBeInTheDocument();
  });

  it("keeps the visual bar out of the accessibility tree", () => {
    const { container } = render(
      <AllocationBar label="Allocation" segments={[{ id: "a", label: "A", percent: 50 }]} />,
    );
    const bar = container.querySelector(".rounded-full.bg-ink-100");
    expect(bar).toHaveAttribute("aria-hidden", "true");
  });

  it("states over-allocation in text and drops the remainder row", () => {
    render(
      <AllocationBar
        label="Split allocation"
        segments={[
          { id: "rent", label: "Rent", percent: 70 },
          { id: "savings", label: "Savings", percent: 45 },
        ]}
      />,
    );
    const group = screen.getByRole("group", { name: "Split allocation" });
    expect(group).toHaveAttribute("data-over-allocated", "true");
    expect(within(group).getByText(/Over-allocated by 15%/)).toBeInTheDocument();
    expect(within(group).getByText("115% allocated")).toBeInTheDocument();
    expect(within(group).queryByText("Salary remaining")).not.toBeInTheDocument();
    expect(within(group).getAllByRole("listitem")).toHaveLength(2);
  });
});
