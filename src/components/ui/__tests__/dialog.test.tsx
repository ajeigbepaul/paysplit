import "./dom-polyfills";

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Button } from "../button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../dialog";
import { FormField } from "../form-field";
import { Input } from "../input";

function CreateWalletDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button>Create wallet</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create New Wallet</DialogTitle>
          <DialogDescription>Set aside money for a goal.</DialogDescription>
        </DialogHeader>
        <FormField label="Wallet name">
          <Input />
        </FormField>
        <DialogFooter>
          <Button>Save wallet</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

describe("Dialog", () => {
  it("opens as a named modal, traps focus and closes on Escape", async () => {
    const user = userEvent.setup();
    render(<CreateWalletDialog />);
    const trigger = screen.getByRole("button", { name: "Create wallet" });
    await user.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "Create New Wallet" });
    expect(dialog).toHaveAccessibleDescription("Set aside money for a goal.");
    expect(dialog).toContainElement(document.activeElement as HTMLElement);

    // Tab through every focusable element and wrap: focus never leaves the dialog.
    for (let i = 0; i < 6; i += 1) {
      await user.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
    await user.tab({ shift: true });
    expect(dialog).toContainElement(document.activeElement as HTMLElement);

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("has a labelled close button", async () => {
    const user = userEvent.setup();
    render(<CreateWalletDialog />);
    await user.click(screen.getByRole("button", { name: "Create wallet" }));
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
