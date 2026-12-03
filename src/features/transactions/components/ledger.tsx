"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import type { Route } from "next";
import { ArrowRight2, SearchNormal1 } from "iconsax-reactjs";

import { Checkbox } from "@/components/ui/checkbox";
import { Pagination } from "@/components/ui/pagination";
import { toast } from "@/components/ui/toaster";
import { endpoints } from "@/lib/api/endpoints";
import { bffFetch } from "@/lib/query/browser-fetch";
import { cn } from "@/lib/utils/cn";

import { transactionDetailSchema, type Transaction } from "../schemas";
import {
  categoryLabel,
  signedAmount,
  transactionDateTime,
  transactionKind,
  transactionName,
} from "../view";
import { downloadReceipt } from "./transaction-details-dialog";
import { CategoryChip, DestinationIcon, KIND_TONE, StatusBadge } from "./transaction-parts";

/**
 * The Figma ledger used on Transactions, All Wallet Activity, Wallet Transaction History
 * and Transfer History: a #F9F9F9 card with a title and tools, a white table (checkbox,
 * Reference, Destination, Category, Date, Status, Amount, then › or an export icon),
 * an empty state and the Figma pagination.
 */
export function LedgerSection({
  title,
  tools,
  rows,
  total,
  page,
  pageSize,
  onPageChange,
  isPending,
  isError,
  isFetching,
  filtered,
  emptyBody,
  onOpen,
  trailing = "open",
  className,
}: {
  title: string;
  tools?: React.ReactNode;
  rows: Transaction[];
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  isPending: boolean;
  isError: boolean;
  isFetching: boolean;
  /** A search, tab or filter is narrowing the list (changes the empty copy). */
  filtered: boolean;
  emptyBody: string;
  onOpen: (id: string) => void;
  /** `open`: a › chevron; `export`: Figma Transfer History's per-row receipt download. */
  trailing?: "open" | "export";
  className?: string;
}) {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const someSelected = rows.some((r) => selected.has(r.id));
  const titleId = `ledger-${title.replace(/\W+/g, "-").toLowerCase()}`;

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        "flex flex-col gap-2.5 rounded-[24px] border border-card-border-soft bg-tab-track p-2",
        className,
      )}
    >
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-3 px-2 sm:px-4">
        <h2 id={titleId} className="text-lg leading-[22px] text-text">
          {title}
        </h2>
        {tools && <div className="flex flex-wrap items-center gap-3">{tools}</div>}
      </div>

      <div
        aria-busy={isFetching}
        className="relative overflow-x-auto rounded-[20px] border border-card-border-soft bg-white"
      >
        <table className="w-full min-w-[900px] text-left">
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr className="h-[46px] border-b border-card-border-soft text-xs leading-[15px] text-text-table-header">
              <th scope="col" className="w-[42px] pl-3.5 font-normal">
                <Checkbox
                  aria-label="Select all rows on this page"
                  checked={allSelected ? true : someSelected ? "indeterminate" : false}
                  disabled={rows.length === 0}
                  onCheckedChange={(on) =>
                    setSelected(on === true ? new Set(rows.map((r) => r.id)) : new Set())
                  }
                  className={CHECKBOX}
                />
              </th>
              <th scope="col" className="pl-7 text-[13px] leading-[19px] font-normal">
                Reference
              </th>
              <th scope="col" className="font-normal">
                Destination
              </th>
              <th scope="col" className="font-normal">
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
                <span className="sr-only">{trailing === "export" ? "Receipt" : "Open"}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <LedgerRow
                key={row.id}
                row={row}
                trailing={trailing}
                selected={selected.has(row.id)}
                onSelect={(on) =>
                  setSelected((prev) => {
                    const next = new Set(prev);
                    if (on) next.add(row.id);
                    else next.delete(row.id);
                    return next;
                  })
                }
                onOpen={() => onOpen(row.id)}
              />
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className="flex flex-col items-center gap-1 px-6 py-14 text-center">
            <p className="text-xl leading-7 text-text">
              {isPending
                ? "Loading…"
                : isError
                  ? "We couldn’t load this activity"
                  : filtered
                    ? "No matching entries"
                    : "No activity yet"}
            </p>
            {!isPending && (
              <p className="text-md text-text">
                {isError
                  ? "Please refresh to try again."
                  : filtered
                    ? "Try another search or tab."
                    : emptyBody}
              </p>
            )}
          </div>
        )}
      </div>

      {total > 0 && (
        <Pagination
          page={page}
          pageSize={pageSize}
          total={total}
          itemLabel="activity entries"
          onPageChange={onPageChange}
          className="px-2.5 py-1.5"
        />
      )}
    </section>
  );
}

/** Figma "Select transaction": 14 px, radius 3, #E4E4E4. */
const CHECKBOX =
  "relative z-[1] size-3.5 rounded-[3px] border-card-border-soft shadow-none [&_svg]:size-2.5";

function LedgerRow({
  row,
  trailing,
  selected,
  onSelect,
  onOpen,
}: {
  row: Transaction;
  trailing: "open" | "export";
  selected: boolean;
  onSelect: (on: boolean) => void;
  onOpen: () => void;
}) {
  const kind = transactionKind(row);
  const when = transactionDateTime(row.createdAt);
  const name = transactionName(row);
  const [exporting, setExporting] = useState(false);

  const exportReceipt = async () => {
    setExporting(true);
    try {
      const detail = await bffFetch(endpoints.transactions.detail(row.id), {
        schema: transactionDetailSchema,
      });
      await downloadReceipt(detail);
    } catch {
      toast.error("We couldn’t create the receipt. Please try again.");
    } finally {
      setExporting(false);
    }
  };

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
        {trailing === "export" ? (
          <button
            type="button"
            onClick={() => void exportReceipt()}
            disabled={exporting}
            aria-label={`Download receipt for ${row.reference ?? name}`}
            className="relative z-[1] inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-text hover:bg-ink-100 disabled:opacity-50"
          >
            <ExportGlyph />
          </button>
        ) : (
          <ArrowRight2 size={18} aria-hidden="true" className="inline text-text" />
        )}
      </td>
    </tr>
  );
}

/** Figma search field: 146 × 40, radius 12, #E4E4E4. */
export function LedgerSearch({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  return (
    <label className="flex h-10 w-[146px] items-center gap-3 rounded-[12px] border border-card-border-soft bg-white px-3.5 has-[:focus-visible]:border-brand">
      <SearchNormal1 size={18} aria-hidden="true" className="shrink-0 text-[#464646]/50" />
      <span className="sr-only">{label}</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.currentTarget.value)}
        placeholder="Search"
        className="w-full min-w-0 bg-transparent text-sm leading-5 text-text outline-none placeholder:text-search-placeholder"
      />
    </label>
  );
}

/** Figma filter tabs ("All / Wallet / Beneficiary", "All / Money in / Money out"…). */
export function LedgerTabs<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="flex h-10 items-center rounded-[12px] border border-card-border-soft bg-[#e4e4e4]/30 p-0.5"
    >
      {options.map((t) => (
        <button
          key={t.value}
          type="button"
          role="tab"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={cn(
            "h-9 cursor-pointer rounded-[10px] px-2 text-sm leading-[17px] text-black",
            value === t.value && "bg-white",
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

/** Opens a transaction's details through `?tx=` on the current page. */
export function useTransactionParam() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const set = (id: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (id) next.set("tx", id);
    else next.delete("tx");
    const qs = next.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}` as Route, { scroll: false });
  };
  return { openId: params.get("tx"), open: (id: string) => set(id), close: () => set(null) };
}

/** Debounced search text for the API (300 ms after typing stops). */
export function useDebounced<T>(value: T, ms = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), ms);
    return () => window.clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}

/** Figma "vuesax/linear/export" for row receipts (20 px). */
function ExportGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      <path
        d="M16.44 8.9c3.6.31 5.07 2.16 5.07 6.21v.13c0 4.47-1.79 6.26-6.26 6.26H8.74c-4.47 0-6.26-1.79-6.26-6.26v-.13c0-4.02 1.45-5.87 4.99-6.2M12 15V3.62M15.35 5.85 12 2.5 8.65 5.85"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
