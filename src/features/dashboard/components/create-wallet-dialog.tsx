"use client";

import { cloneElement, useState } from "react";

import type { Category } from "@/features/categories/schemas";
import { WalletFormDialog } from "@/features/destinations/components/create-flows";

/**
 * Figma "Create New Wallet" (Save / Create Rule), shared with Destinations. `trigger`
 * is the button that opens it.
 */
export function CreateWalletDialog({
  categories,
  trigger,
}: {
  categories: Category[];
  trigger: React.ReactElement<{ onClick?: () => void }>;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {cloneElement(trigger, { onClick: () => setOpen(true) })}
      <WalletFormDialog open={open} onOpenChange={setOpen} categories={categories} />
    </>
  );
}
