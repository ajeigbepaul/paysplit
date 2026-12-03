"use client";

import { useState } from "react";
import type { Route } from "next";
import Link from "next/link";
import { CloseCircle, Copy, Eye, EyeSlash, TickCircle } from "iconsax-reactjs";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "@/components/ui/toaster";
import { SignOutControl } from "@/features/auth/components/sign-out-control";
import { mapSalaryAccountStatus } from "@/features/salary-account/status";
import { formatKobo, type Kobo } from "@/lib/money";

import type { DashboardSummary } from "../schemas";

const NOT_READY: Record<string, string> = {
  not_issued: "Your salary account is issued after identity verification.",
  pending: "Your salary account is being created. This usually takes a few minutes.",
  failed: "We couldn’t create your salary account. Open your profile for details.",
  closed: "Your salary account is closed.",
};

/**
 * Figma "Salary Account Balance": ₦ balance (50 px, bold) with a show/hide eye, the
 * masked account number and name, and "View Account Details", which opens the Figma
 * account card (copy account number, Log Out, View Profile).
 */
export function BalanceSummary({
  account,
  fullName,
  tier,
  avatarUrl,
}: {
  account: DashboardSummary["salaryAccount"];
  fullName: string;
  tier: number | null | undefined;
  avatarUrl?: string | null;
}) {
  const [hidden, setHidden] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const status = mapSalaryAccountStatus(account?.status);
  const balance = formatKobo((account?.balance ?? 0) as Kobo);
  const masked =
    account?.maskedAccountNumber ??
    (account?.accountNumber ? `*****${account.accountNumber.slice(-4)}` : null);

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-md leading-[19px] text-text">Salary Account Balance</h2>
      <div className="flex items-center gap-4">
        <p className="text-[40px] leading-[46px] font-bold text-text tabular-nums sm:text-[50px] sm:leading-[57px]">
          {hidden ? "₦•••••••" : balance}
        </p>
        <button
          type="button"
          onClick={() => setHidden((h) => !h)}
          aria-pressed={hidden}
          aria-label={hidden ? "Show balance" : "Hide balance"}
          className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full text-text hover:bg-ink-100"
        >
          {hidden ? (
            <EyeSlash size={28} aria-hidden="true" />
          ) : (
            <Eye size={28} aria-hidden="true" />
          )}
        </button>
      </div>

      {status === "active" && masked ? (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm leading-[17px] text-text-table-header">
          <span>
            {masked} {account?.accountName ?? fullName}
          </span>
          <Popover>
            <PopoverTrigger className="cursor-pointer font-medium text-text-link underline underline-offset-2 hover:no-underline">
              View Account Details
            </PopoverTrigger>
            <AccountCard
              account={account}
              fullName={fullName}
              tier={tier}
              avatarUrl={avatarUrl}
              onSignOut={() => setSignOutOpen(true)}
            />
          </Popover>
        </p>
      ) : (
        <p className="max-w-[360px] text-sm text-text-table-header">
          {NOT_READY[status] ?? "Your salary account details will show here once it’s ready."}
        </p>
      )}
      <SignOutControl open={signOutOpen} onOpenChange={setSignOutOpen} trigger={null} />
    </div>
  );
}

function AccountCard({
  account,
  fullName,
  tier,
  avatarUrl,
  onSignOut,
}: {
  account: DashboardSummary["salaryAccount"];
  fullName: string;
  tier: number | null | undefined;
  avatarUrl?: string | null;
  onSignOut: () => void;
}) {
  const accounts = account?.accounts?.length
    ? account.accounts
    : [{ accountNumber: account?.accountNumber, bankName: account?.bankName }];

  return (
    <PopoverContent
      align="start"
      aria-label="Account details"
      className="w-[400px] gap-0 rounded-[20px] border-0 p-0 shadow-[0_12px_40px_rgb(0_0_0/0.12)]"
    >
      <div className="flex items-center gap-4 border-b border-border px-6 py-5">
        <Avatar name={fullName} src={avatarUrl} size="lg" decorative className="size-10" />
        <div className="flex-1">
          <p className="text-lg leading-6 font-medium text-text">{fullName}</p>
          {tier ? <p className="text-sm text-text-muted">Tier {tier}</p> : null}
        </div>
        <PopoverClose
          aria-label="Close"
          className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-ink-500 hover:bg-ink-100"
        >
          <CloseCircle size={22} aria-hidden="true" />
        </PopoverClose>
      </div>
      <dl className="flex flex-col gap-4 border-b border-border px-6 py-5">
        {accounts.map((item, i) =>
          item.accountNumber ? (
            <div key={item.accountNumber} className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <dt className="text-sm text-text-muted">Account Number:</dt>
                  <dd
                    className={
                      i === 0
                        ? "text-2xl leading-8 tracking-[0.02em] text-text tabular-nums"
                        : "text-lg leading-7 text-text tabular-nums"
                    }
                  >
                    {item.accountNumber}
                  </dd>
                </div>
                <CopyNumber value={item.accountNumber} />
              </div>
              <div>
                <dt className="text-sm text-text-muted">Bank Name:</dt>
                <dd className="text-md text-text">{item.bankName ?? "—"}</dd>
              </div>
              {i === 0 && (
                <div>
                  <dt className="text-sm text-text-muted">Account Name:</dt>
                  <dd className="text-md text-text">{account?.accountName ?? fullName}</dd>
                </div>
              )}
            </div>
          ) : null,
        )}
      </dl>
      <div className="flex gap-3 p-6">
        <Button
          type="button"
          variant="outline"
          onClick={onSignOut}
          className="h-12! flex-1 rounded-lg border border-border-input bg-white font-normal text-neutral-text hover:bg-ink-50"
        >
          Log Out
        </Button>
        <Button asChild className="h-12! flex-1 rounded-lg font-normal">
          <Link href={"/settings" as Route}>View Profile</Link>
        </Button>
      </div>
    </PopoverContent>
  );
}

/** Figma green copy icon; confirms with a toast. */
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
          setTimeout(() => setCopied(false), 2000);
        } catch {
          toast.error("Couldn't copy. Select the number and copy it manually.");
        }
      }}
      className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg text-amount-credit hover:bg-success-bg"
    >
      {copied ? (
        <TickCircle size={24} variant="Bold" aria-hidden="true" />
      ) : (
        <Copy size={24} variant="Bold" aria-hidden="true" />
      )}
    </button>
  );
}
