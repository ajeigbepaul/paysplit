"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CloseCircle } from "iconsax-reactjs";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { statusConfig } from "@/components/ui/status-pill";
import { toast } from "@/components/ui/toaster";
import { endpoints } from "@/lib/api/endpoints";
import { formatKobo, type Kobo } from "@/lib/money";
import { bffFetch } from "@/lib/query/browser-fetch";

import { transactionKeys } from "../keys";
import { receiptPng } from "../receipt-image";
import { transactionDetailSchema, type TransactionDetail } from "../schemas";
import { mapDirection, mapTransactionStatus } from "../status";
import { kindLabel, transactionKind, transactionName, transactionTimestamp } from "../view";
import { StatusBadge } from "./transaction-parts";

type Row = { label: string; value: string; strong?: boolean };

/** The modal rows: Figma's four, then PRD FR-23 fields when the API has them (G-36). */
function detailRows(tx: TransactionDetail): Row[] {
  const kind = transactionKind(tx);
  const rows: Row[] = [
    {
      label: kind === "salary" ? "Sender / Source" : "Recipient / Destination",
      value: (kind === "salary" ? tx.source?.name : tx.destination?.name) ?? transactionName(tx),
      strong: true,
    },
    {
      label: kind === "salary" ? "Source Type" : "Destination Type",
      value: kindLabel(kind),
      strong: true,
    },
    { label: "Timestamp", value: transactionTimestamp(tx.createdAt) ?? "—" },
    { label: "Settlement Reference", value: tx.reference ? `Ref: ${tx.reference}` : "—" },
  ];
  const extra = tx as Record<string, unknown>;
  if (tx.destination?.bankName || tx.destination?.accountNumber) {
    rows.push({
      label: "Destination Account",
      value: [tx.destination?.bankName, tx.destination?.accountNumber].filter(Boolean).join(" · "),
    });
  }
  if (typeof tx.fee === "number" && tx.fee > 0) {
    rows.push({ label: "Fee", value: formatKobo(tx.fee as Kobo, { decimals: "auto" }) });
  }
  if (typeof extra.providerReference === "string") {
    rows.push({ label: "Provider Reference", value: extra.providerReference });
  }
  if (typeof extra.ruleName === "string") {
    rows.push({ label: "Split Rule", value: extra.ruleName });
  }
  return rows;
}

function headline(tx: TransactionDetail) {
  const status = mapTransactionStatus(tx.status);
  const incoming = mapDirection(tx.direction, tx.signedAmount) === "in";
  if (status === "pending") return incoming ? "Amount Being Received" : "Amount Being Disbursed";
  if (status === "failed" || status === "reversed") return "Transaction Amount";
  return incoming ? "Total Received Amount" : "Total Disbursed Amount";
}

const STATUS_COLOURS: Record<string, { text: string; background: string }> = {
  success: { text: "#589e67", background: "#eef5f0" },
  pending: { text: "#b54708", background: "#fef0c7" },
  failed: { text: "#af4b4b", background: "#f7eded" },
  reversed: { text: "#475467", background: "#f2f4f7" },
};

/**
 * "Export" (Figma): downloads the receipt as a PNG drawn from the record shown
 * (PRD FR-23: "download or share available receipts"), with no print dialog.
 */
export async function downloadReceipt(tx: TransactionDetail) {
  const status = mapTransactionStatus(tx.status);
  const colours = STATUS_COLOURS[status] ?? STATUS_COLOURS.reversed!;
  const blob = await receiptPng({
    headline: headline(tx),
    amount: formatKobo(Math.abs(tx.amount ?? tx.signedAmount ?? 0) as Kobo, { decimals: "auto" }),
    status: {
      label: status === "unknown" ? (tx.status ?? "Unknown") : statusConfig[status].label,
      ...colours,
    },
    rows: detailRows(tx),
    reference: tx.reference ?? tx.id,
    generatedAt: transactionTimestamp(new Date().toISOString()) ?? "",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `paysplit-receipt-${tx.reference ?? tx.id}.png`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Figma "vuesax/broken/export" (16 px, #444). */
function ExportGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
      <path
        d="M16.44 8.9c3.6.31 5.07 2.16 5.07 6.21v.13c0 4.47-1.79 6.26-6.26 6.26H8.74c-4.47 0-6.26-1.79-6.26-6.26v-.13c0-4.02 1.45-5.87 4.99-6.2M12 15V3.62M15.35 5.85 12 2.5 8.65 5.85"
        stroke="#444"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Figma "Transaction Details" (480 wide, square corners, Shadow/xl), flush in the
 * top-right corner of the page over a blurred backdrop: white header with
 * the title and close, a #F6F8FC body holding a white receipt card (amount, status,
 * then the detail rows), and an Export action. Reads `GET /transactions/{id}`.
 */
export function TransactionDetailsDialog({
  id,
  onClose,
}: {
  id: string | null;
  onClose: () => void;
}) {
  const [exporting, setExporting] = useState(false);
  const { data, isError, isPending } = useQuery({
    queryKey: transactionKeys.detail(id ?? ""),
    queryFn: ({ signal }) =>
      bffFetch(endpoints.transactions.detail(id ?? ""), {
        schema: transactionDetailSchema,
        signal,
      }),
    enabled: Boolean(id),
  });

  return (
    <Dialog open={Boolean(id)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        hideClose
        placement="top-right"
        inset={0}
        overlayClassName="bg-overlay-landing backdrop-blur-md"
        className="gap-0 overflow-hidden bg-white p-0 font-dm shadow-[0_20px_24px_-4px_rgb(16_24_40/0.1),0_8px_8px_-4px_rgb(16_24_40/0.04)] sm:max-w-[480px] sm:rounded-none"
      >
        <div className="flex items-center justify-between px-6 pt-6 pb-5">
          <DialogTitle className="text-lg leading-7 font-medium text-[#101828]">
            Transaction Details
          </DialogTitle>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-2.5 inline-flex size-11 cursor-pointer items-center justify-center rounded-lg text-ink-500 hover:bg-ink-100"
          >
            <CloseCircle size={24} aria-hidden="true" />
          </button>
        </div>

        <div className="bg-[#f6f8fc] p-6">
          <div className="bg-white">
            {isPending && id ? (
              <div className="flex flex-col items-center gap-3 p-6" aria-busy="true">
                <Skeleton className="h-3.5 w-40" />
                <Skeleton className="h-12 w-48" />
                <Skeleton className="h-6 w-16 rounded-full" />
              </div>
            ) : isError || !data ? (
              <DialogDescription className="p-6 text-center text-sm text-text-muted">
                We couldn’t load this transaction. Please try again.
              </DialogDescription>
            ) : (
              <>
                <div className="flex flex-col items-center gap-[3px] border-b border-card-border-soft p-6 text-center">
                  <DialogDescription className="text-sm leading-[14px] text-[#19213d]">
                    {headline(data)}
                  </DialogDescription>
                  <p className="text-[40px] leading-[52px] font-bold text-black tabular-nums">
                    {formatKobo(Math.abs(data.amount ?? data.signedAmount ?? 0) as Kobo, {
                      decimals: "auto",
                    })}
                  </p>
                  <StatusBadge status={data.status} />
                </div>
                <dl className="flex flex-col gap-5 border-b border-card-border-soft p-6">
                  {detailRows(data).map((row) => (
                    <div
                      key={row.label}
                      className="flex justify-between gap-5 text-sm leading-[1.5]"
                    >
                      <dt className="shrink-0 whitespace-nowrap text-[#727272]">{row.label}</dt>
                      <dd
                        className={
                          row.strong
                            ? "text-right font-semibold text-[#121212]"
                            : "text-right text-[#121212]"
                        }
                      >
                        {row.value}
                      </dd>
                    </div>
                  ))}
                  {typeof (data as Record<string, unknown>).failureReason === "string" && (
                    <p className="rounded-lg bg-error-bg px-3 py-2 text-sm text-error-text">
                      {(data as Record<string, string>).failureReason}
                    </p>
                  )}
                </dl>
              </>
            )}
          </div>
        </div>

        <div className="border-t border-[#e4e7ec] px-6 pt-6 pb-6">
          <div className="flex justify-end">
            <button
              type="button"
              disabled={!data || exporting}
              onClick={() => {
                if (!data) return;
                setExporting(true);
                downloadReceipt(data)
                  .catch(() => toast.error("We couldn’t create the receipt. Please try again."))
                  .finally(() => setExporting(false));
              }}
              className="inline-flex h-[41px] cursor-pointer items-center gap-2 rounded-lg bg-white px-4 text-sm leading-[1.5] font-medium text-black hover:bg-ink-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ExportGlyph />
              {exporting ? "Exporting…" : "Export"}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
