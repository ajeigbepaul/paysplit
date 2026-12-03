"use client";

import { useState } from "react";
import type { Route } from "next";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { Add, Edit2, Pause, Play, Trash } from "iconsax-reactjs";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toaster";
import { useDestinationsRefresh } from "@/features/destinations/components/create-flows";
import { ConfirmDeleteDialog } from "@/features/destinations/components/manage-dialogs";
import { RunNowButton } from "@/features/split-runs/components/run-now-dialog";
import { RuleDialog } from "@/features/destinations/components/rule-dialog";
import { LedgerSearch, LedgerTabs, useDebounced } from "@/features/transactions/components/ledger";
import { endpoints } from "@/lib/api/endpoints";
import { formatKobo, type Kobo } from "@/lib/money";
import { bffFetch } from "@/lib/query/browser-fetch";
import { cn } from "@/lib/utils/cn";

import { deleteSplitRuleAction, setSplitRuleStatusAction } from "../actions";
import { splitRuleKeys } from "../keys";
import {
  splitRulePageSchema,
  splitRuleSchema,
  splitRulesQuerySchema,
  splitRulesSummarySchema,
  type SplitRule,
  type SplitRulesSummary,
} from "../schemas";
import { ruleDateLabel, ruleDestinationLabel, ruleMethodLabel, segmentColor } from "../view";

const PAGE_SIZE = 10;
const STATUS_TABS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
] as const;

const money = (kobo: number | null | undefined) =>
  formatKobo((kobo ?? 0) as Kobo, { decimals: "auto" });

/** Re-reads rules, destinations and the dashboard after a rule changes. */
function useRulesRefresh() {
  const queryClient = useQueryClient();
  const refreshDestinations = useDestinationsRefresh();
  return () => {
    void queryClient.invalidateQueries({ queryKey: splitRuleKeys.all });
    refreshDestinations();
  };
}

/**
 * Figma "Split Rules": the salary baseline and allocation bar, then All Salary Rules
 * with search, All / Active / Paused, and pause / edit / delete per rule. "Add New Rule"
 * and `?rule=<id>` (from a destination's "Reconfigure Rule") open the rule form.
 */
export function SplitRulesView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const ruleParam = params.get("rule");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<SplitRule | null>(null);
  const refresh = useRulesRefresh();

  // A destination's "Reconfigure Rule" links here with `?rule=<id>`.
  const linked = useQuery({
    queryKey: splitRuleKeys.detail(ruleParam ?? ""),
    queryFn: ({ signal }) =>
      bffFetch(endpoints.splitRules.detail(ruleParam ?? ""), { schema: splitRuleSchema, signal }),
    enabled: Boolean(ruleParam),
  });
  const editingRule = editing ?? (ruleParam ? (linked.data ?? null) : null);

  const closeRule = () => {
    setCreating(false);
    setEditing(null);
    if (ruleParam) router.replace(pathname as Route, { scroll: false });
    refresh();
  };

  return (
    <>
      <PageHeader
        title="Split Rules"
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Split Rules" }]}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <RunNowButton onCompleted={refresh} />
            <Button
              type="button"
              onClick={() => setCreating(true)}
              leadingIcon={<Add size={16} aria-hidden="true" />}
              className="h-15! gap-2 rounded-[12px] px-4 text-sm leading-[1.3] font-normal"
            >
              Add New Rule
            </Button>
          </div>
        }
        className="px-5 py-5 sm:px-9"
      />
      <div className="mx-3 mb-6 flex flex-col gap-4 rounded-[32px] border border-card-border-soft bg-white px-3 pt-3 pb-4 sm:mx-5 sm:px-4 sm:pt-4 sm:pb-5">
        <SummaryCard />
        <RulesTable onEdit={setEditing} />
      </div>

      <RuleDialog target={creating ? {} : null} rule={editingRule} onClose={closeRule} />
    </>
  );
}

/**
 * Figma "Card and balance": padding 30, gap 34, radius 20, #EAF6FF → transparent.
 * Monthly Salary Baseline (28/34), Total Allocated and Spend Account Remainder (18/22),
 * then Allocation Progress, the striped bar and its legend.
 */
function SummaryCard() {
  const { data, isPending, isError } = useQuery({
    queryKey: splitRuleKeys.summary(),
    queryFn: ({ signal }) =>
      bffFetch(endpoints.splitRules.summary(), { schema: splitRulesSummarySchema, signal }),
  });

  return (
    <section
      aria-label="Allocation summary"
      className="flex flex-col gap-[34px] rounded-[20px] bg-[linear-gradient(180deg,#eaf6ff_0%,rgb(234_246_255/0)_100%)] p-5 sm:p-[30px]"
    >
      {isPending ? (
        <div className="flex flex-col gap-6" aria-busy="true">
          <Skeleton className="h-14 w-48" />
          <Skeleton className="h-[83px] w-full" />
        </div>
      ) : isError || !data ? (
        <p className="text-sm text-text-muted">We couldn’t load your allocation summary.</p>
      ) : (
        <SummaryBody summary={data} />
      )}
    </section>
  );
}

function SummaryBody({ summary }: { summary: SplitRulesSummary }) {
  const baseline = summary.baselineSalary ?? 0;
  const allocated = summary.totalAllocated ?? 0;
  const remainder = summary.remainder ?? Math.max(0, baseline - allocated);
  const percent =
    summary.allocatedPercent ?? (baseline > 0 ? Math.round((allocated / baseline) * 1000) / 10 : 0);
  const segments = summary.segments ?? [];

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="flex flex-col gap-1.5">
          <p className="text-xs leading-[15px] text-text-table-header">Monthly Salary Baseline</p>
          <p className="text-[28px] leading-[34px] font-medium text-text tabular-nums">
            {summary.baselineSalary === null ? "—" : money(baseline)}
          </p>
        </div>
        <dl className="flex gap-7">
          <div className="flex flex-col gap-1">
            <dt className="text-xs leading-[15px] text-text-table-header">Total Allocated</dt>
            <dd className="text-lg leading-[22px] font-medium text-text tabular-nums">
              {money(allocated)}
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-xs leading-[15px] text-text-table-header">
              Spend Account Remainder
            </dt>
            <dd
              className={cn(
                "text-lg leading-[22px] font-medium tabular-nums",
                summary.overAllocated ? "text-error-text" : "text-[#0f9523]",
              )}
            >
              {money(remainder)}
            </dd>
          </div>
        </dl>
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-x-12 gap-y-1 text-sm leading-[17px]">
          <p className="text-[#696969]">
            Allocation Progress:
            <span className="font-medium text-[#121212]">{percent}% of Salary</span>
          </p>
          <p className="text-[#696969] tabular-nums">
            {summary.overAllocated
              ? `${money(allocated - baseline)} over your salary`
              : `${money(remainder)} unallocated`}
          </p>
        </div>
        <div className="flex h-[41px] items-center">
          <AllocationBar summary={summary} />
        </div>
        <ul className="flex flex-wrap gap-x-[18px] gap-y-2">
          {segments.map((segment, index) => (
            <li
              key={segment.ruleId ?? index}
              className="flex items-center gap-2 text-sm leading-[17px] text-text"
            >
              <span
                aria-hidden="true"
                style={{ backgroundColor: segmentColor(segment.color, segment.ruleId ?? index) }}
                className="size-2.5 rounded-full"
              />
              {segment.destinationName ?? segment.name ?? "Rule"}
            </li>
          ))}
          <li className="flex items-center gap-2 text-sm leading-[17px] text-text">
            <span aria-hidden="true" className="size-2.5 rounded-full bg-[#d7d7d7]" />
            Spend Balance
          </li>
        </ul>
      </div>
    </>
  );
}

/**
 * Figma allocation bar: a 26 px track (#ECECEC at 67 %, radius 8) with one segment per
 * rule, each its colour crossed by lighter 3 px diagonal lines at 40 %.
 */
function AllocationBar({ summary }: { summary: SplitRulesSummary }) {
  const baseline = summary.baselineSalary ?? 0;
  const segments = (summary.segments ?? []).map((segment, index) => ({
    key: segment.ruleId ?? String(index),
    label: segment.destinationName ?? segment.name ?? "Rule",
    color: segmentColor(segment.color, segment.ruleId ?? index),
    width:
      segment.percent ??
      (baseline > 0 && segment.amount ? Math.round((segment.amount / baseline) * 1000) / 10 : 0),
  }));
  const total = segments.reduce((sum, s) => sum + s.width, 0);
  const scale = total > 100 ? 100 / total : 1;

  return (
    <div
      role="img"
      aria-label={`${summary.allocatedPercent ?? Math.round(total)}% of salary allocated`}
      className="flex h-[26px] w-full overflow-hidden rounded-[8px] bg-[rgb(236_236_236/0.67)]"
    >
      {segments.map((segment) => (
        <span
          key={segment.key}
          title={segment.label}
          style={{
            width: `${segment.width * scale}%`,
            backgroundColor: segment.color,
            backgroundImage: `repeating-linear-gradient(-45deg, color-mix(in srgb, color-mix(in srgb, ${segment.color} 88%, white) 40%, transparent) 0 3px, transparent 3px 11px)`,
          }}
          className="h-full shrink-0"
        />
      ))}
    </div>
  );
}

function RulesTable({ onEdit }: { onEdit: (rule: SplitRule) => void }) {
  const [status, setStatus] = useState<"all" | "active" | "paused">("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const term = useDebounced(search.trim());
  const query = splitRulesQuerySchema.parse({
    page,
    limit: PAGE_SIZE,
    status,
    search: term || undefined,
  });
  const { data, isPending, isError, isFetching } = useQuery({
    queryKey: splitRuleKeys.list(query),
    queryFn: ({ signal }) =>
      bffFetch(endpoints.splitRules.list(), {
        query: { ...query, status: status === "all" ? undefined : status },
        schema: splitRulePageSchema,
        signal,
      }),
    placeholderData: keepPreviousData,
  });
  const rows = data?.items ?? [];
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [deleting, setDeleting] = useState<SplitRule | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);
  const refresh = useRulesRefresh();
  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const someSelected = rows.some((r) => selected.has(r.id));
  const filtered = Boolean(term) || status !== "all";

  const toggleStatus = async (rule: SplitRule) => {
    const next = rule.status === "paused" ? "active" : "paused";
    setToggling(rule.id);
    const res = await setSplitRuleStatusAction({ id: rule.id, status: next });
    setToggling(null);
    if (!res.ok) return toast.error(res.error.message);
    toast.success(next === "paused" ? `${rule.name} paused` : `${rule.name} resumed`);
    refresh();
  };

  return (
    <section
      aria-labelledby="rules-title"
      className="flex flex-col gap-2.5 rounded-[24px] border border-card-border-soft bg-tab-track p-2"
    >
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-3 px-2 sm:px-4">
        <h2 id="rules-title" className="text-lg leading-[22px] text-text">
          All Salary Rules
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <LedgerSearch
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            label="Search rules"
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
        <table className="w-full min-w-[1000px] text-left">
          <caption className="sr-only">All salary rules, in priority order</caption>
          <thead>
            <tr className="h-[46px] border-b border-card-border-soft text-xs leading-[15px] text-text-table-header">
              <th scope="col" className="w-[42px] pl-3.5 font-normal">
                <Checkbox
                  aria-label="Select all rules on this page"
                  checked={allSelected ? true : someSelected ? "indeterminate" : false}
                  disabled={rows.length === 0}
                  onCheckedChange={(on) =>
                    setSelected(on === true ? new Set(rows.map((r) => r.id)) : new Set())
                  }
                  className={CHECKBOX}
                />
              </th>
              <th scope="col" className="pl-7 text-[13px] leading-[19px] font-normal">
                Rule Name
              </th>
              <th scope="col" className="font-normal">
                Destination
              </th>
              <th scope="col" className="font-normal">
                Method
              </th>
              <th scope="col" className="font-normal">
                Date Created
              </th>
              <th scope="col" className="font-normal">
                Allocated This Month
              </th>
              <th scope="col" className="pr-5 font-normal">
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((rule) => {
              const paused = rule.status === "paused";
              const name = rule.name;
              return (
                <tr
                  key={rule.id}
                  data-selected={selected.has(rule.id) || undefined}
                  className="h-[50px] border-b border-card-border-soft text-sm leading-[17px] text-text last:border-0 hover:bg-ink-50 data-[selected]:bg-kyc-tint/40"
                >
                  <td className="pl-3.5">
                    <Checkbox
                      aria-label={`Select ${name}`}
                      checked={selected.has(rule.id)}
                      onCheckedChange={(on) =>
                        setSelected((prev) => {
                          const next = new Set(prev);
                          if (on === true) next.add(rule.id);
                          else next.delete(rule.id);
                          return next;
                        })
                      }
                      className={CHECKBOX}
                    />
                  </td>
                  <td className="pl-7">
                    <span className="flex items-center gap-2">
                      <span className="max-w-[280px] truncate" title={name}>
                        {name}
                      </span>
                      {paused && (
                        <span className="rounded-full bg-neutral-bg px-2 py-0.5 text-xs text-neutral-text">
                          Paused
                        </span>
                      )}
                    </span>
                  </td>
                  <td>
                    <span
                      className="block max-w-[330px] truncate"
                      title={ruleDestinationLabel(rule) ?? undefined}
                    >
                      {ruleDestinationLabel(rule) ?? "—"}
                    </span>
                  </td>
                  <td className="tabular-nums">{ruleMethodLabel(rule)}</td>
                  <td className="whitespace-nowrap tabular-nums">
                    {ruleDateLabel(rule.createdAt) ?? "—"}
                  </td>
                  <td className="font-medium text-black tabular-nums">
                    {money(rule.allocatedThisMonth)}
                  </td>
                  <td className="pr-4">
                    <span className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        aria-label={paused ? `Resume ${name}` : `Pause ${name}`}
                        title={paused ? "Resume" : "Pause"}
                        disabled={toggling === rule.id}
                        onClick={() => void toggleStatus(rule)}
                        className={cn(ICON_BUTTON, "disabled:opacity-50")}
                      >
                        {paused ? (
                          <Play size={20} aria-hidden="true" />
                        ) : (
                          <Pause size={20} aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        aria-label={`Edit ${name}`}
                        title="Edit"
                        onClick={() => onEdit(rule)}
                        className={ICON_BUTTON}
                      >
                        <Edit2 size={20} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${name}`}
                        title="Delete"
                        onClick={() => setDeleting(rule)}
                        className={cn(ICON_BUTTON, "text-error-text")}
                      >
                        <Trash size={20} aria-hidden="true" />
                      </button>
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className="flex flex-col items-center gap-1 px-6 py-14 text-center">
            <p className="text-xl leading-7 text-text">
              {isPending
                ? "Loading…"
                : isError
                  ? "We couldn’t load your rules"
                  : filtered
                    ? "No matching rules"
                    : "No split rule yet"}
            </p>
            {!isPending && (
              <p className="text-md text-text">
                {isError
                  ? "Please refresh to try again."
                  : filtered
                    ? "Try another search or tab."
                    : "Add a rule to send part of each salary to a wallet or beneficiary."}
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
          itemLabel="rules"
          onPageChange={setPage}
          className="px-2.5 py-1.5"
        />
      )}

      <ConfirmDeleteDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name ?? "rule"}?`}
        body="Future salaries won’t be split by this rule. Past splits and transactions stay in your history."
        onConfirm={async () => {
          if (!deleting) return null;
          const res = await deleteSplitRuleAction({ id: deleting.id });
          if (!res.ok) return res.error.message;
          toast.success("Split rule deleted");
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
