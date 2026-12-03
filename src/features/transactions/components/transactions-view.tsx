"use client";

import { useDeferredValue, useEffect, useState } from "react";
import type { Route } from "next";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Filter } from "iconsax-reactjs";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select } from "@/components/ui/select";
import { toast } from "@/components/ui/toaster";
import { endpoints } from "@/lib/api/endpoints";
import { bffDownload, bffFetch } from "@/lib/query/browser-fetch";
import { cn } from "@/lib/utils/cn";

import { transactionKeys } from "../keys";
import {
  TRANSACTION_STATUSES,
  transactionPageSchema,
  transactionsQuerySchema,
  type TransactionsQuery,
} from "../schemas";
import { LedgerSearch, LedgerSection, LedgerTabs } from "./ledger";
import { TransactionDetailsDialog } from "./transaction-details-dialog";

const PAGE_SIZE = 10;

type Tab = "all" | "wallet" | "beneficiary";
const TABS: { value: Tab; label: string }[] = [
  { value: "all", label: "All" },
  { value: "wallet", label: "Wallet" },
  { value: "beneficiary", label: "Beneficiary" },
];

const STATUS_LABELS: Record<(typeof TRANSACTION_STATUSES)[number], string> = {
  pending: "Pending",
  success: "Success",
  failed: "Failed",
  reversed: "Reversed",
};

/** Filters live in the URL (shareable, survive refresh); invalid values fall back. */
function readQuery(params: URLSearchParams): TransactionsQuery {
  const raw = Object.fromEntries(params.entries());
  const parsed = transactionsQuerySchema.safeParse({ ...raw, limit: PAGE_SIZE });
  return parsed.success
    ? parsed.data
    : transactionsQuerySchema.parse({ limit: PAGE_SIZE, page: 1 });
}

/** Query params for the API: defaults left out. */
function apiQuery(q: TransactionsQuery, withPage = true) {
  return {
    ...(withPage ? { page: q.page, limit: q.limit } : {}),
    type: q.type === "all" ? undefined : q.type,
    status: q.status,
    search: q.search || undefined,
    from: q.from,
    to: q.to,
  };
}

/**
 * Figma "Transactions": page header with Export Statement CSV, then "Transaction & Splits
 * History" (search, All / Wallet / Beneficiary, a 10-row table, pagination). Rows open
 * "Transaction Details". PRD FR-22 also asks for status and date filters, which Figma
 * doesn't draw: they sit in a Filters popover next to search (FIGMA-GAPS G-35).
 */
export function TransactionsView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const query = readQuery(new URLSearchParams(params.toString()));
  const openId = params.get("tx");

  const setParams = (
    patch: Record<string, string | number | undefined | null>,
    resetPage = true,
  ) => {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value === undefined || value === null || value === "" || value === "all")
        next.delete(key);
      else next.set(key, String(value));
    }
    if (resetPage) next.delete("page");
    const qs = next.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}` as Route, { scroll: false });
  };

  // Search box: typed locally, pushed to the URL once the user pauses.
  const [search, setSearch] = useState(query.search ?? "");
  const term = useDeferredValue(search.trim());
  useEffect(() => {
    if ((query.search ?? "") === term) return;
    const timer = window.setTimeout(() => setParams({ search: term }), 300);
    return () => window.clearTimeout(timer);
  });

  const { data, isError, isFetching, isPending } = useQuery({
    queryKey: transactionKeys.list(query),
    queryFn: ({ signal }) =>
      bffFetch(endpoints.transactions.list(), {
        query: apiQuery(query),
        schema: transactionPageSchema,
        signal,
      }),
    placeholderData: keepPreviousData,
  });
  const rows = data?.items ?? [];

  const [exporting, setExporting] = useState(false);
  const exportCsv = async () => {
    setExporting(true);
    try {
      const { blob, filename } = await bffDownload(endpoints.transactions.export(), {
        query: apiQuery(query, false),
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("We couldn’t export your statement. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  const filtered = Boolean(query.status || query.from || query.to);

  return (
    <>
      <PageHeader
        title="Transactions"
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Transactions" }]}
        className="px-5 py-5 sm:px-9"
        actions={
          <Button
            type="button"
            loading={exporting}
            onClick={() => void exportCsv()}
            leadingIcon={<ExportIcon />}
            className="h-15! gap-2 rounded-lg px-4 text-sm leading-[1.3] font-normal"
          >
            Export Statement CSV
          </Button>
        }
      />

      <div className="mx-3 mb-6 rounded-[32px] border border-card-border-soft bg-white px-2 pt-2 pb-3 sm:mx-5 sm:px-4 sm:pt-4 sm:pb-5">
        <LedgerSection
          title="Transaction & Splits History"
          rows={rows}
          total={data?.total ?? 0}
          page={query.page}
          pageSize={PAGE_SIZE}
          onPageChange={(page) => setParams({ page }, false)}
          isPending={isPending}
          isError={isError}
          isFetching={isFetching}
          filtered={Boolean(query.search || filtered || query.type !== "all")}
          emptyBody="Salary credits, wallet allocations and transfers will show here."
          onOpen={(id) => setParams({ tx: id }, false)}
          tools={
            <>
              <LedgerSearch
                value={search}
                onChange={setSearch}
                label="Search transactions by name or reference"
              />
              <FiltersPopover
                query={query}
                active={filtered}
                onApply={(patch) => setParams(patch)}
              />
              <LedgerTabs
                label="Transaction type"
                options={TABS}
                value={query.type as Tab}
                onChange={(type) => setParams({ type })}
              />
            </>
          }
        />
      </div>

      <TransactionDetailsDialog id={openId} onClose={() => setParams({ tx: null }, false)} />
    </>
  );
}

/** Status and date range (PRD FR-22), not drawn in Figma (G-35). */
function FiltersPopover({
  query,
  active,
  onApply,
}: {
  query: TransactionsQuery;
  active: boolean;
  onApply: (patch: Record<string, string | undefined>) => void;
}) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<string>(query.status ?? "all");
  const [from, setFrom] = useState<string>(query.from ?? "");
  const [to, setTo] = useState<string>(query.to ?? "");
  const invalid = Boolean(from && to && from > to);

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setStatus(query.status ?? "all");
          setFrom(query.from ?? "");
          setTo(query.to ?? "");
        }
      }}
    >
      <PopoverTrigger
        className={cn(
          "relative flex h-10 cursor-pointer items-center gap-2 rounded-[12px] border border-card-border-soft bg-white px-3.5 text-sm leading-[17px] text-black hover:bg-ink-50",
          active && "border-brand",
        )}
      >
        <Filter size={16} aria-hidden="true" />
        Filters
        {active && <span className="size-1.5 rounded-full bg-brand" aria-label="(active)" />}
      </PopoverTrigger>
      <PopoverContent align="end" className="flex w-[300px] flex-col gap-4 rounded-[16px]">
        <div className="flex flex-col gap-1.5 text-sm font-medium text-ink-700">
          <span id="tx-status-label">Status</span>
          <Select
            value={status}
            onValueChange={setStatus}
            aria-labelledby="tx-status-label"
            options={[
              { value: "all", label: "All statuses" },
              ...TRANSACTION_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] })),
            ]}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5 text-sm font-medium text-ink-700">
            From
            <input
              type="date"
              value={from}
              max={to || undefined}
              onChange={(e) => setFrom(e.currentTarget.value)}
              className="h-10 rounded-lg border border-border-input px-2 text-sm text-text outline-none focus:border-brand"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-ink-700">
            To
            <input
              type="date"
              value={to}
              min={from || undefined}
              onChange={(e) => setTo(e.currentTarget.value)}
              className="h-10 rounded-lg border border-border-input px-2 text-sm text-text outline-none focus:border-brand"
            />
          </label>
        </div>
        {invalid && (
          <p className="text-sm text-error-text">
            The start date must be on or before the end date.
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              onApply({ status: undefined, from: undefined, to: undefined });
              setOpen(false);
            }}
          >
            Clear
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={invalid}
            onClick={() => {
              onApply({ status, from: from || undefined, to: to || undefined });
              setOpen(false);
            }}
          >
            Apply
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** Figma "Export icon" (16 px, white), the same glyph as the dashboard Export. */
function ExportIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="1203 346 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M1213.96 351.933C1216.36 352.14 1217.34 353.373 1217.34 356.073V356.16C1217.34 359.14 1216.15 360.333 1213.17 360.333H1208.83C1205.85 360.333 1204.65 359.14 1204.65 356.16V356.073C1204.65 353.393 1205.62 352.16 1207.98 351.94" />
      <path d="M1211 356V348.413" />
      <path d="M1213.23 349.9L1211 347.667L1208.77 349.9" />
    </svg>
  );
}
