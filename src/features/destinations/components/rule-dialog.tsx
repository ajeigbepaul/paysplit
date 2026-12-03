"use client";

import { useQuery } from "@tanstack/react-query";

import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toaster";
import { beneficiaryKeys } from "@/features/beneficiaries/keys";
import { beneficiaryPageSchema, beneficiariesQuerySchema } from "@/features/beneficiaries/schemas";
import { RuleStep } from "@/features/setup/components/setup-steps";
import { walletKeys } from "@/features/wallets/keys";
import type { SplitRule } from "@/features/split-rules/schemas";
import { walletListSchema } from "@/features/wallets/schemas";
import { endpoints } from "@/lib/api/endpoints";
import { bffFetch } from "@/lib/query/browser-fetch";

import { FormDialog } from "./form-dialog";

const ALL = beneficiariesQuerySchema.parse({ limit: 100 });

/**
 * Figma "Create Split Rule": the setup checklist's rule form, preselecting `target`'s
 * destination. With `rule` it edits (reconfigures) that rule instead. Reads the latest
 * wallets and beneficiaries.
 */
export function RuleDialog({
  target,
  rule,
  onClose,
}: {
  target: { walletId?: string; beneficiaryId?: string } | null;
  rule?: SplitRule | null;
  onClose: () => void;
}) {
  const open = target !== null || Boolean(rule);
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
  // One rule per destination (A15): offer only destinations without a rule, plus the
  // edited rule's own destination.
  const free = <T extends { id: string; rule?: unknown; linkedRule?: unknown }>(item: T) =>
    !(item.rule ?? item.linkedRule) || item.id === rule?.destination?.id;

  return (
    <FormDialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={rule ? "Edit Split Rule" : "Create Split Rule"}
      description="Configure automatic distribution of incoming funds according to your rules."
    >
      {ready && open ? (
        <RuleStep
          key={rule?.id ?? "new"}
          initial={rule ?? undefined}
          data={{
            wallets: wallets.data.filter(free),
            beneficiaries: beneficiaries.data.items.filter(free),
            checklist: {
              income: true,
              wallet: true,
              beneficiary: true,
              splitRule: false,
              completed: false,
            },
          }}
          created={target ?? {}}
          title=""
          submitLabel={rule ? "Save changes" : "Activate Split Rule"}
          onDone={() => {
            toast.success(rule ? "Split rule updated" : "Split rule created");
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
