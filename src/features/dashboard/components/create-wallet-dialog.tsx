"use client";

import { useState } from "react";

import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toaster";
import type { Category } from "@/features/categories/schemas";
import { WalletStep } from "@/features/setup/components/setup-steps";

/**
 * "Create New Wallet": the setup checklist's wallet form (same fields and API) in its
 * own modal. `trigger` is the button that opens it.
 */
export function CreateWalletDialog({
  categories,
  trigger,
}: {
  categories: Category[];
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        hideClose
        overlayClassName="bg-overlay-landing backdrop-blur-md"
        className="gap-0 overflow-x-hidden p-0 sm:max-w-[678px] sm:rounded-modal [&_span.text-error-text[aria-hidden=true]]:text-inherit"
      >
        <DialogTitle className="px-6 pt-8 text-2xl leading-8 font-medium text-text">
          Create New Wallet
        </DialogTitle>
        <WalletStep
          categories={categories}
          done={false}
          title=""
          backLabel="Cancel"
          submitLabel="Create Wallet"
          onBack={() => setOpen(false)}
          onNext={() => {
            setOpen(false);
            toast.success("Wallet created");
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
