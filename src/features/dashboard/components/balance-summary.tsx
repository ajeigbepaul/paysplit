"use client";

import { useState } from "react";
import { Eye, EyeSlash } from "iconsax-reactjs";

import { SignOutControl } from "@/features/auth/components/sign-out-control";
import { AccountDialog } from "@/features/shell/components/account-dialog";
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
 * account modal (top-right, as in Figma) with copy, Log Out and View Profile.
 */
export function BalanceSummary({
  account,
  fullName,
  avatarUrl,
}: {
  account: DashboardSummary["salaryAccount"];
  fullName: string;
  avatarUrl?: string | null;
}) {
  const [hidden, setHidden] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const status = mapSalaryAccountStatus(account?.status);
  const balance = formatKobo((account?.balance ?? 0) as Kobo);
  const masked =
    account?.maskedAccountNumber ??
    (account?.accountNumber ? `*****${account.accountNumber.slice(-4)}` : null);

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-md leading-[19px] text-text">Salary Account Balance</h2>
      <div className="flex items-center gap-4">
        <p className="font-arimo text-[40px] leading-[46px] font-bold text-text tabular-nums sm:text-[50px] sm:leading-[57px]">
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
          <button
            type="button"
            onClick={() => setAccountOpen(true)}
            aria-haspopup="dialog"
            className="cursor-pointer font-medium text-text-link underline underline-offset-2 hover:no-underline"
          >
            View Account Details
          </button>
        </p>
      ) : (
        <p className="max-w-[360px] text-sm text-text-table-header">
          {NOT_READY[status] ?? "Your salary account details will show here once it’s ready."}
        </p>
      )}
      <AccountDialog
        open={accountOpen}
        onOpenChange={setAccountOpen}
        fullName={fullName}
        avatarUrl={avatarUrl}
        onSignOut={() => setSignOutOpen(true)}
      />
      <SignOutControl open={signOutOpen} onOpenChange={setSignOutOpen} trigger={null} />
    </div>
  );
}
