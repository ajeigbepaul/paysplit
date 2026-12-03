"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Flash } from "iconsax-reactjs";

import { Alert } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { salaryAccountKeys } from "@/features/salary-account/keys";
import { salaryAccountSchema } from "@/features/salary-account/schemas";
import { StatusBadge } from "@/features/transactions/components/transaction-parts";
import { endpoints } from "@/lib/api/endpoints";
import { formatKobo, type Kobo } from "@/lib/money";
import { bffFetch } from "@/lib/query/browser-fetch";

import { runSplitNowAction } from "../actions";
import { splitRunKeys } from "../keys";
import { splitRunDetailSchema, type SplitRunDetail } from "../schemas";
import { isSplitRunSettled } from "../status";
import { skipReasonLabel, summarizeRun, type RunSummary } from "../view";

const money = (kobo: number | null | undefined) =>
  kobo == null ? "—" : formatKobo(kobo as Kobo, { decimals: "auto" });

const OUTCOME_TITLE: Record<RunSummary["outcome"], string> = {
  completed: "Split complete",
  processing: "Split in progress",
  partial: "Split partly completed",
  failed: "Split failed",
};

const OUTCOME_BODY: Record<RunSummary["outcome"], string> = {
  completed: "Every rule ran. Your wallets and beneficiaries have been paid.",
  processing:
    "Wallet allocations are done. Transfers to beneficiaries can take a few minutes; this updates by itself.",
  partial: "Some rules ran and some didn't. See which below.",
  failed: "Nothing was moved. Check the details below and try again later.",
};

/**
 * "Run Now" (PRD must-have, Project Scope §4): splits the current salary-account balance
 * by the active rules, in priority order. Figma has no design for it (FIGMA-GAPS G-03), so
 * it reuses the confirm dialog from Destinations. It confirms first and is never retried
 * (no idempotency keys upstream, A13); the result polls while beneficiary transfers are
 * still processing (ADR-0005).
 */
export function RunNowButton({ onCompleted }: { onCompleted?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant="secondary"
        onClick={() => setOpen(true)}
        leadingIcon={<Flash size={16} aria-hidden="true" />}
        className="h-15! gap-2 rounded-[12px] border border-brand px-4 text-sm leading-[1.3] font-normal"
      >
        Run Now
      </Button>
      <RunNowDialog open={open} onOpenChange={setOpen} onCompleted={onCompleted} />
    </>
  );
}

function RunNowDialog({
  open,
  onOpenChange,
  onCompleted,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCompleted?: () => void;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  /** `undefined` before running; `null` when the API ran it but sent no body. */
  const [run, setRun] = useState<SplitRunDetail | null | undefined>(undefined);

  const account = useQuery({
    queryKey: salaryAccountKeys.detail(),
    queryFn: ({ signal }) =>
      bffFetch(endpoints.salaryAccount.get(), { schema: salaryAccountSchema, signal }),
    enabled: open && run === undefined,
  });
  const balance = account.data?.availableBalance ?? account.data?.balance ?? null;

  const close = (next: boolean) => {
    if (next) return onOpenChange(true);
    if (pending) return;
    onOpenChange(false);
    // Reset after the close animation.
    setTimeout(() => {
      setRun(undefined);
      setError(null);
    }, 200);
  };

  const confirm = () =>
    startTransition(async () => {
      setError(null);
      const result = await runSplitNowAction({});
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      setRun(result.data);
      void queryClient.invalidateQueries();
      router.refresh();
      onCompleted?.();
    });

  return (
    <AlertDialog open={open} onOpenChange={close}>
      <AlertDialogContent
        placement="top-right"
        inset={28}
        className="w-[calc(100%-2rem)] max-w-[440px] items-stretch gap-0 rounded-[20px] bg-white p-0 text-left shadow-[0_20px_24px_-4px_rgb(16_24_40/0.1),0_8px_8px_-4px_rgb(16_24_40/0.04)]"
      >
        {run === undefined ? (
          <>
            <div className="flex flex-col gap-1 px-6 pt-6 pb-5">
              <AlertDialogTitle className="text-lg leading-7 font-medium text-[#101828]">
                Run split now?
              </AlertDialogTitle>
              <AlertDialogDescription className="mt-0 text-sm leading-5 text-[#475467]">
                PaySplit will split your salary account balance across your active rules, in
                priority order. Wallet allocations happen straight away; transfers to beneficiaries
                can take a few minutes. This can&rsquo;t be undone.
              </AlertDialogDescription>
              <dl className="mt-4 flex items-center justify-between rounded-[12px] bg-tab-track px-4 py-3">
                <dt className="text-sm text-[#475467]">Salary account balance</dt>
                <dd className="text-md font-medium text-text tabular-nums">
                  {account.isPending ? "…" : money(balance)}
                </dd>
              </dl>
              {error && (
                <Alert variant="error" live className="mt-3">
                  {error}
                </Alert>
              )}
            </div>
            <div className="border-t border-[#e4e7ec] p-6">
              <AlertDialogFooter className="grid-cols-2 gap-3">
                <AlertDialogCancel
                  disabled={pending}
                  className="h-15! rounded-[12px] border border-border-input bg-white text-md font-normal text-[#344054] shadow-xs hover:bg-ink-50"
                >
                  Cancel
                </AlertDialogCancel>
                <Button
                  type="button"
                  loading={pending}
                  onClick={confirm}
                  className="h-15! rounded-[12px] text-md font-medium shadow-xs"
                >
                  Run split
                </Button>
              </AlertDialogFooter>
            </div>
          </>
        ) : (
          <RunResult run={run} onDone={() => close(false)} />
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}

function RunResult({ run: initial, onDone }: { run: SplitRunDetail | null; onDone: () => void }) {
  // Poll the run while any beneficiary transfer is still processing.
  const { data: run } = useQuery({
    queryKey: splitRunKeys.detail(initial?.id ?? ""),
    queryFn: ({ signal }) =>
      bffFetch(endpoints.splitRuns.detail(initial?.id ?? ""), {
        schema: splitRunDetailSchema,
        signal,
      }),
    enabled: Boolean(initial?.id),
    initialData: initial ?? undefined,
    refetchInterval: (query) =>
      query.state.data && !isSplitRunSettled(query.state.data) ? 5000 : false,
  });

  const summary = run ? summarizeRun(run) : null;

  return (
    <>
      <div className="flex max-h-[70vh] flex-col gap-1 overflow-y-auto px-6 pt-6 pb-5">
        <AlertDialogTitle className="text-lg leading-7 font-medium text-[#101828]">
          {summary ? OUTCOME_TITLE[summary.outcome] : "Split started"}
        </AlertDialogTitle>
        <AlertDialogDescription className="mt-0 text-sm leading-5 text-[#475467]">
          {summary
            ? OUTCOME_BODY[summary.outcome]
            : "Your split is running. Its transfers will appear in your transactions."}
        </AlertDialogDescription>

        {summary && (
          <>
            <dl className="mt-4 flex items-center justify-between rounded-[12px] bg-tab-track px-4 py-3">
              <dt className="text-sm text-[#475467]">Total allocated</dt>
              <dd className="text-md font-medium text-text tabular-nums">
                {money(summary.totalAllocated)}
              </dd>
            </dl>
            {summary.fees != null && summary.fees > 0 && (
              <p className="mt-1.5 px-1 text-xs text-[#475467]">
                Plus {money(summary.fees)} in transfer fees.
              </p>
            )}

            {summary.legs.length > 0 && (
              <ul aria-label="Allocations" className="mt-3 flex flex-col">
                {summary.legs.map((leg) => (
                  <li
                    key={leg.id}
                    className="flex items-center justify-between gap-3 border-b border-card-border-soft py-2.5 last:border-0"
                  >
                    <span className="min-w-0 truncate text-sm text-text">{leg.name}</span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span className="text-sm font-medium text-text tabular-nums">
                        {money(leg.amount)}
                      </span>
                      <StatusBadge status={leg.rawStatus} />
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {summary.skipped.length > 0 && (
              <div className="mt-3">
                <p className="text-sm font-medium text-text">Skipped</p>
                <ul aria-label="Skipped rules" className="mt-1 flex flex-col">
                  {summary.skipped.map((rule) => (
                    <li
                      key={rule.key}
                      className="flex items-center justify-between gap-3 py-1.5 text-sm"
                    >
                      <span className="min-w-0 truncate text-text">{rule.name}</span>
                      <span className="shrink-0 text-[#475467]">
                        {skipReasonLabel(rule.reason)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
      <div className="border-t border-[#e4e7ec] p-6">
        <AlertDialogFooter className="grid-cols-2 gap-3">
          <Link
            href="/transactions"
            onClick={onDone}
            className="inline-flex h-15 items-center justify-center rounded-[12px] border border-border-input bg-white text-md text-[#344054] shadow-xs hover:bg-ink-50"
          >
            View transactions
          </Link>
          <Button
            type="button"
            onClick={onDone}
            className="h-15! rounded-[12px] text-md font-medium shadow-xs"
          >
            Done
          </Button>
        </AlertDialogFooter>
      </div>
    </>
  );
}
