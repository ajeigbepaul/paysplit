"use client";

import { cn } from "@/lib/utils/cn";

import { Skeleton } from "./skeleton";

export interface DataTableColumn<T> {
  id: string;
  header: React.ReactNode;
  /** Cell content for a row. */
  cell: (row: T) => React.ReactNode;
  align?: "left" | "right" | "center";
  /** Extra classes for this column's `<th>`/`<td>`. */
  className?: string;
  /**
   * Mobile card list (below `md`): `primary` renders as the card title,
   * `hidden` is left out, everything else is a label/value row.
   */
  mobile?: "primary" | "hidden";
  /** Interactive cells (menus, buttons) sit above the stretched row action. */
  interactive?: boolean;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  getRowId: (row: T) => string;
  /** Table caption: required for screen readers; hide it visually if the page heading says the same. */
  caption: string;
  hideCaption?: boolean;
  loading?: boolean;
  /** Number of skeleton rows while loading. */
  loadingRows?: number;
  /** Rendered when `data` is empty and not loading (EmptyState). */
  empty?: React.ReactNode;
  /**
   * Row action (open details). The first column becomes a button that covers
   * the row, so the whole row is clickable *and* reachable by keyboard.
   */
  onRowAction?: (row: T) => void;
  /** Accessible name for the row action, e.g. (row) => `View transaction ${row.reference}`. */
  rowActionLabel?: (row: T) => string;
  className?: string;
}

const alignClass = { left: "text-left", right: "text-right", center: "text-center" } as const;

/**
 * Figma tables (transactions, beneficiaries, rules). A semantic table from
 * `md` up and a card list below it (FIGMA-GAPS G-13, PRD §11.3).
 */
export function DataTable<T>({
  columns,
  data,
  getRowId,
  caption,
  hideCaption = true,
  loading = false,
  loadingRows = 5,
  empty,
  onRowAction,
  rowActionLabel,
  className,
}: DataTableProps<T>) {
  const isEmpty = !loading && data.length === 0;
  const [firstColumn] = columns;
  const primaryColumn = columns.find((c) => c.mobile === "primary") ?? firstColumn;
  const detailColumns = columns.filter((c) => c !== primaryColumn && c.mobile !== "hidden");

  const renderAction = (row: T, content: React.ReactNode) =>
    onRowAction ? (
      <button
        type="button"
        onClick={() => onRowAction(row)}
        aria-label={rowActionLabel?.(row)}
        className="cursor-pointer text-left font-medium text-text after:absolute after:inset-0 after:content-[''] hover:underline focus-visible:outline-none focus-visible:after:rounded-md focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-focus"
      >
        {content}
      </button>
    ) : (
      content
    );

  return (
    <div className={cn("w-full", className)}>
      {loading && (
        <span role="status" className="sr-only">
          Loading {caption.toLowerCase()}…
        </span>
      )}

      {/* md and up: table */}
      <div className="relative hidden overflow-x-auto rounded-xl border border-border md:block">
        <table aria-busy={loading || undefined} className="w-full border-collapse text-sm">
          <caption className={cn(hideCaption ? "sr-only" : "pb-3 text-left text-md font-medium")}>
            {caption}
          </caption>
          <thead className="bg-surface-sunken">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.id}
                  scope="col"
                  className={cn(
                    "h-11 border-b border-border px-4 text-table font-medium whitespace-nowrap text-text-table-header",
                    alignClass[col.align ?? "left"],
                    col.className,
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-surface-raised">
            {loading &&
              Array.from({ length: loadingRows }, (_, i) => (
                <tr key={`skeleton-${i}`} className="border-b border-border last:border-0">
                  {columns.map((col) => (
                    <td key={col.id} className="h-14 px-4">
                      <Skeleton className="h-4 w-3/4" />
                    </td>
                  ))}
                </tr>
              ))}
            {isEmpty && (
              <tr>
                <td colSpan={columns.length}>
                  {empty ?? <p className="p-6 text-center text-text-muted">No records yet.</p>}
                </td>
              </tr>
            )}
            {!loading &&
              data.map((row) => (
                <tr
                  key={getRowId(row)}
                  className={cn(
                    "relative border-b border-border last:border-0",
                    onRowAction && "hover:bg-ink-50",
                  )}
                >
                  {columns.map((col, i) => (
                    <td
                      key={col.id}
                      className={cn(
                        "h-14 px-4 text-text",
                        alignClass[col.align ?? "left"],
                        col.interactive && "relative z-10",
                        col.className,
                      )}
                    >
                      {i === 0 ? renderAction(row, col.cell(row)) : col.cell(row)}
                    </td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {/* below md: card list */}
      <div className="md:hidden" aria-busy={loading || undefined}>
        <p className={cn(hideCaption ? "sr-only" : "pb-3 text-md font-medium")}>{caption}</p>
        {loading && (
          <ul className="flex flex-col gap-3">
            {Array.from({ length: Math.min(loadingRows, 3) }, (_, i) => (
              <li
                key={i}
                className="flex flex-col gap-3 rounded-xl border border-border bg-surface-raised p-4"
              >
                <Skeleton className="h-5 w-1/2" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-2/3" />
              </li>
            ))}
          </ul>
        )}
        {isEmpty && (
          <div className="rounded-xl border border-border bg-surface-raised">
            {empty ?? <p className="p-6 text-center text-text-muted">No records yet.</p>}
          </div>
        )}
        {!loading && data.length > 0 && (
          <ul aria-label={caption} className="flex flex-col gap-3">
            {data.map((row) => (
              <li
                key={getRowId(row)}
                className="relative flex flex-col gap-3 rounded-xl border border-border bg-surface-raised p-4"
              >
                {primaryColumn && (
                  <div className="text-md">{renderAction(row, primaryColumn.cell(row))}</div>
                )}
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                  {detailColumns.map((col) => (
                    <div key={col.id} className="contents">
                      <dt className="text-text-muted">{col.header}</dt>
                      <dd
                        className={cn("text-right text-text", col.interactive && "relative z-10")}
                      >
                        {col.cell(row)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
