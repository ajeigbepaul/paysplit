"use client";

import { useQuery } from "@tanstack/react-query";

import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toaster";
import { beneficiaryKeys } from "@/features/beneficiaries/keys";
import { beneficiaryPageSchema, beneficiariesQuerySchema } from "@/features/beneficiaries/schemas";
import { RuleStep } from "@/features/setup/components/setup-steps";
import { walletKeys } from "@/features/wallets/keys";
import { walletListSchema } from "@/features/wallets/schemas";
import { endpoints } from "@/lib/api/endpoints";
import { bffFetch } from "@/lib/query/browser-fetch";

import { FormDialog } from "./form-dialog";

const ALL = beneficiariesQuerySchema.parse({ limit: 100 });

/**
 * "Create Rule" after saving a wallet or beneficiary: the setup checklist's rule form,
 * preselecting the new destination. Reads the latest wallets and beneficiaries.
 */
export function RuleDialog({
  target,
  onClose,
}: {
  target: { walletId?: string; beneficiaryId?: string } | null;
  onClose: () => void;
}) {
  const open = target !== null;
  const wallets = useQuery({
    queryKey: walletKeys.list(),
    queryFn: ({ signal }) =>
      bffFetch(endpoints.wallets.list(), { schema: walletListSchema, signal }),
    enabled: open,
  });
  const beneficiaries = useQuery({
    queryKey: beneficiaryKeys.list(ALL),
    queryFn: ({ signal }) =>
      bffFetch(endpoints.beneficiaries.list(), {
        query: { limit: 100 },
        schema: beneficiaryPageSchema,
        signal,
      }),
    enabled: open,
  });
  const ready = wallets.data && beneficiaries.data;

  return (
    <FormDialog open={open} onOpenChange={(next) => !next && onClose()} title="Create Split Rule">
      {ready && target ? (
        <RuleStep
          data={{
            wallets: wallets.data,
            beneficiaries: beneficiaries.data.items,
            checklist: {
              income: true,
              wallet: true,
              beneficiary: true,
              splitRule: false,
              completed: false,
            },
          }}
          created={target}
          title=""
          submitLabel="Activate Split Rule"
          onDone={() => {
            toast.success("Split rule created");
            onClose();
          }}
        />
      ) : (
        <div className="flex flex-col gap-4 p-6" aria-busy="true">
          <Skeleton className="h-15 rounded-lg" />
          <Skeleton className="h-15 rounded-lg" />
          <Skeleton className="h-24 rounded-lg" />
        </div>
      )}
    </FormDialog>
  );
}
