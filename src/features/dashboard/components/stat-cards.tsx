import type { Route } from "next";
import Link from "next/link";
import { ArrowRight2, ArrowUp } from "iconsax-reactjs";

import { formatKobo, type Kobo } from "@/lib/money";
import { cn } from "@/lib/utils/cn";

import type { DashboardSummary } from "../schemas";
import { shortDate } from "../view";

/** Figma stat card: 293 × 168, radius 20, a #EAF6FF → transparent wash, padding 20. */
function StatCard({
  title,
  href,
  value,
  footer,
}: {
  title: string;
  href: string;
  value: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <section className="relative flex min-h-[168px] flex-col rounded-[20px] bg-gradient-to-b from-kyc-tint to-kyc-tint/0 p-5">
      <h2 className="flex items-center justify-between text-md leading-[19px] text-text">
        <Link href={href as Route} className="after:absolute after:inset-0 after:rounded-[20px]">
          {title}
        </Link>
        <ArrowRight2 size={20} aria-hidden="true" />
      </h2>
      <p className="mt-auto text-[32px] leading-10 font-semibold text-text tabular-nums">{value}</p>
      <div className="mt-2 flex items-center justify-between gap-2 text-sm leading-[17px] text-text-table-header">
        {footer}
      </div>
    </section>
  );
}

const money = (kobo: number | null | undefined) =>
  formatKobo((kobo ?? 0) as Kobo, { decimals: "auto" });

/** Split Allocation, Total in Wallets and Expected Next Split Run (Figma stat row). */
export function StatCards({ summary }: { summary: DashboardSummary }) {
  const split = summary.splitAllocation;
  const rules = split?.activeRules ?? 0;
  const percent = split?.percentOfSalary ?? 0;
  const wallets = summary.wallets;
  const activeWallets = wallets?.activeCount ?? 0;
  const targets = wallets?.withTargetCount ?? 0;
  const run = summary.nextSplitRun;
  const runDate = shortDate(run?.date);
  const funded = run?.fundStatus === "available" || run?.fundStatus === "funded";

  return (
    <>
      <StatCard
        title="Split Allocation"
        href="/split-rules"
        value={money(split?.amount)}
        footer={
          <>
            <span>
              {rules > 0 ? `${rules} Split${rules === 1 ? "" : "s"} running` : "No set rule"}
            </span>
            <span className="flex items-center gap-1 text-growth">
              <ArrowUp size={16} aria-hidden="true" />
              {rules > 0 ? `${Math.round(percent)}% of Salary` : "-"}
            </span>
          </>
        }
      />
      <StatCard
        title="Total in Wallets"
        href="/destinations"
        value={money(wallets?.total)}
        footer={
          activeWallets > 0 ? (
            <>
              <span>
                {activeWallets} Active wallet{activeWallets === 1 ? "" : "s"}
              </span>
              <span className="text-black">
                {targets} Target wallet{targets === 1 ? "" : "s"}
              </span>
            </>
          ) : (
            <>
              <span>Active wallets</span>
              <span className="text-black">No wallet created</span>
            </>
          )
        }
      />
      <StatCard
        title="Expected Next Split Run"
        href="/split-rules"
        value={runDate ?? "-"}
        footer={
          <>
            <span>Fund Status:</span>
            <span
              className={cn(
                "rounded-[20px] px-1.5 py-1 text-xs leading-[1.4] font-medium",
                funded ? "bg-success-bg text-success-text" : "bg-error-bg text-error-text",
              )}
            >
              {funded ? "Available" : "Unavailable"}
            </span>
          </>
        }
      />
    </>
  );
}
