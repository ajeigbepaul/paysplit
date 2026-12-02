import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Dialog, DialogContent } from "@/components/ui/dialog";

import { SignupFlow } from "./signup-flow";

// Server Actions can't run in jsdom; this test covers the form's own behaviour.
vi.mock("@/features/auth/actions", () => ({
  signupAction: vi.fn(async () => null),
  verifySignupCodeAction: vi.fn(async () => null),
  completeSetupPasswordAction: vi.fn(async () => null),
  resendSignupCodeAction: vi.fn(async () => null),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }) }));

function renderSignup(initialEmail?: string) {
  return render(
    <Dialog open>
      <DialogContent>
        <SignupFlow initialEmail={initialEmail} />
      </DialogContent>
    </Dialog>,
  );
}

describe("SignupFlow, step 1 (details)", () => {
  it("keeps what the user types in every field", async () => {
    // Regression: the change handler read `event.currentTarget` inside a deferred
    // state updater and crashed with "Cannot read properties of null".
    const user = userEvent.setup();
    renderSignup();

    await user.type(screen.getByLabelText(/First Name/), "Ada");
    await user.type(screen.getByLabelText(/Last Name/), "Okafor");
    await user.type(screen.getByLabelText(/^Email/), "ada@example.com");

    expect(screen.getByLabelText(/First Name/)).toHaveValue("Ada");
    expect(screen.getByLabelText(/Last Name/)).toHaveValue("Okafor");
    expect(screen.getByLabelText(/^Email/)).toHaveValue("ada@example.com");
  });

  it("asks only for name and email (the password comes after the code)", () => {
    renderSignup("ada@example.com");

    expect(screen.getByRole("heading", { name: "Create an account" })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Email/)).toHaveValue("ada@example.com");
    expect(screen.queryByLabelText(/Password/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirm" })).toBeInTheDocument();
  });
});
