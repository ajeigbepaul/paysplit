"use client";

import { ArrowLeft2, ArrowRight2 } from "iconsax-reactjs";

import { cn } from "@/lib/utils/cn";

export interface PaginationProps {
  /** 1-based current page. */
  page: number;
  pageSize: number;
  /** Total number of items across all pages. */
  total: number;
  onPageChange: (page: number) => void;
  /** Noun for the summary, e.g. "transactions". */
  itemLabel?: string;
  className?: string;
}

type PageItem = number | "ellipsis-start" | "ellipsis-end";

/** 1 … 4 5 6 … 20 — always shows first, last and the current page's neighbours. */
export function pageItems(page: number, pageCount: number): PageItem[] {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const items: PageItem[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(pageCount - 1, page + 1);
  if (start > 2) items.push("ellipsis-start");
  for (let p = start; p <= end; p += 1) items.push(p);
  if (end < pageCount - 1) items.push("ellipsis-end");
  items.push(pageCount);
  return items;
}

const pageButton =
  "inline-flex size-9 cursor-pointer items-center justify-center rounded-lg text-sm font-medium tabular-nums transition-colors disabled:cursor-not-allowed disabled:opacity-40 sm:size-10";

/** Figma table footer: "Showing 11–20 of 45" + previous / pages / next. */
export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  itemLabel = "results",
  className,
}: PaginationProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, page), pageCount);
  const from = total === 0 ? 0 : (current - 1) * pageSize + 1;
  const to = Math.min(total, current * pageSize);

  return (
    <div className={cn("flex flex-col items-center justify-between gap-3 sm:flex-row", className)}>
      <p className="text-sm text-text-muted tabular-nums" aria-live="polite">
        Showing {from === to ? to : `${from}–${to}`} of {total} {itemLabel}
      </p>
      {pageCount > 1 && (
        <nav aria-label="Pagination">
          <ul className="flex items-center gap-0.5 sm:gap-1">
            <li>
              <button
                type="button"
                className={cn(pageButton, "text-text hover:bg-ink-100")}
                onClick={() => onPageChange(current - 1)}
                disabled={current <= 1}
                aria-label="Previous page"
              >
                <ArrowLeft2 size={18} aria-hidden="true" />
              </button>
            </li>
            {pageItems(current, pageCount).map((item) =>
              typeof item === "number" ? (
                <li key={item}>
                  <button
                    type="button"
                    className={cn(
                      pageButton,
                      item === current
                        ? "bg-primary-50 font-semibold text-brand-strong ring-1 ring-brand-strong"
                        : "text-text hover:bg-ink-100",
                    )}
                    onClick={() => onPageChange(item)}
                    aria-current={item === current ? "page" : undefined}
                    aria-label={`Page ${item}`}
                  >
                    {item}
                  </button>
                </li>
              ) : (
                <li key={item} aria-hidden="true" className="px-1 text-text-muted">
                  …
                </li>
              ),
            )}
            <li>
              <button
                type="button"
                className={cn(pageButton, "text-text hover:bg-ink-100")}
                onClick={() => onPageChange(current + 1)}
                disabled={current >= pageCount}
                aria-label="Next page"
              >
                <ArrowRight2 size={18} aria-hidden="true" />
              </button>
            </li>
          </ul>
        </nav>
      )}
    </div>
  );
}
