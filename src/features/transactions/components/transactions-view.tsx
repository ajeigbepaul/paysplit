"use client";

import { useDeferredValue, useEffect, useState } from "react";
import type { Route } from "next";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowRight2, Filter, SearchNormal1 } from "iconsax-reactjs";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Pagination } from "@/components/ui/pagination";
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
  type Transaction,
  type TransactionsQuery,
} from "../schemas";
import {
  categoryLabel,
  signedAmount,
  transactionDateTime,
  transactionKind,
  transactionName,
} from "../view";
import { CategoryChip, DestinationIcon, KIND_TONE, StatusBadge } from "./transaction-parts";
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

  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const someSelected = rows.some((r) => selected.has(r.id));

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
        <section
          aria-labelledby="history-title"
          className="flex flex-col gap-2.5 rounded-[24px] border border-card-border-soft bg-tab-track p-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 px-2 sm:px-4">
            <h2 id="history-title" className="text-lg leading-[22px] text-text">
              Transaction &amp; Splits History
            </h2>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex h-10 w-[146px] items-center gap-3 rounded-[12px] border border-card-border-soft bg-white px-3.5 has-[:focus-visible]:border-brand">
                <SearchNormal1
                  size={18}
                  aria-hidden="true"
                  className="shrink-0 text-[#464646]/50"
                />
                <span className="sr-only">Search transactions by name or reference</span>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.currentTarget.value)}
                  placeholder="Search"
                  className="w-full min-w-0 bg-transparent text-sm leading-5 text-text outline-none placeholder:text-search-placeholder"
                />
              </label>
              <FiltersPopover
                query={query}
                active={filtered}
                onApply={(patch) => setParams(patch)}
              />
              <div
                role="tablist"
                aria-label="Transaction type"
                className="flex h-10 items-center rounded-[12px] border border-card-border-soft bg-[#e4e4e4]/30 p-0.5"
              >
                {TABS.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    role="tab"
                    aria-selected={query.type === t.value}
                    onClick={() => setParams({ type: t.value })}
                    className={cn(
                      "h-9 cursor-pointer rounded-[10px] px-2 text-sm leading-[17px] text-black",
                      query.type === t.value && "bg-white",
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div
            aria-busy={isFetching}
            className="overflow-x-auto rounded-[20px] border border-card-border-soft bg-white"
          >
            <table className="w-full min-w-[960px] text-left">
              <caption className="sr-only">Transaction and splits history</caption>
              <thead>
                <tr className="h-[46px] border-b border-card-border-soft text-xs leading-[15px] text-text-table-header">
                  <th scope="col" className="w-[42px] pl-3.5 font-normal">
                    <Checkbox
                      aria-label="Select all transactions on this page"
                      checked={allSelected ? true : someSelected ? "indeterminate" : false}
                      disabled={rows.length === 0}
                      onCheckedChange={(on) =>
                        setSelected(on === true ? new Set(rows.map((r) => r.id)) : new Set())
                      }
                      className={CHECKBOX}
                    />
                  </th>
                  <th scope="col" className="w-[253px] pl-7 text-[13px] leading-[19px] font-normal">
                    Reference
                  </th>
                  <th scope="col" className="w-[253px] font-normal">
                    Destination
                  </th>
                  <th scope="col" className="w-[175px] font-normal">
                    Category
                  </th>
                  <th scope="col" className="font-normal">
                    Date
                  </th>
                  <th scope="col" className="font-normal">
                    Status
                  </th>
                  <th scope="col" className="font-normal">
                    Amount
                  </th>
                  <th scope="col" className="w-12">
                    <span className="sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <Row
                    key={row.id}
                    row={row}
                    selected={selected.has(row.id)}
                    onSelect={(on) =>
                      setSelected((prev) => {
                        const next = new Set(prev);
                        if (on) next.add(row.id);
                        else next.delete(row.id);
                        return next;
                      })
                    }
                    onOpen={() => setParams({ tx: row.id }, false)}
                  />
                ))}
              </tbody>
            </table>
            {rows.length === 0 && (
              <div className="flex flex-col items-center gap-1 px-6 py-14 text-center">
                <p className="text-xl leading-7 text-text">
                  {isPending
                    ? "Loading transactions…"
                    : isError
                      ? "We couldn’t load your transactions"
                      : query.search || filtered || query.type !== "all"
                        ? "No matching transactions"
                        : "No transactions yet"}
                </p>
                {!isPending && (
                  <p className="text-md text-text">
                    {isError
                      ? "Please refresh to try again."
                      : query.search || filtered || query.type !== "all"
                        ? "Try another search, tab or filter."
                        : "Salary credits, wallet allocations and transfers will show here."}
                  </p>
                )}
              </div>
            )}
          </div>

          {data && data.total > 0 && (
            <Pagination
              page={query.page}
              pageSize={PAGE_SIZE}
              total={data.total}
              itemLabel="activity entries"
              onPageChange={(page) => setParams({ page }, false)}
              className="px-2.5 py-1.5"
            />
          )}
        </section>
      </div>

      <TransactionDetailsDialog id={openId} onClose={() => setParams({ tx: null }, false)} />
    </>
  );
}

/** Figma "Select transaction": 14 px, radius 3, #E4E4E4. */
const CHECKBOX =
  "relative z-[1] size-3.5 rounded-[3px] border-card-border-soft shadow-none [&_svg]:size-2.5";

function Row({
  row,
  selected,
  onSelect,
  onOpen,
}: {
  row: Transaction;
  selected: boolean;
  onSelect: (on: boolean) => void;
  onOpen: () => void;
}) {
  const kind = transactionKind(row);
  const when = transactionDateTime(row.createdAt);
  const name = transactionName(row);
  return (
    <tr
      data-selected={selected || undefined}
      className="relative h-[50px] border-b border-card-border-soft text-sm leading-[17px] text-text last:border-0 hover:bg-ink-50 data-[selected]:bg-kyc-tint/40"
    >
      <td className="pl-3.5">
        <Checkbox
          aria-label={`Select ${row.reference ?? name}`}
          checked={selected}
          onCheckedChange={(on) => onSelect(on === true)}
          className={CHECKBOX}
        />
      </td>
      <td className="pl-7 whitespace-nowrap">
        {/* The whole row opens the details; the reference is the accessible control. */}
        <button
          type="button"
          onClick={onOpen}
          className="cursor-pointer text-left after:absolute after:inset-0 focus-visible:outline-none"
        >
          {row.reference ?? "—"}
          <span className="sr-only">, open details for {name}</span>
        </button>
      </td>
      <td>
        <span className="flex items-center gap-3.5 pr-4">
          <DestinationIcon kind={kind} />
          <span title={name} className="max-w-[210px] truncate">
            {name}
          </span>
        </span>
      </td>
      <td>
        <CategoryChip name={categoryLabel(row)} />
      </td>
      <td className="whitespace-nowrap">
        {when ? (
          <>
            {when.date} <span aria-hidden="true">|</span>
            <span className="sr-only">at</span> {when.time}
          </>
        ) : (
          "—"
        )}
      </td>
      <td>
        <StatusBadge status={row.status} />
      </td>
      <td className={cn("font-medium whitespace-nowrap tabular-nums", KIND_TONE[kind].text)}>
        {signedAmount(row)}
      </td>
      <td className="pr-4 text-right">
        <ArrowRight2 size={18} aria-hidden="true" className="inline text-text" />
      </td>
    </tr>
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
