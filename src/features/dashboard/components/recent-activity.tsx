"use client";

import { useDeferredValue, useState } from "react";
import type { Route } from "next";
import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowRight2, MoneyRecive, MoneySend, SearchNormal1 } from "iconsax-reactjs";

import { Checkbox } from "@/components/ui/checkbox";
import { statusConfig } from "@/components/ui/status-pill";
import { transactionKeys } from "@/features/transactions/keys";
import {
  transactionPageSchema,
  transactionsQuerySchema,
  type Transaction,
} from "@/features/transactions/schemas";
import { mapDirection, mapTransactionStatus } from "@/features/transactions/status";
import { endpoints } from "@/lib/api/endpoints";
import { formatKobo, type Kobo } from "@/lib/money";
import { bffFetch } from "@/lib/query/browser-fetch";
import { cn } from "@/lib/utils/cn";

import { shortDate } from "../view";

type Tab = "all" | "wallet" | "beneficiary";
const TABS: { value: Tab; label: string }[] = [
  { value: "all", label: "All Transactions" },
  { value: "wallet", label: "Wallets" },
  { value: "beneficiary", label: "Beneficiaries" },
];

type Page = ReturnType<typeof transactionPageSchema.parse>;

/**
 * Figma "Recent Activity & Splits": the latest five transactions with search and
 * All / Wallets / Beneficiaries tabs (`GET /transactions?limit=5`), each row opening
 * its receipt; "View Full Ledger" goes to Transactions.
 */
export function RecentActivity({ initial, limit }: { initial: Page | null; limit: number }) {
  const [tab, setTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const term = useDeferredValue(search.trim());
  const query = transactionsQuerySchema.parse({ type: tab, search: term || undefined, limit });
  const pristine = tab === "all" && !term;

  const { data, isError, isFetching } = useQuery({
    queryKey: transactionKeys.list(query),
    queryFn: ({ signal }) =>
      bffFetch(endpoints.transactions.list(), {
        query: { limit, type: tab, search: term || undefined },
        schema: transactionPageSchema,
        signal,
      }),
    initialData: pristine && initial ? initial : undefined,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  const rows = data?.items ?? [];
  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const someSelected = rows.some((r) => selected.has(r.id));
  const toggle = (id: string, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  return (
    <section
      aria-labelledby="activity-title"
      className="flex flex-col rounded-[24px] border border-card-border-soft bg-tab-track p-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-1 pb-2">
        <h2 id="activity-title" className="text-lg leading-[22px] text-text">
          Recent Activity &amp; Splits
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex h-[39px] w-[146px] items-center gap-2 rounded-[12px] border border-card-border-soft bg-white px-3 has-[:focus-visible]:border-brand">
            <SearchNormal1 size={18} aria-hidden="true" className="shrink-0 text-text-muted" />
            <span className="sr-only">Search recent activity</span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.currentTarget.value)}
              placeholder="Search"
              className="w-full min-w-0 bg-transparent text-sm leading-5 text-text outline-none placeholder:text-search-placeholder"
            />
          </label>
          <div
            role="tablist"
            aria-label="Filter activity"
            className="flex h-[39px] items-center rounded-[12px] border border-card-border-soft bg-[#e4e4e4]/30 p-[1.5px]"
          >
            {TABS.map((t) => (
              <button
                key={t.value}
                type="button"
                role="tab"
                aria-selected={tab === t.value}
                onClick={() => setTab(t.value)}
                className={cn(
                  "h-9 cursor-pointer rounded-[10px] px-3 text-sm leading-[17px] text-black",
                  tab === t.value && "bg-white shadow-xs",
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
        <table className="w-full min-w-[640px] text-left">
          <caption className="sr-only">Recent activity and splits</caption>
          <thead>
            <tr className="border-b border-card-border-soft text-xs leading-[15px] text-text-table-header">
              <th scope="col" className="w-[42px] py-4 pl-[14px] font-normal">
                <Checkbox
                  aria-label="Select all shown activity"
                  checked={allSelected ? true : someSelected ? "indeterminate" : false}
                  disabled={rows.length === 0}
                  onCheckedChange={(on) =>
                    setSelected(on === true ? new Set(rows.map((r) => r.id)) : new Set())
                  }
                  className={ROW_CHECKBOX}
                />
              </th>
              <th scope="col" className="pl-[14px] text-[13px] leading-[19px] font-normal">
                Destination / Rule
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
                onSelect={(on) => toggle(row.id, on)}
              />
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className="flex flex-col items-center gap-1 px-6 py-10 text-center">
            <p className="text-xl leading-7 text-text">
              {isError ? "We couldn’t load your activity" : term ? "No matches" : "No activity yet"}
            </p>
            <p className="text-md text-text">
              {isError
                ? "Please refresh to try again."
                : term
                  ? "Try another name or reference."
                  : "Activities will be displayed here."}
            </p>
          </div>
        )}
      </div>

      {rows.length > 0 && (
        <div className="flex items-center justify-between px-4 pt-3 pb-1 text-sm">
          <p className="leading-[17px] text-text-footnote">
            Showing {rows.length} of {data?.total ?? rows.length} activity entries
          </p>
          <Link
            href={"/transactions" as Route}
            className="flex items-center gap-1 leading-[17px] text-text-link hover:underline"
          >
            View Full Ledger
            <ArrowRight2 size={14} aria-hidden="true" />
          </Link>
        </div>
      )}
    </section>
  );
}

/** Figma row checkbox: 13 px, radius 2.5, #E4E4E4 border. */
const ROW_CHECKBOX =
  "relative z-[1] size-[13px] rounded-[2.5px] border-card-border-soft shadow-none [&_svg]:size-2.5";

function Row({
  row,
  selected,
  onSelect,
}: {
  row: Transaction;
  selected: boolean;
  onSelect: (on: boolean) => void;
}) {
  const direction = mapDirection(row.direction, row.signedAmount);
  const status = mapTransactionStatus(row.status);
  const name =
    row.destination?.name ?? row.description ?? row.narration ?? row.reference ?? "Transaction";
  const amount = Math.abs(row.signedAmount ?? row.amount ?? 0);
  const DirectionIcon = direction === "in" ? MoneyRecive : MoneySend;
  return (
    <tr
      data-selected={selected || undefined}
      className="relative border-b border-card-border-soft text-sm leading-[17px] text-text last:border-0 hover:bg-ink-50 data-[selected]:bg-kyc-tint/40"
    >
      <td className="py-3 pl-[14px]">
        <Checkbox
          aria-label={`Select ${name}`}
          checked={selected}
          onCheckedChange={(on) => onSelect(on === true)}
          className={ROW_CHECKBOX}
        />
      </td>
      <td className="pl-[14px]">
        <span className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-5 items-center justify-center rounded-[3px] bg-brand/5 text-brand"
          >
            <DirectionIcon size={14} />
          </span>
          <Link
            href={`/transactions/${row.id}` as Route}
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {name}
          </Link>
        </span>
      </td>
      <td>
        {row.category?.name ? (
          <span className="rounded-[8px] border border-card-border-soft bg-tab-track px-3 py-1 text-black">
            {row.category.name}
          </span>
        ) : (
          <span className="text-text-muted">—</span>
        )}
      </td>
      <td className="whitespace-nowrap">{shortDate(row.createdAt) ?? "—"}</td>
      <td>
        {status === "unknown" ? (
          <span className="text-text-muted">{row.status ?? "—"}</span>
        ) : (
          <StatusBadge status={status} />
        )}
      </td>
      <td className="font-medium whitespace-nowrap text-text-link tabular-nums">
        {direction === "out" ? "-" : direction === "in" ? "+" : ""}
        {formatKobo(amount as Kobo, { decimals: "auto" })}
      </td>
      <td className="pr-4 text-right">
        <ArrowRight2 size={20} aria-hidden="true" className="inline" />
      </td>
    </tr>
  );
}

const BADGE_TONES: Record<string, string> = {
  success: "bg-success-bg text-success-text",
  warning: "bg-warning-bg text-warning-text",
  error: "bg-error-bg text-error-text",
  info: "bg-info-bg text-info-text",
  neutral: "bg-neutral-bg text-neutral-text",
};

/** Figma table badge: text only, 12/140 % medium, padding 4 × 8, radius 12.5. */
function StatusBadge({ status }: { status: keyof typeof statusConfig }) {
  const config = statusConfig[status];
  return (
    <span
      className={cn(
        "inline-flex rounded-[12.5px] px-2 py-1 text-xs leading-[1.4] font-medium",
        BADGE_TONES[config.tone],
      )}
    >
      {config.label}
    </span>
  );
}
