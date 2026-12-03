"use client";

import { useState } from "react";
import type { Route } from "next";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Add, Edit2, Eye, Trash } from "iconsax-reactjs";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toaster";
import { deleteBeneficiaryAction } from "@/features/beneficiaries/actions";
import { beneficiaryKeys } from "@/features/beneficiaries/keys";
import {
  beneficiariesQuerySchema,
  beneficiaryPageSchema,
  type Beneficiary,
} from "@/features/beneficiaries/schemas";
import type { Category } from "@/features/categories/schemas";
import {
  LedgerSearch,
  LedgerSection,
  LedgerTabs,
  useDebounced,
  useTransactionParam,
} from "@/features/transactions/components/ledger";
import { CategoryChip } from "@/features/transactions/components/transaction-parts";
import { TransactionDetailsDialog } from "@/features/transactions/components/transaction-details-dialog";
import { transactionPageSchema } from "@/features/transactions/schemas";
import { walletKeys } from "@/features/wallets/keys";
import { walletActivityQuerySchema, walletListSchema } from "@/features/wallets/schemas";
import { endpoints } from "@/lib/api/endpoints";
import { bffFetch } from "@/lib/query/browser-fetch";
import { cn } from "@/lib/utils/cn";

import { BeneficiaryFormDialog, useDestinationsRefresh, WalletFormDialog } from "./create-flows";
import { ConfirmDeleteDialog, EditBeneficiaryDialog } from "./manage-dialogs";
import { WalletCard } from "./wallet-card";
import { nextSplitLabel } from "../view";

const PAGE_SIZE = 10;
type Tab = "wallets" | "beneficiaries";

/**
 * Figma "Destinations": one 32 px-radius panel with Wallets / Beneficiary tabs and the
 * matching create button. Wallets shows the wallet cards and All Wallet Activity;
 * Beneficiary shows All Beneficiary with search, All / Active / Paused and actions.
 * The tab lives in `?tab=`.
 */
export function DestinationsView({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const tab: Tab = params.get("tab") === "beneficiaries" ? "beneficiaries" : "wallets";
  const [creating, setCreating] = useState(false);

  const setTab = (next: Tab) => {
    const q = new URLSearchParams();
    if (next === "beneficiaries") q.set("tab", "beneficiaries");
    const qs = q.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}` as Route, { scroll: false });
  };

  return (
    <>
      <PageHeader
        title="Destinations"
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Destinations" }]}
        className="px-5 py-5 sm:px-9"
      />
      <div className="mx-3 mb-6 flex flex-col gap-6 rounded-[32px] border border-card-border-soft bg-white p-3 sm:mx-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Destination type"
            className="inline-flex rounded-[14px] bg-tab-track p-[3px]"
          >
            {(
              [
                ["wallets", "Wallets"],
                ["beneficiaries", "Beneficiary"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={tab === value}
                onClick={() => setTab(value)}
                className={cn(
                  "h-[37px] cursor-pointer rounded-[12px] border border-transparent px-3 text-sm leading-[1.5] text-text-tertiary",
                  tab === value && "border-white bg-tab-active font-medium text-black",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <Button
            type="button"
            onClick={() => setCreating(true)}
            leadingIcon={<Add size={16} aria-hidden="true" />}
            className="h-[37px]! gap-2 rounded-[12px] px-3.5 text-sm leading-[1.3] font-normal"
          >
            {tab === "wallets" ? "Create Wallet" : "Add beneficiary"}
          </Button>
        </div>

        {tab === "wallets" ? <WalletsTab /> : <BeneficiariesTab categories={categories} />}
      </div>

      <WalletFormDialog
        open={creating && tab === "wallets"}
        onOpenChange={setCreating}
        categories={categories}
      />
      <BeneficiaryFormDialog
        open={creating && tab === "beneficiaries"}
        onOpenChange={setCreating}
        categories={categories}
      />
    </>
  );
}

const MONEY_TABS = [
  { value: "all", label: "All" },
  { value: "in", label: "Money in" },
  { value: "out", label: "Money out" },
] as const;

function WalletsTab() {
  const wallets = useQuery({
    queryKey: walletKeys.list(),
    queryFn: ({ signal }) =>
      bffFetch(endpoints.wallets.list(), { schema: walletListSchema, signal }),
  });
  const [direction, setDirection] = useState<"all" | "in" | "out">("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const term = useDebounced(search.trim());
  const query = walletActivityQuerySchema.parse({
    page,
    limit: PAGE_SIZE,
    direction,
    search: term || undefined,
  });
  const activity = useQuery({
    queryKey: walletKeys.activity(query),
    queryFn: ({ signal }) =>
      bffFetch(endpoints.wallets.activity(), {
        query: { ...query, direction: direction === "all" ? undefined : direction },
        schema: transactionPageSchema,
        signal,
      }),
    placeholderData: keepPreviousData,
  });
  const tx = useTransactionParam();

  return (
    <>
      {wallets.isPending ? (
        <div className="grid gap-6 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-[330px] rounded-[24px]" />
          ))}
        </div>
      ) : wallets.isError ? (
        <p className="py-10 text-center text-sm text-text-muted">
          We couldn’t load your wallets. Please refresh to try again.
        </p>
      ) : wallets.data.length === 0 ? (
        <div className="flex flex-col items-center gap-1 rounded-[24px] bg-tab-track py-14 text-center">
          <p className="text-xl leading-7 text-text">No wallet yet</p>
          <p className="text-md text-text">Create a wallet for each goal, like rent or savings.</p>
        </div>
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {wallets.data.map((wallet) => (
            <li key={wallet.id}>
              <WalletCard wallet={wallet} />
            </li>
          ))}
        </ul>
      )}

      <LedgerSection
        title="All Wallet Activity"
        rows={activity.data?.items ?? []}
        total={activity.data?.total ?? 0}
        page={page}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
        isPending={activity.isPending}
        isError={activity.isError}
        isFetching={activity.isFetching}
        filtered={Boolean(term) || direction !== "all"}
        emptyBody="Money moving in and out of your wallets will show here."
        onOpen={tx.open}
        tools={
          <>
            <LedgerSearch
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              label="Search wallet activity"
            />
            <LedgerTabs
              label="Direction"
              options={MONEY_TABS}
              value={direction}
              onChange={(v) => {
                setDirection(v);
                setPage(1);
              }}
            />
          </>
        }
      />
      <TransactionDetailsDialog id={tx.openId} onClose={tx.close} />
    </>
  );
}

const STATUS_TABS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
] as const;

function BeneficiariesTab({ categories }: { categories: Category[] }) {
  const [status, setStatus] = useState<"all" | "active" | "paused">("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const term = useDebounced(search.trim());
  const query = beneficiariesQuerySchema.parse({
    page,
    limit: PAGE_SIZE,
    status,
    search: term || undefined,
  });
  const { data, isPending, isError, isFetching } = useQuery({
    queryKey: beneficiaryKeys.list(query),
    queryFn: ({ signal }) =>
      bffFetch(endpoints.beneficiaries.list(), {
        query: { ...query, status: status === "all" ? undefined : status },
        schema: beneficiaryPageSchema,
        signal,
      }),
    placeholderData: keepPreviousData,
  });
  const rows = data?.items ?? [];
  const [editing, setEditing] = useState<Beneficiary | null>(null);
  const [deleting, setDeleting] = useState<Beneficiary | null>(null);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const refresh = useDestinationsRefresh();
  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const someSelected = rows.some((r) => selected.has(r.id));
  const filtered = Boolean(term) || status !== "all";

  return (
    <section
      aria-labelledby="beneficiaries-title"
      className="flex flex-col gap-2.5 rounded-[24px] border border-card-border-soft bg-tab-track p-2"
    >
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-3 px-2 sm:px-4">
        <h2 id="beneficiaries-title" className="text-lg leading-[22px] text-text">
          All Beneficiary
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <LedgerSearch
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            label="Search beneficiaries"
          />
          <LedgerTabs
            label="Status"
            options={STATUS_TABS}
            value={status}
            onChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
          />
        </div>
      </div>

      <div
        aria-busy={isFetching}
        className="relative overflow-x-auto rounded-[20px] border border-card-border-soft bg-white"
      >
        <table className="w-full min-w-[900px] text-left">
          <caption className="sr-only">All beneficiaries</caption>
          <thead>
            <tr className="h-[46px] border-b border-card-border-soft text-xs leading-[15px] text-text-table-header">
              <th scope="col" className="w-[42px] pl-3.5 font-normal">
                <Checkbox
                  aria-label="Select all beneficiaries on this page"
                  checked={allSelected ? true : someSelected ? "indeterminate" : false}
                  disabled={rows.length === 0}
                  onCheckedChange={(on) =>
                    setSelected(on === true ? new Set(rows.map((r) => r.id)) : new Set())
                  }
                  className={CHECKBOX}
                />
              </th>
              <th scope="col" className="pl-7 text-[13px] leading-[19px] font-normal">
                Recipient / Entity
              </th>
              <th scope="col" className="font-normal">
                Bank Name
              </th>
              <th scope="col" className="font-normal">
                Account Number
              </th>
              <th scope="col" className="font-normal">
                Category
              </th>
              <th scope="col" className="font-normal">
                Next split
              </th>
              <th scope="col" className="pr-5 text-right font-normal">
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                data-selected={selected.has(row.id) || undefined}
                className="h-[50px] border-b border-card-border-soft text-sm leading-[17px] text-text last:border-0 hover:bg-ink-50 data-[selected]:bg-kyc-tint/40"
              >
                <td className="pl-3.5">
                  <Checkbox
                    aria-label={`Select ${row.accountName ?? "beneficiary"}`}
                    checked={selected.has(row.id)}
                    onCheckedChange={(on) =>
                      setSelected((prev) => {
                        const next = new Set(prev);
                        if (on === true) next.add(row.id);
                        else next.delete(row.id);
                        return next;
                      })
                    }
                    className={CHECKBOX}
                  />
                </td>
                <td className="pl-7">
                  <span className="flex items-center gap-2">
                    <span className="max-w-[320px] truncate" title={row.accountName ?? undefined}>
                      {row.accountName ?? "—"}
                    </span>
                    {row.status === "paused" && (
                      <span className="rounded-full bg-neutral-bg px-2 py-0.5 text-xs text-neutral-text">
                        Paused
                      </span>
                    )}
                  </span>
                </td>
                <td>{row.bankName ?? "—"}</td>
                <td className="tabular-nums">
                  {row.maskedAccountNumber ?? row.accountNumber ?? "—"}
                </td>
                <td>
                  <CategoryChip name={row.category?.name} />
                </td>
                <td className="font-medium text-black">
                  {row.status === "paused" ? "—" : (nextSplitLabel(row.nextSplitDate) ?? "—")}
                </td>
                <td className="pr-4">
                  <span className="flex items-center justify-end gap-1">
                    <Link
                      href={`/destinations/beneficiaries/${row.id}` as Route}
                      aria-label={`View ${row.accountName ?? "beneficiary"}`}
                      className={ICON_BUTTON}
                    >
                      <Eye size={20} aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      aria-label={`Edit ${row.accountName ?? "beneficiary"}`}
                      onClick={() => setEditing(row)}
                      className={ICON_BUTTON}
                    >
                      <Edit2 size={20} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${row.accountName ?? "beneficiary"}`}
                      onClick={() => setDeleting(row)}
                      className={cn(ICON_BUTTON, "text-error-text")}
                    >
                      <Trash size={20} aria-hidden="true" />
                    </button>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className="flex flex-col items-center gap-1 px-6 py-14 text-center">
            <p className="text-xl leading-7 text-text">
              {isPending
                ? "Loading…"
                : isError
                  ? "We couldn’t load your beneficiaries"
                  : filtered
                    ? "No matching beneficiaries"
                    : "No beneficiary yet"}
            </p>
            {!isPending && (
              <p className="text-md text-text">
                {isError
                  ? "Please refresh to try again."
                  : filtered
                    ? "Try another search or tab."
                    : "Add the people and accounts you pay from your salary."}
              </p>
            )}
          </div>
        )}
      </div>
      {data && data.total > 0 && (
        <Pagination
          page={page}
          pageSize={PAGE_SIZE}
          total={data.total}
          itemLabel="beneficiaries"
          onPageChange={setPage}
          className="px-2.5 py-1.5"
        />
      )}

      <EditBeneficiaryDialog
        beneficiary={editing}
        categories={categories}
        onClose={() => setEditing(null)}
      />
      <ConfirmDeleteDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.accountName ?? "beneficiary"}?`}
        body="Their split rule is deleted too. Past transfers stay in your history."
        onConfirm={async () => {
          if (!deleting) return null;
          const res = await deleteBeneficiaryAction({ id: deleting.id });
          if (!res.ok) return res.error.message;
          toast.success("Beneficiary deleted");
          refresh();
          return null;
        }}
      />
    </section>
  );
}

const CHECKBOX =
  "relative z-[1] size-3.5 rounded-[3px] border-card-border-soft shadow-none [&_svg]:size-2.5";
const ICON_BUTTON =
  "inline-flex size-9 cursor-pointer items-center justify-center rounded-lg text-text hover:bg-ink-100";
