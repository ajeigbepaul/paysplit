import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Dialog, DialogContent } from "@/components/ui/dialog";

import { CreatePasswordStep } from "./signup-steps";

vi.mock("@/features/auth/actions", () => ({
  verifySignupCodeAction: vi.fn(async () => null),
  completeSetupPasswordAction: vi.fn(async () => null),
  resendSignupCodeAction: vi.fn(async () => null),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }) }));

function renderStep() {
  return render(
    <Dialog open>
      <DialogContent>
        <CreatePasswordStep />
      </DialogContent>
    </Dialog>,
  );
}

const matchLine = () => {
  const items = within(screen.getByRole("list", { name: "Password requirements" })).getAllByRole(
    "listitem",
  );
  return items.find((li) => li.textContent?.startsWith("Passwords match"))!;
};

describe("CreatePasswordStep", () => {
  it("lists 'Passwords match' with the other rules and ticks it once they match", async () => {
    const user = userEvent.setup();
    renderStep();
    const password = screen.getByLabelText(/^Password\*?$/, { selector: "input" });
    const confirm = screen.getByLabelText(/^Confirm Password/, { selector: "input" });

    // Six lines in one list: the five password rules, then "Passwords match".
    const list = screen.getByRole("list", { name: "Password requirements" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(6);
    expect(screen.queryByRole("list", { name: "Password confirmation" })).not.toBeInTheDocument();
    expect(matchLine()).toHaveTextContent("Passwords match (not met)");

    await user.type(password, "Strong1!pass");
    await user.type(confirm, "Strong1!pa");
    expect(matchLine()).toHaveTextContent("(not met)");

    await user.type(confirm, "ss");
    expect(matchLine()).toHaveTextContent("Passwords match (met)");
    expect(confirm).toHaveAttribute(
      "aria-describedby",
      expect.stringContaining(matchLine().closest("ul")!.id),
    );

    // Changing the password afterwards un-ticks it again.
    await user.type(password, "x");
    expect(matchLine()).toHaveTextContent("(not met)");
  });
});
