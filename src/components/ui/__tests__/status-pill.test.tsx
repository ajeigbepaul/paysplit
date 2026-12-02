import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { StatusPill, statusConfig, type Status } from "../status-pill";

const statuses = Object.keys(statusConfig) as Status[];

describe("StatusPill", () => {
  it.each(statuses)("renders a text label and a decorative icon for %s", (status) => {
    const { container } = render(<StatusPill status={status} />);
    expect(screen.getByText(statusConfig[status].label)).toBeInTheDocument();
    const icon = container.querySelector("svg");
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });

  it("covers every status the API can return", () => {
    expect(statuses.sort()).toEqual(
      [
        "action_required",
        "active",
        "approved",
        "draft",
        "failed",
        "in_review",
        "not_started",
        "paused",
        "pending",
        "processing",
        "rejected",
        "reversed",
        "skipped",
        "success",
      ].sort(),
    );
  });

  it("uses the AA text shade for its tone", () => {
    render(<StatusPill status="failed" />);
    expect(screen.getByText("Failed").className).toContain("text-error-text");
  });

  it("allows a label override", () => {
    render(<StatusPill status="success" label="Completed" />);
    expect(screen.getByText("Completed")).toHaveAttribute("data-status", "success");
  });
});
