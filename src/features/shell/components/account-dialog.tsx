"use client";

import { useState } from "react";
import type { Route } from "next";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { CloseCircle, Copy, TickCircle } from "iconsax-reactjs";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toaster";
import { dashboardKeys } from "@/features/dashboard/keys";
import { dashboardSummarySchema } from "@/features/dashboard/schemas";
import { mapSalaryAccountStatus } from "@/features/salary-account/status";
import { endpoints } from "@/lib/api/endpoints";
import { bffFetch } from "@/lib/query/browser-fetch";

const NOT_READY: Record<string, string> = {
  not_issued: "Your salary account is issued after identity verification.",
  pending: "Your salary account is being created. This usually takes a few minutes.",
  failed: "We couldn’t create your salary account. Open your profile for details.",
  closed: "Your salary account is closed.",
};

/**
 * Figma account "Modal" (400 × 418, radius 20, Shadow/xl), pinned 28 px from the
 * top-right corner: avatar, name and tier, the salary account number with a copy
 * button, account and bank name, then Log Out / View Profile. Opened from the header's
 * profile button and from "View Account Details" on the dashboard.
 */
export function AccountDialog({
  open,
  onOpenChange,
  fullName,
  avatarUrl,
  onSignOut,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fullName: string;
  avatarUrl?: string | null;
  onSignOut: () => void;
}) {
  const { data, isPending, isError } = useQuery({
    queryKey: dashboardKeys.summary(),
    queryFn: ({ signal }) =>
      bffFetch(endpoints.dashboard.summary(), { schema: dashboardSummarySchema, signal }),
    enabled: open,
    staleTime: 30_000,
  });
  const account = data?.salaryAccount;
  const status = mapSalaryAccountStatus(account?.status);
  // One funding account for now (the primary one), as in Figma; the API may list more.
  const primary = account?.accountNumber
    ? { accountNumber: account.accountNumber, bankName: account.bankName }
    : account?.accounts?.[0];
  const accounts = primary?.accountNumber ? [primary] : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        placement="top-right"
        inset={28}
        overlayClassName="bg-overlay-landing backdrop-blur-md"
        className="gap-0 bg-white p-0 font-dm shadow-[0_20px_24px_-4px_rgb(16_24_40/0.1),0_8px_8px_-4px_rgb(16_24_40/0.04)] sm:max-w-[400px] sm:rounded-[20px]"
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-5">
          <div className="flex items-center gap-3">
            <Avatar
              name={fullName}
              src={avatarUrl}
              decorative
              className="size-[45px] bg-card-border-soft"
            />
            <div className="flex flex-col gap-px">
              <DialogTitle className="text-xl leading-[1.45] font-semibold text-black">
                {fullName}
              </DialogTitle>
              <DialogDescription className="text-sm leading-[1.45] text-text-tertiary">
                {data?.tier ? `Tier ${data.tier}` : "Account details"}
              </DialogDescription>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={() => onOpenChange(false)}
            className="-mt-2.5 -mr-2.5 inline-flex size-11 cursor-pointer items-center justify-center rounded-lg text-ink-500 hover:bg-ink-100"
          >
            <CloseCircle size={24} aria-hidden="true" />
          </button>
        </div>

        <div className="border-t border-[#e4e7ec] p-6">
          {isPending ? (
            <div className="flex flex-col gap-3" aria-busy="true">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-9 w-44" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-5 w-36" />
            </div>
          ) : isError ? (
            <p className="text-sm text-text-muted">We couldn’t load your account details.</p>
          ) : status !== "active" || accounts.length === 0 ? (
            <p className="text-sm text-text-muted">
              {NOT_READY[status] ?? "Your salary account details will show here once it’s ready."}
            </p>
          ) : (
            <dl className="flex flex-col gap-3">
              {accounts.map((item, i) =>
                item.accountNumber ? (
                  <div key={item.accountNumber} className="flex flex-col gap-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <dt className="font-manrope text-sm leading-[1.45] text-text-tertiary">
                          Account Number:
                        </dt>
                        <dd
                          className={
                            i === 0
                              ? "text-[28px] leading-[1.45] font-medium text-black tabular-nums"
                              : "text-lg leading-[1.45] font-medium text-black tabular-nums"
                          }
                        >
                          {item.accountNumber}
                        </dd>
                      </div>
                      <CopyNumber value={item.accountNumber} />
                    </div>
                    {i === 0 && (
                      <div>
                        <dt className="font-manrope text-sm leading-[1.45] text-text-tertiary">
                          Account Name:
                        </dt>
                        <dd className="text-md leading-[1.45] font-medium text-black">
                          {account?.accountName ?? fullName}
                        </dd>
                      </div>
                    )}
                    <div>
                      <dt className="font-manrope text-sm leading-[1.45] text-text-tertiary">
                        Bank Name:
                      </dt>
                      <dd className="text-md leading-[1.45] font-medium text-black">
                        {item.bankName ?? "—"}
                      </dd>
                    </div>
                  </div>
                ) : null,
              )}
            </dl>
          )}
        </div>

        <div className="flex gap-3 border-t border-[#e4e7ec] px-6 pt-6 pb-6 font-sans">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              onOpenChange(false);
              onSignOut();
            }}
            className="h-15! flex-1 rounded-[12px] border border-border-input bg-white text-md font-normal text-[#344054] shadow-xs hover:bg-ink-50"
          >
            Log Out
          </Button>
          <Button asChild className="h-15! flex-1 rounded-[12px] text-md font-medium shadow-xs">
            <Link href={"/settings" as Route} onClick={() => onOpenChange(false)}>
              View Profile
            </Link>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Figma "vuesax/bold/copy" in #009933; confirms with a toast. */
function CopyNumber({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={`Copy account number ${value}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          toast.success("Account number copied");
          window.setTimeout(() => setCopied(false), 2000);
        } catch {
          toast.error("Couldn't copy. Select the number and copy it manually.");
        }
      }}
      className="inline-flex size-10 cursor-pointer items-center justify-center rounded-lg text-[#009933] hover:bg-success-bg"
    >
      {copied ? (
        <TickCircle size={24} variant="Bold" aria-hidden="true" />
      ) : (
        <Copy size={24} variant="Bold" aria-hidden="true" />
      )}
    </button>
  );
}
