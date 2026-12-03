import type { Route } from "next";
import Link from "next/link";
import { ArrowRight2 } from "iconsax-reactjs";

import { formatKobo, type Kobo } from "@/lib/money";

import type { DashboardSummary } from "../schemas";
import { percentOf } from "../view";

const money = (kobo: number) => formatKobo(kobo as Kobo, { decimals: "auto" });

const R = 92;
const C = 2 * Math.PI * R;

/**
 * Figma "Salary Partition": a ring over the monthly salary. Wallets run anticlockwise
 * from 12 o'clock (blue), beneficiaries clockwise (black), the remainder is the grey
 * track; "Salary Remaining" sits in a dashed inner circle. Wallets and Beneficiaries
 * totals below link to Destinations.
 */
export function SalaryPartitionCard({ partition }: { partition: DashboardSummary["partition"] }) {
  const baseline = partition?.baselineSalary ?? 0;
  const wallets = partition?.toWallets ?? 0;
  const beneficiaries = partition?.toBeneficiaries ?? 0;
  const remaining = partition?.remaining ?? Math.max(0, baseline - wallets - beneficiaries);
  const left = partition?.remainingPercent ?? percentOf(remaining, baseline);
  const walletArc = (percentOf(wallets, baseline) / 100) * C;
  const beneficiaryArc = (percentOf(beneficiaries, baseline) / 100) * C;

  return (
    <section
      aria-labelledby="partition-title"
      className="flex flex-col rounded-[24px] border border-card-border-soft bg-tab-track p-2"
    >
      <div className="flex items-center justify-between px-4 pt-3 pb-4">
        <h2 id="partition-title" className="text-lg leading-[22px] text-text">
          Salary Partition
        </h2>
        <Link
          href={"/split-rules" as Route}
          className="flex items-center gap-1 text-md leading-[19px] text-text-link hover:underline"
        >
          See rules
          <ArrowRight2 size={16} aria-hidden="true" />
        </Link>
      </div>
      <div className="flex flex-1 flex-col rounded-[20px] border border-card-border-soft bg-white px-4 pt-8 pb-5">
        <div
          role="img"
          aria-label={`${money(wallets)} to wallets, ${money(beneficiaries)} to beneficiaries, ${money(remaining)} (${Math.round(left)}%) of the salary remaining`}
          className="relative mx-auto flex size-[200px] items-center justify-center"
        >
          <svg viewBox="0 0 200 200" className="absolute inset-0" aria-hidden="true">
            <circle cx="100" cy="100" r={R} fill="none" stroke="#e4e4e4" strokeWidth="6" />
            {beneficiaryArc > 0 && (
              <circle
                cx="100"
                cy="100"
                r={R}
                fill="none"
                stroke="var(--color-text)"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={`${beneficiaryArc} ${C}`}
                transform="rotate(-90 100 100)"
              />
            )}
            {walletArc > 0 && (
              <circle
                cx="100"
                cy="100"
                r={R}
                fill="none"
                stroke="var(--color-brand)"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={`${walletArc} ${C}`}
                transform="rotate(-90 100 100) scale(1 -1) translate(0 -200)"
              />
            )}
            <circle cx="100" cy="100" r="74" fill="white" stroke="#d9d9d9" strokeDasharray="4 4" />
          </svg>
          <div className="relative flex flex-col items-center gap-1 text-center">
            <span className="text-[10px] leading-3 font-medium text-black">Salary Remaining</span>
            <span className="text-[22px] leading-[27px] font-semibold text-text tabular-nums">
              {money(remaining)}
            </span>
            <span className="text-[10px] leading-3 text-growth">{Math.round(left)}% Left</span>
          </div>
        </div>
        <ul className="mt-auto grid grid-cols-2 gap-2 pt-8 sm:gap-4">
          <Total label="Wallets" amount={wallets} tone="bg-brand" href="/destinations" />
          <Total
            label="Beneficiaries"
            amount={beneficiaries}
            tone="bg-text"
            href="/destinations?tab=beneficiaries"
          />
        </ul>
      </div>
    </section>
  );
}

function Total({
  label,
  amount,
  tone,
  href,
}: {
  label: string;
  amount: number;
  tone: string;
  href: string;
}) {
  return (
    <li>
      <Link
        href={href as Route}
        className="group flex min-w-0 items-center gap-2 rounded-lg py-1 pr-1 hover:bg-ink-50 sm:gap-3"
      >
        <span aria-hidden="true" className={`h-10 w-1 shrink-0 rounded-full ${tone}`} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-base truncate leading-[22px] font-medium text-text tabular-nums sm:text-lg">
            {money(amount)}
          </span>
          <span className="text-xs leading-[15px] text-text-table-header">{label}</span>
        </span>
        <ArrowRight2 size={18} aria-hidden="true" className="shrink-0 text-text" />
      </Link>
    </li>
  );
}
