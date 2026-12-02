"use client";

import { Eye, More, ReceiptSearch, Trash } from "iconsax-reactjs";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { FormField } from "@/components/ui/form-field";
import { Pagination } from "@/components/ui/pagination";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { StatusPill, type Status } from "@/components/ui/status-pill";
import { toast } from "@/components/ui/toaster";

interface DemoTransaction {
  id: string;
  reference: string;
  description: string;
  date: string;
  amount: string;
  status: Status;
}

// Display strings only: real amounts are formatted by lib/money (ADR-0004).
const transactions: DemoTransaction[] = [
  {
    id: "1",
    reference: "PS-24A91",
    description: "Salary — Talent Nation",
    date: "Nov 25, 2026",
    amount: "+₦850,000.00",
    status: "success",
  },
  {
    id: "2",
    reference: "PS-24A92",
    description: "Rent wallet",
    date: "Nov 25, 2026",
    amount: "−₦300,000.00",
    status: "success",
  },
  {
    id: "3",
    reference: "PS-24A93",
    description: "Mum — GTBank ••6789",
    date: "Nov 25, 2026",
    amount: "−₦50,000.00",
    status: "processing",
  },
  {
    id: "4",
    reference: "PS-24A94",
    description: "Dec Trip Fund",
    date: "Nov 25, 2026",
    amount: "−₦120,000.00",
    status: "pending",
  },
  {
    id: "5",
    reference: "PS-24A95",
    description: "Landlord — Zenith ••1102",
    date: "Nov 25, 2026",
    amount: "−₦75,000.00",
    status: "failed",
  },
];

const columns: DataTableColumn<DemoTransaction>[] = [
  {
    id: "description",
    header: "Description",
    cell: (t) => t.description,
    mobile: "primary",
  },
  {
    id: "reference",
    header: "Reference",
    cell: (t) => <span className="tabular-nums">{t.reference}</span>,
  },
  { id: "date", header: "Date", cell: (t) => t.date },
  {
    id: "amount",
    header: "Amount",
    align: "right",
    cell: (t) => <span className="font-medium tabular-nums">{t.amount}</span>,
  },
  { id: "status", header: "Status", cell: (t) => <StatusPill status={t.status} /> },
  {
    id: "actions",
    header: <span className="sr-only">Actions</span>,
    interactive: true,
    mobile: "hidden",
    align: "right",
    cell: (t) => (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={`Actions for ${t.reference}`}>
            <More size={20} aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem icon={<Eye size={18} />}>View details</DropdownMenuItem>
          <DropdownMenuItem destructive icon={<Trash size={18} />}>
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ),
  },
];

type TableState = "data" | "loading" | "empty";

export function DataDemos() {
  const [state, setState] = useState<TableState>("data");
  const [page, setPage] = useState(3);
  const [retrying, setRetrying] = useState(false);

  return (
    <div className="flex flex-col gap-8">
      <FormField label="Table state" group>
        <SegmentedControl
          value={state}
          onValueChange={(v) => setState(v as TableState)}
          options={[
            { value: "data", label: "Data" },
            { value: "loading", label: "Loading" },
            { value: "empty", label: "Empty" },
          ]}
        />
      </FormField>

      <div className="flex flex-col gap-4">
        <DataTable
          caption="Transaction & Splits History"
          hideCaption={false}
          columns={columns}
          data={state === "data" ? transactions : []}
          getRowId={(t) => t.id}
          loading={state === "loading"}
          onRowAction={(t) => toast(`Open ${t.reference}`)}
          rowActionLabel={(t) => `View ${t.description}, ${t.amount}`}
          empty={
            <EmptyState
              icon={<ReceiptSearch size={32} variant="Bulk" />}
              title="No transactions yet"
              body="When your salary arrives and splits run, they'll show up here."
            />
          }
        />
        <Pagination
          page={page}
          pageSize={10}
          total={186}
          onPageChange={setPage}
          itemLabel="transactions"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-card border border-border bg-surface-raised">
          <ErrorState
            onRetry={() => {
              setRetrying(true);
              setTimeout(() => setRetrying(false), 1200);
            }}
            retrying={retrying}
          />
        </div>
        <div className="rounded-card border border-border bg-surface-raised">
          <ErrorState variant="provider" onRetry={() => toast("Retrying…")} />
        </div>
      </div>
    </div>
  );
}
