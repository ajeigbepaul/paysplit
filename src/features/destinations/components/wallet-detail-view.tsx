"use client";

import { useState } from "react";
import type { Route } from "next";
import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight2, Edit, Refresh } from "iconsax-reactjs";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Category } from "@/features/categories/schemas";
import {
  LedgerSearch,
  LedgerSection,
  LedgerTabs,
  useDebounced,
  useTransactionParam,
} from "@/features/transactions/components/ledger";
import { TransactionDetailsDialog } from "@/features/transactions/components/transaction-details-dialog";
import { transactionPageSchema } from "@/features/transactions/schemas";
import { walletKeys } from "@/features/wallets/keys";
import {
  walletDetailSchema,
  walletProgress,
  walletTransactionsQuerySchema,
} from "@/features/wallets/schemas";
import { endpoints } from "@/lib/api/endpoints";
import { formatKobo, type Kobo } from "@/lib/money";
import { bffFetch } from "@/lib/query/browser-fetch";

import { useDestinationsRefresh, WalletFormDialog } from "./create-flows";
import { MoveFundsDialog } from "./manage-dialogs";
import { RuleDialog } from "./rule-dialog";
import { TargetBar } from "./wallet-card";
import { lastModifiedLabel, ruleValueLabel } from "../view";

const PAGE_SIZE = 10;
const money = (kobo: number | null | undefined) =>
  formatKobo((kobo ?? 0) as Kobo, { decimals: "auto" });

const FILTERS = [
  { value: "all", label: "All" },
  { value: "allocated", label: "Allocated" },
  { value: "moved", label: "Moved" },
] as const;

/** Figma metric card: 168 tall, radius 20, #EAF6FF → transparent, padding 20. */
export function MetricCard({
  title,
  value,
  caption,
  href,
  children,
}: {
  title: string;
  value?: string;
  caption?: string;
  href?: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="relative flex min-h-[168px] flex-col rounded-[20px] bg-gradient-to-b from-kyc-tint to-kyc-tint/0 p-5">
      <h2 className="flex items-center justify-between text-md leading-[19px] text-text">
        {href ? (
          <Link href={href as Route} className="after:absolute after:inset-0 after:rounded-[20px]">
            {title}
          </Link>
        ) : (
          title
        )}
        {href && <ArrowRight2 size={20} aria-hidden="true" />}
      </h2>
      {children ?? (
        <>
          <p className="mt-auto text-[32px] leading-10 font-semibold text-text tabular-nums">
            {value}
          </p>
          <p className="mt-1 text-sm leading-[17px] text-text-table-header">{caption}</p>
        </>
      )}
    </section>
  );
}

/** Figma Linked Rule card: method/value, last modified and "Reconfigure Rule". */
export function LinkedRule({
  rule,
  stacked = false,
  onCreate,
}: {
  rule:
    | { id: string; method?: string; value?: number; displayValue?: string; updatedAt?: string }
    | null
    | undefined;
  stacked?: boolean;
  onCreate: () => void;
}) {
  if (!rule) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-card-border-soft bg-white p-4">
        <p className="text-sm leading-6 text-text-card-body">
          No split rule yet. Add one to send part of each salary here.
        </p>
        <button
          type="button"
          onClick={onCreate}
          className="inline-flex h-[37px] cursor-pointer items-center justify-center gap-2 rounded-[12px] border border-brand px-3.5 text-sm leading-[1.3] text-brand hover:bg-kyc-tint"
        >
          <Refresh size={16} aria-hidden="true" />
          Create Rule
        </button>
      </div>
    );
  }
  const modified = lastModifiedLabel(rule.updatedAt);
  const value = ruleValueLabel(rule);
  const href = `/split-rules?rule=${rule.id}`;
  return stacked ? (
    <div className="flex flex-col gap-2 rounded-[20px] border border-card-border-soft bg-white p-4">
      <p className="text-sm leading-6 text-text-card-body">Allocation Method &amp; Value</p>
      <p className="text-lg leading-5 font-semibold tracking-[0.3px] text-[#121212]">{value}</p>
      <ReconfigureButton href={href} label="Reconfigure Rule" full />
      {modified && (
        <p className="text-sm leading-5 tracking-[0.005em] text-text-table-header">
          Last Modified: {modified}
        </p>
      )}
    </div>
  ) : (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-card-border-soft bg-white px-6 py-5">
      <div className="flex flex-col gap-2">
        <p className="text-sm leading-6 text-text-card-body">Allocation Method/Value</p>
        <p className="text-lg leading-5 font-semibold tracking-[0.3px] text-[#121212]">{value}</p>
      </div>
      <div className="flex items-center gap-6">
        {modified && (
          <p className="text-sm leading-5 tracking-[0.005em] text-text-table-header">
            Last Modified: {modified}
          </p>
        )}
        <ReconfigureButton href={href} label="Reconfigure Rule" />
      </div>
    </div>
  );
}

function ReconfigureButton({ href, label, full }: { href: string; label: string; full?: boolean }) {
  return (
    <Link
      href={href as Route}
      className={`inline-flex h-[37px] items-center justify-center gap-2 rounded-[12px] border border-brand px-3.5 text-sm leading-[1.3] text-brand hover:bg-kyc-tint ${full ? "w-full" : ""}`}
    >
      <Refresh size={16} aria-hidden="true" />
      {label}
    </Link>
  );
}

/**
 * Figma wallet detail: back arrow and name, Edit Wallet and Move, Available Balance /
 * Total Allocated / Total Moved back / Goal Progress Target, the Linked Rule, then
 * Wallet Transaction History (All / Allocated / Moved).
 */
export function WalletDetailView({ id, categories }: { id: string; categories: Category[] }) {
  const refresh = useDestinationsRefresh();
  const {
    data: wallet,
    isPending,
    isError,
  } = useQuery({
    queryKey: walletKeys.detail(id),
    queryFn: ({ signal }) =>
      bffFetch(endpoints.wallets.detail(id), { schema: walletDetailSchema, signal }),
  });
  const [filter, setFilter] = useState<"all" | "allocated" | "moved">("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const term = useDebounced(search.trim());
  const query = walletTransactionsQuerySchema.parse({
    page,
    limit: PAGE_SIZE,
    filter,
    search: term || undefined,
  });
  const history = useQuery({
    queryKey: walletKeys.transactions(id, query),
    queryFn: ({ signal }) =>
      bffFetch(endpoints.wallets.transactions(id), {
        query: { ...query, filter: filter === "all" ? undefined : filter },
        schema: transactionPageSchema,
        signal,
      }),
    placeholderData: keepPreviousData,
  });
  const tx = useTransactionParam();
  const [editing, setEditing] = useState(false);
  const [moving, setMoving] = useState(false);
  const [ruleFor, setRuleFor] = useState<{ walletId: string } | null>(null);

  const name = wallet?.name ?? "Wallet";
  const progress = wallet ? walletProgress(wallet) : null;

  return (
    <>
      <PageHeader
        title="Destinations"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Destinations", href: "/destinations" },
          { label: name },
        ]}
        className="px-5 py-5 sm:px-9"
      />
      <div className="mx-3 mb-6 flex flex-col gap-6 rounded-[32px] border border-card-border-soft bg-white p-3 sm:mx-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 px-2">
          <div className="flex items-center gap-4">
            <Link
              href={"/destinations" as Route}
              aria-label="Back to Destinations"
              className="inline-flex size-9 items-center justify-center rounded-lg text-text hover:bg-ink-100"
            >
              <ArrowLeft size={24} aria-hidden="true" />
            </Link>
            <h1 className="flex items-center gap-3 font-dm text-xl leading-[1.2] font-medium text-black">
              {isPending ? <Skeleton className="h-6 w-40" /> : name}
            </h1>
          </div>
          {wallet && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex h-[37px] cursor-pointer items-center gap-2 rounded-[12px] px-3.5 text-sm leading-[1.3] text-[#121212] hover:bg-ink-100"
              >
                <Edit size={18} aria-hidden="true" />
                Edit Wallet
              </button>
              <Button
                type="button"
                onClick={() => setMoving(true)}
                disabled={(wallet.availableBalance ?? 0) <= 0}
                leadingIcon={<MoveGlyph />}
                className="h-[37px]! gap-2 rounded-[12px] px-3.5 text-sm leading-[1.3] font-normal"
              >
                Move
              </Button>
            </div>
          )}
        </div>

        {isError ? (
          <p className="py-10 text-center text-sm text-text-muted">
            We couldn’t load this wallet. It may have been deleted.
          </p>
        ) : (
          <>
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
              <MetricCard
                title="Available Balance"
                value={money(wallet?.availableBalance)}
                caption="Available in wallet"
              />
              <MetricCard
                title="Total Allocated"
                value={money(wallet?.totalAllocated)}
                caption="Cumulative salary split"
              />
              <MetricCard
                title="Total Moved back"
                value={money(wallet?.totalMovedBack)}
                caption="Transferred to main salary"
              />
              <MetricCard title="Goal Progress Target">
                <div className="mt-auto flex flex-col gap-2">
                  {wallet?.targetAmount && progress !== null ? (
                    <>
                      <div className="flex items-center justify-between text-xs leading-[15px]">
                        <span className="font-medium text-[#696969]">
                          Target: {money(wallet.targetAmount)}
                        </span>
                        <span className="font-semibold text-black tabular-nums">
                          {Math.round(progress)}%
                        </span>
                      </div>
                      <TargetBar percent={progress} label="Goal progress" />
                    </>
                  ) : (
                    <p className="text-sm text-text-table-header">
                      No target set. Edit the wallet to add one.
                    </p>
                  )}
                </div>
              </MetricCard>
            </div>

            <div className="flex flex-col gap-4">
              <h2 className="px-2 text-lg leading-[22px] text-text">Linked Rule</h2>
              <LinkedRule rule={wallet?.rule} onCreate={() => setRuleFor({ walletId: id })} />
            </div>

            <LedgerSection
              title="Wallet Transaction History"
              rows={history.data?.items ?? []}
              total={history.data?.total ?? 0}
              page={page}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
              isPending={history.isPending}
              isError={history.isError}
              isFetching={history.isFetching}
              filtered={Boolean(term) || filter !== "all"}
              emptyBody="Salary splits into this wallet and moves back will show here."
              onOpen={tx.open}
              tools={
                <>
                  <LedgerSearch
                    value={search}
                    onChange={(v) => {
                      setSearch(v);
                      setPage(1);
                    }}
                    label="Search this wallet's history"
                  />
                  <LedgerTabs
                    label="Filter"
                    options={FILTERS}
                    value={filter}
                    onChange={(v) => {
                      setFilter(v);
                      setPage(1);
                    }}
                  />
                </>
              }
            />
          </>
        )}
      </div>

      {wallet && (
        <>
          <WalletFormDialog
            open={editing}
            onOpenChange={setEditing}
            categories={categories}
            wallet={wallet}
          />
          <MoveFundsDialog
            open={moving}
            onOpenChange={setMoving}
            walletId={id}
            walletName={wallet.name}
            available={wallet.availableBalance ?? 0}
          />
        </>
      )}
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

/** Figma "Move" glyph: the coin-and-arrow (white). */
function MoveGlyph() {
  return (
    <svg
      viewBox="100 1224 20 20"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M108.542 1235.02C108.542 1235.59 108.979 1236.04 109.516 1236.04H110.612C111.079 1236.04 111.458 1235.64 111.458 1235.15C111.458 1234.62 111.225 1234.43 110.881 1234.3L109.125 1233.69C108.781 1233.57 108.548 1233.38 108.548 1232.84C108.548 1232.35 108.927 1231.95 109.393 1231.95H110.49C111.027 1231.95 111.464 1232.41 111.464 1232.97" />
      <path d="M110 1231.38V1236.62" />
      <path d="M115.833 1234C115.833 1237.22 113.22 1239.83 110 1239.83C106.78 1239.83 104.167 1237.22 104.167 1234C104.167 1230.78 106.78 1228.17 110 1228.17" />
      <path d="M115.833 1230.5V1228.17H113.5" />
      <path d="M112.917 1231.08L115.833 1228.17" />
    </svg>
  );
}
