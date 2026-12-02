import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DataTable, type DataTableColumn } from "../data-table";

interface Row {
  id: string;
  name: string;
  amount: string;
}

const columns: DataTableColumn<Row>[] = [
  { id: "name", header: "Name", cell: (r) => r.name, mobile: "primary" },
  { id: "amount", header: "Amount", cell: (r) => r.amount, align: "right" },
];

const rows: Row[] = [
  { id: "1", name: "Rent", amount: "₦120,000" },
  { id: "2", name: "Savings", amount: "₦50,000" },
];

describe("DataTable", () => {
  it("renders a captioned table with column headers", () => {
    render(
      <DataTable caption="Transactions" columns={columns} data={rows} getRowId={(r) => r.id} />,
    );
    const table = screen.getByRole("table", { name: "Transactions" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((th) => th.textContent),
    ).toEqual(["Name", "Amount"]);
    expect(within(table).getAllByRole("row")).toHaveLength(3);
  });

  it("shows the empty slot when there is no data", () => {
    render(
      <DataTable
        caption="Transactions"
        columns={columns}
        data={[]}
        getRowId={(r) => r.id}
        empty={<p>No transactions yet</p>}
      />,
    );
    const table = screen.getByRole("table", { name: "Transactions" });
    expect(within(table).getByText("No transactions yet")).toBeInTheDocument();
    // The mobile list shows it too (CSS decides which one is visible).
    expect(screen.getAllByText("No transactions yet")).toHaveLength(2);
  });

  it("while loading: announces it, marks the table busy and renders skeleton rows", () => {
    render(
      <DataTable
        caption="Transactions"
        columns={columns}
        data={rows}
        getRowId={(r) => r.id}
        loading
        loadingRows={4}
        empty={<p>No transactions yet</p>}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Loading transactions…");
    const table = screen.getByRole("table", { name: "Transactions" });
    expect(table).toHaveAttribute("aria-busy", "true");
    // Header row + 4 skeleton rows; no data and no empty state.
    expect(within(table).getAllByRole("row")).toHaveLength(5);
    expect(within(table).queryByText("Rent")).not.toBeInTheDocument();
    expect(screen.queryByText("No transactions yet")).not.toBeInTheDocument();
  });

  it("exposes the row action as a keyboard-reachable button", async () => {
    const user = userEvent.setup();
    const onRowAction = vi.fn();
    render(
      <DataTable
        caption="Transactions"
        columns={columns}
        data={rows}
        getRowId={(r) => r.id}
        onRowAction={onRowAction}
        rowActionLabel={(r) => `View ${r.name}`}
      />,
    );
    const table = screen.getByRole("table", { name: "Transactions" });
    const action = within(table).getByRole("button", { name: "View Savings" });
    action.focus();
    await user.keyboard("{Enter}");
    expect(onRowAction).toHaveBeenCalledWith(rows[1]);
  });
});
