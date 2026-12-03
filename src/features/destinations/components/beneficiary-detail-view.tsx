"use client";

import { useState } from "react";
import type { Route } from "next";
import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowLeft, Copy, TickCircle } from "iconsax-reactjs";

import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toaster";
import { beneficiaryKeys } from "@/features/beneficiaries/keys";
import {
  beneficiaryDetailSchema,
  beneficiaryTransactionsQuerySchema,
} from "@/features/beneficiaries/schemas";
import { LedgerSection, useTransactionParam } from "@/features/transactions/components/ledger";
import { TransactionDetailsDialog } from "@/features/transactions/components/transaction-details-dialog";
import { transactionPageSchema } from "@/features/transactions/schemas";
import { endpoints } from "@/lib/api/endpoints";
import { formatKobo, type Kobo } from "@/lib/money";
import { bffFetch } from "@/lib/query/browser-fetch";

import { useDestinationsRefresh } from "./create-flows";
import { RuleDialog } from "./rule-dialog";
import { LinkedRule, MetricCard } from "./wallet-detail-view";

const PAGE_SIZE = 10;

/**
 * Figma beneficiary detail: back arrow and name; a 420 px column with Total Allocated,
 * the Linked Rule and the account card (number with copy, name, bank, category,
 * narration); Transfer History on the right with a receipt download per row.
 */
export function BeneficiaryDetailView({ id }: { id: string }) {
  const refresh = useDestinationsRefresh();
  const {
    data: beneficiary,
    isPending,
    isError,
  } = useQuery({
    queryKey: beneficiaryKeys.detail(id),
    queryFn: ({ signal }) =>
      bffFetch(endpoints.beneficiaries.detail(id), { schema: beneficiaryDetailSchema, signal }),
  });
  const [page, setPage] = useState(1);
  const query = beneficiaryTransactionsQuerySchema.parse({ page, limit: PAGE_SIZE });
  const history = useQuery({
    queryKey: beneficiaryKeys.transactions(id, query),
    queryFn: ({ signal }) =>
      bffFetch(endpoints.beneficiaries.transactions(id), {
        query,
        schema: transactionPageSchema,
        signal,
      }),
    placeholderData: keepPreviousData,
  });
  const tx = useTransactionParam();
  const [ruleFor, setRuleFor] = useState<{ beneficiaryId: string } | null>(null);
  const name = beneficiary?.accountName ?? "Beneficiary";
  const rule = beneficiary?.rule ?? beneficiary?.linkedRule;

  return (
    <>
      <PageHeader
        title="Destinations"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Destinations", href: "/destinations?tab=beneficiaries" },
          { label: name },
        ]}
        className="px-5 py-5 sm:px-9"
      />
      <div className="mx-3 mb-6 flex flex-col gap-6 rounded-[32px] border border-card-border-soft bg-white p-3 sm:mx-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 px-2">
          <div className="flex items-center gap-4">
            <Link
              href={"/destinations?tab=beneficiaries" as Route}
              aria-label="Back to beneficiaries"
              className="inline-flex size-9 items-center justify-center rounded-lg text-text hover:bg-ink-100"
            >
              <ArrowLeft size={24} aria-hidden="true" />
            </Link>
            <h1 className="flex items-center gap-3 font-dm text-xl leading-[1.2] font-medium text-black">
              {isPending ? <Skeleton className="h-6 w-48" /> : name}
              {beneficiary?.status === "paused" && (
                <span className="rounded-full bg-neutral-bg px-2 py-0.5 text-xs font-normal text-neutral-text">
                  Paused
                </span>
              )}
            </h1>
          </div>
        </div>

        {isError ? (
          <p className="py-10 text-center text-sm text-text-muted">
            We couldn’t load this beneficiary. They may have been deleted.
          </p>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[420px_minmax(0,1fr)]">
            <aside className="flex flex-col gap-4 rounded-[24px] border border-card-border-soft bg-tab-track p-2">
              <MetricCard
                title="Total Allocated"
                value={formatKobo((beneficiary?.totalAllocated ?? 0) as Kobo, {
                  decimals: "auto",
                })}
                caption="Cumulative salary split"
              />
              <h2 className="px-4 pt-2 text-lg leading-[22px] text-text">Linked Rule</h2>
              <LinkedRule rule={rule} stacked onCreate={() => setRuleFor({ beneficiaryId: id })} />
              <AccountCard
                accountNumber={beneficiary?.accountNumber ?? beneficiary?.maskedAccountNumber}
                accountName={beneficiary?.accountName}
                bankName={beneficiary?.bankName}
                category={beneficiary?.category?.name}
                narration={beneficiary?.narration}
              />
            </aside>

            <LedgerSection
              title="Transfer History"
              rows={history.data?.items ?? []}
              total={history.data?.total ?? 0}
              page={page}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
              isPending={history.isPending}
              isError={history.isError}
              isFetching={history.isFetching}
              filtered={false}
              emptyBody="Transfers to this beneficiary will show here."
              onOpen={tx.open}
              trailing="export"
            />
          </div>
        )}
      </div>

      <RuleDialog
        target={ruleFor}
        onClose={() => {
          setRuleFor(null);
          refresh();
        }}
      />
      <TransactionDetailsDialog id={tx.openId} onClose={tx.close} />
    </>
  );
}

/** Figma account card: number (40 px, copy), account name, bank, category, narration. */
function AccountCard({
  accountNumber,
  accountName,
  bankName,
  category,
  narration,
}: {
  accountNumber?: string | null;
  accountName?: string | null;
  bankName?: string | null;
  category?: string | null;
  narration?: string | null;
}) {
  const [copied, setCopied] = useState(false);
  const rows = [
    { label: "Account Name:", value: accountName },
    { label: "Bank Name:", value: bankName },
    { label: "Category", value: category },
    { label: "Narration:", value: narration },
  ].filter((r) => r.value);

  return (
    <dl className="flex flex-col gap-5 rounded-[20px] border border-card-border-soft bg-white p-3.5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <dt className="font-manrope text-sm leading-[1.45] text-text-tertiary">
            Account Number:
          </dt>
          <dd className="font-dm text-[40px] leading-[1.45] font-medium text-black tabular-nums">
            {accountNumber ?? "—"}
          </dd>
        </div>
        {accountNumber && (
          <button
            type="button"
            aria-label={`Copy account number ${accountNumber}`}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(accountNumber);
                setCopied(true);
                toast.success("Account number copied");
                window.setTimeout(() => setCopied(false), 2000);
              } catch {
                toast.error("Couldn't copy. Select the number and copy it manually.");
              }
            }}
            className="inline-flex size-10 cursor-pointer items-center justify-center rounded-lg text-black hover:bg-ink-100"
          >
            {copied ? (
              <TickCircle size={26} variant="Bold" aria-hidden="true" />
            ) : (
              <Copy size={26} variant="Bold" aria-hidden="true" />
            )}
          </button>
        )}
      </div>
      {rows.map((row) => (
        <div key={row.label}>
          <dt className="font-manrope text-sm leading-[1.45] text-text-tertiary">{row.label}</dt>
          <dd className="font-dm text-md leading-[1.45] font-medium text-black">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
