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

/** Figma "Buttons": 33 px circles, 12/140 % medium; the current page is a black dot. */
const pageButton =
  "inline-flex size-[33px] cursor-pointer items-center justify-center rounded-full text-xs leading-[1.4] font-medium tabular-nums transition-colors";

/** Figma previous / next: 32 px circles, #F2F2F2 with a black chevron; #F9F9F9 and #D8D8D8 when disabled. */
const stepButton =
  "inline-flex size-8 cursor-pointer items-center justify-center rounded-full bg-[#f2f2f2] text-black transition-colors hover:bg-ink-100 disabled:cursor-not-allowed disabled:bg-tab-track disabled:text-[#d8d8d8]";

/**
 * Figma table footer: "Showing 10 of 2,045 activity entries" (14 px, #7C7C7C) and
 * previous · 1 2 3 4 5 … 10 · next. Short screens get the same controls, wrapped.
 */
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
  const shown = total === 0 ? 0 : Math.min(pageSize, total - (current - 1) * pageSize);

  return (
    <div className={cn("flex flex-col items-center justify-between gap-3 sm:flex-row", className)}>
      <p className="text-sm leading-[17px] text-text-footnote tabular-nums" aria-live="polite">
        Showing {shown.toLocaleString("en-NG")} of {total.toLocaleString("en-NG")} {itemLabel}
      </p>
      {pageCount > 1 && (
        <nav aria-label="Pagination">
          <ul className="flex items-center gap-3">
            <li>
              <button
                type="button"
                className={stepButton}
                onClick={() => onPageChange(current - 1)}
                disabled={current <= 1}
                aria-label="Previous page"
              >
                <ArrowLeft2 size={14} aria-hidden="true" />
              </button>
            </li>
            <li>
              <ul className="flex items-center">
                {pageItems(current, pageCount).map((item) =>
                  typeof item === "number" ? (
                    <li key={item}>
                      <button
                        type="button"
                        className={cn(
                          pageButton,
                          item === current ? "bg-black text-white" : "text-black hover:bg-ink-100",
                        )}
                        onClick={() => onPageChange(item)}
                        aria-current={item === current ? "page" : undefined}
                        aria-label={`Page ${item}`}
                      >
                        {item}
                      </button>
                    </li>
                  ) : (
                    <li
                      key={item}
                      aria-hidden="true"
                      className="flex size-[33px] items-center justify-center text-xs font-medium text-black"
                    >
                      ...
                    </li>
                  ),
                )}
              </ul>
            </li>
            <li>
              <button
                type="button"
                className={stepButton}
                onClick={() => onPageChange(current + 1)}
                disabled={current >= pageCount}
                aria-label="Next page"
              >
                <ArrowRight2 size={14} aria-hidden="true" />
              </button>
            </li>
          </ul>
        </nav>
      )}
    </div>
  );
}
