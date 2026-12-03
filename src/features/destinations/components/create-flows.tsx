"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toaster";
import { bankKeys, beneficiaryKeys } from "@/features/beneficiaries/keys";
import { banksSchema } from "@/features/beneficiaries/schemas";
import type { Category } from "@/features/categories/schemas";
import { BeneficiaryStep, WalletStep } from "@/features/setup/components/setup-steps";
import type { Wallet } from "@/features/wallets/schemas";
import { walletKeys } from "@/features/wallets/keys";
import { endpoints } from "@/lib/api/endpoints";
import { bffFetch } from "@/lib/query/browser-fetch";

import { FormDialog } from "./form-dialog";
import { RuleDialog } from "./rule-dialog";

const DONE = {
  income: true,
  wallet: false,
  beneficiary: false,
  splitRule: false,
  completed: false,
};

/** Refreshes server components and the client caches that show wallets/beneficiaries. */
export function useDestinationsRefresh() {
  const router = useRouter();
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: walletKeys.all });
    void queryClient.invalidateQueries({ queryKey: beneficiaryKeys.all });
    void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    router.refresh();
  };
}

/**
 * Figma "Create New Wallet" (Save / Create Rule) and, with `wallet`, "Edit Wallet"
 * (Cancel / Save changes). "Create Rule" saves, then opens the rule form for it.
 */
export function WalletFormDialog({
  open,
  onOpenChange,
  categories,
  wallet,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: Category[];
  wallet?: Wallet;
}) {
  const [ruleFor, setRuleFor] = useState<{ walletId: string } | null>(null);
  const refresh = useDestinationsRefresh();
  return (
    <>
      <FormDialog
        open={open}
        onOpenChange={onOpenChange}
        title={wallet ? "Edit Wallet" : "Create New Wallet"}
      >
        <WalletStep
          key={wallet?.id ?? "new"}
          categories={categories}
          done={false}
          title=""
          initial={wallet}
          secondarySubmits={!wallet}
          backLabel={wallet ? "Cancel" : "Save"}
          submitLabel={wallet ? "Save changes" : "Create Rule"}
          onBack={() => onOpenChange(false)}
          onNext={(walletId, intent) => {
            onOpenChange(false);
            refresh();
            toast.success(wallet ? "Wallet updated" : "Wallet created");
            if (!wallet && intent === "next" && walletId) setRuleFor({ walletId });
          }}
        />
      </FormDialog>
      <RuleDialog
        target={ruleFor}
        onClose={() => {
          setRuleFor(null);
          refresh();
        }}
      />
    </>
  );
}

/** Figma "Add Recipient/Beneficiary" (Save / Create Rule), with the account-name check. */
export function BeneficiaryFormDialog({
  open,
  onOpenChange,
  categories,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: Category[];
}) {
  const [ruleFor, setRuleFor] = useState<{ beneficiaryId: string } | null>(null);
  const refresh = useDestinationsRefresh();
  const banks = useQuery({
    queryKey: bankKeys.all,
    queryFn: ({ signal }) => bffFetch(endpoints.banks.list(), { schema: banksSchema, signal }),
    enabled: open,
    staleTime: 24 * 60 * 60 * 1000,
  });

  return (
    <>
      <FormDialog open={open} onOpenChange={onOpenChange} title="Add Recipient/Beneficiary">
        {banks.isPending ? (
          <div className="flex flex-col gap-4 p-6" aria-busy="true">
            <Skeleton className="h-15 rounded-lg" />
            <Skeleton className="h-15 rounded-lg" />
          </div>
        ) : (
          <BeneficiaryStep
            data={{ categories, banks: banks.data ?? null, checklist: DONE }}
            title=""
            secondarySubmits
            backLabel="Save"
            submitLabel="Create Rule"
            onBack={() => onOpenChange(false)}
            onNext={(beneficiaryId, intent) => {
              onOpenChange(false);
              refresh();
              toast.success("Beneficiary added");
              if (intent === "next" && beneficiaryId) setRuleFor({ beneficiaryId });
            }}
          />
        )}
      </FormDialog>
      <RuleDialog
        target={ruleFor}
        onClose={() => {
          setRuleFor(null);
          refresh();
        }}
      />
    </>
  );
}
