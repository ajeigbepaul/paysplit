"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format, subDays, startOfMonth } from "date-fns";
import { ArrowDown, ArrowUp } from "iconsax-reactjs";

import { Select } from "@/components/ui/select";
import { endpoints } from "@/lib/api/endpoints";
import { formatKobo, type Kobo } from "@/lib/money";
import { bffFetch } from "@/lib/query/browser-fetch";
import { cn } from "@/lib/utils/cn";

import { dashboardKeys } from "../keys";
import { cashFlowSchema, type CashFlow, type CashFlowQuery } from "../schemas";
import { chartScale, compactNaira, toChartBars, type ChartBar } from "../view";

type Range = "9m" | "month" | "30d";

const RANGES: { value: Range; label: string }[] = [
  { value: "9m", label: "Last 9 months" },
  { value: "month", label: "This month" },
  { value: "30d", label: "Last 30 days" },
];

/** API dates are Lagos calendar days; the browser's local day is close enough for a range. */
function rangeQuery(range: Range, today = new Date()): CashFlowQuery {
  const day = (d: Date) => format(d, "yyyy-MM-dd");
  const span = (from: Date) => ({ from: day(from), to: day(today) }) as CashFlowQuery;
  if (range === "month") return span(startOfMonth(today));
  if (range === "30d") return span(subDays(today, 29));
  return {};
}

const money = (kobo: number) => formatKobo(kobo as Kobo, { decimals: "auto" });

/**
 * Figma "Salary Allocation & Split Cash Flow": period inflow with the month-on-month
 * change, a legend, a range picker and bars per bucket: money to wallets above the zero
 * line (blue), to beneficiaries below it (black). Hover or focus a bucket for its values.
 */
export function CashFlowCard({ initial }: { initial: CashFlow | null }) {
  const [range, setRange] = useState<Range>("9m");
  const query = rangeQuery(range);
  const { data, isError, isFetching } = useQuery({
    queryKey: dashboardKeys.cashFlow(query),
    queryFn: ({ signal }) =>
      bffFetch(endpoints.dashboard.cashFlow(), { query, schema: cashFlowSchema, signal }),
    initialData: range === "9m" && initial ? initial : undefined,
    staleTime: 60_000,
  });

  const bars = data ? toChartBars(data) : [];
  const inflow = data?.totals?.inflow ?? bars.reduce((sum, b) => sum + b.inflow, 0);
  const change = data?.monthOverMonth?.changePercent ?? null;

  return (
    <section aria-labelledby="cash-flow-title" className="flex flex-col p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-3">
          <h2 id="cash-flow-title" className="text-md leading-[19px] text-text">
            Salary Allocation &amp; Split Cash Flow
          </h2>
          <p className="flex items-baseline gap-3">
            <span className="text-[32px] leading-[39px] font-medium text-text tabular-nums">
              {money(inflow)}
            </span>
            {change !== null && (
              <span
                className={cn(
                  "text-xs leading-[15px]",
                  change >= 0 ? "text-growth" : "text-decline",
                )}
              >
                {change >= 0 ? "+" : ""}
                {Math.round(change)}%
              </span>
            )}
            <span className="text-xs leading-[15px] text-text-table-header">
              {change !== null ? "from last month" : "salary received"}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-6">
          <ul
            className="flex items-center gap-5 text-sm leading-[17px] text-text"
            aria-label="Legend"
          >
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="size-[7px] rounded-full bg-brand" />
              Wallets
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="size-[7px] rounded-full bg-text" />
              Beneficiaries
            </li>
          </ul>
          <Select
            aria-label="Cash flow period"
            value={range}
            onValueChange={(v) => setRange(v as Range)}
            options={RANGES}
            className="h-[39px] w-[162px] rounded-[12px] border-card-border-soft bg-[#faf9f6] text-sm leading-[17px] text-text"
          />
        </div>
      </div>

      {/* Phones: the chart keeps a readable width and scrolls sideways inside the card. */}
      <div
        aria-busy={isFetching}
        className={cn("-mx-5 mt-5 overflow-x-auto px-5", isFetching && "opacity-60")}
      >
        {isError && !data ? (
          <p className="py-16 text-center text-sm text-text-muted">
            We couldn’t load the cash flow. Please refresh to try again.
          </p>
        ) : (
          <Chart bars={bars} />
        )}
      </div>
    </section>
  );
}

function Chart({ bars }: { bars: ChartBar[] }) {
  const { max, ticks } = chartScale(bars);
  const latest = [...bars].reverse().find((b) => b.wallets > 0 || b.beneficiaries > 0)?.key;
  const [active, setActive] = useState<string | null>(null);
  const shown = active ?? latest ?? null;
  // Each side of the zero line is half the plot.
  const pct = (kobo: number) => `${Math.min(50, (kobo / max) * 50)}%`;
  const axis = [...ticks, 0, ...ticks.toReversed().map((t) => -t)];

  return (
    <div className="flex min-w-[560px] gap-3 md:min-w-0">
      {/* Y axis: ₦max … ₦0 … -₦max. */}
      <ol
        aria-hidden="true"
        className="flex h-[296px] w-11 shrink-0 flex-col justify-between text-right text-[11px] leading-[13px] whitespace-nowrap text-text-table-header"
      >
        {axis.map((tick) => (
          <li key={tick} className="leading-none">
            {compactNaira(tick)}
          </li>
        ))}
      </ol>
      <div className="relative flex-1">
        <ul
          aria-label="Monthly split cash flow"
          className="relative flex h-[296px] border-l border-card-border-soft"
        >
          {/* Zero line. */}
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-1/2 border-t border-dashed border-text/70"
          />
          {bars.map((bar, i) => {
            const isActive = bar.key === shown;
            return (
              <li
                key={bar.key}
                className={cn(
                  "relative flex-1 has-[:focus-visible]:bg-kyc-tint/40",
                  i < bars.length - 1 && "border-r border-dashed border-card-border-soft",
                )}
              >
                {/* The whole column is the hover/focus target for its tooltip. */}
                <button
                  type="button"
                  aria-label={`${bar.label}: ${money(bar.wallets)} to wallets, ${money(bar.beneficiaries)} to beneficiaries`}
                  onMouseEnter={() => setActive(bar.key)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(bar.key)}
                  onBlur={() => setActive(null)}
                  className="absolute inset-0 z-[1] cursor-default outline-none"
                />
                {/* Wallets: above zero. */}
                <span
                  aria-hidden="true"
                  style={{ height: pct(bar.wallets) }}
                  className={cn(
                    "absolute bottom-1/2 left-1/2 w-[81%] max-w-[77px] -translate-x-1/2",
                    bar.wallets === 0 && "hidden",
                    isActive
                      ? "rounded-t-[14px] bg-brand"
                      : "border-t-2 border-brand bg-gradient-to-b from-kyc-tint to-white/0",
                  )}
                />
                {/* Beneficiaries: below zero. */}
                <span
                  aria-hidden="true"
                  style={{ height: pct(bar.beneficiaries) }}
                  className={cn(
                    "absolute top-1/2 left-1/2 w-[81%] max-w-[77px] -translate-x-1/2",
                    bar.beneficiaries === 0 && "hidden",
                    isActive
                      ? "rounded-b-[14px] bg-text"
                      : "border-b-2 border-text bg-gradient-to-b from-white/0 to-[#f4f4f3]",
                  )}
                />
                {isActive && (bar.wallets > 0 || bar.beneficiaries > 0) && (
                  <Tooltip bar={bar} flip={i >= bars.length - 2} />
                )}
              </li>
            );
          })}
        </ul>
        <ol aria-hidden="true" className="mt-3 flex">
          {bars.map((bar) => (
            <li
              key={bar.key}
              className="flex-1 text-center text-sm leading-[17px] text-text-table-header"
            >
              {bar.label}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** Figma tooltip: 165 × 96, white, radius 12, the bucket and both amounts. */
function Tooltip({ bar, flip }: { bar: ChartBar; flip: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute top-[22%] z-10 w-[170px] rounded-[12px] border border-card-border-soft bg-white px-3 py-3 shadow-sm",
        flip ? "right-[calc(100%-4px)]" : "left-[calc(100%-4px)]",
      )}
    >
      <p className="text-xs leading-[15px] text-text-table-header">{bar.label}</p>
      <p className="mt-2 flex items-center gap-2 text-sm leading-[17px] font-medium text-black tabular-nums">
        <span className="size-[7px] rounded-full bg-brand" />+{money(bar.wallets)}
        <ArrowUp size={10} className="text-growth" />
      </p>
      <p className="mt-1.5 flex items-center gap-2 text-sm leading-[17px] font-medium text-black tabular-nums">
        <span className="size-[7px] rounded-full bg-text" />-{money(bar.beneficiaries)}
        <ArrowDown size={10} className="text-decline" />
      </p>
    </div>
  );
}
