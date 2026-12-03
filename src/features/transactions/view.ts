import { TZDate } from "@date-fns/tz";
import { format, parseISO } from "date-fns";

import { formatKobo, type Kobo } from "@/lib/money";

import type { Transaction } from "./schemas";
import { mapDirection } from "./status";

const LAGOS = "Africa/Lagos";

/**
 * What a ledger entry is, for its icon tint and amount colour (Figma: salary green,
 * wallet allocations Primary 500, beneficiary transfers #C65948).
 */
export type TransactionKind = "salary" | "wallet" | "beneficiary" | "other";

export function transactionKind(tx: Transaction): TransactionKind {
  const type = (tx.type ?? "").toLowerCase();
  const destination = (tx.destination?.type ?? "").toLowerCase();
  if (type.includes("salary") || type.includes("credit") || type.includes("inflow"))
    return "salary";
  if (tx.beneficiaryId || type.includes("beneficiary") || destination === "beneficiary")
    return "beneficiary";
  if (tx.walletId || type.includes("wallet") || destination === "wallet") return "wallet";
  return mapDirection(tx.direction, tx.signedAmount) === "in" ? "salary" : "other";
}

/** "Dec Trip Fund Wallet", "Transfer to Funke Adebayo", "Transfer from Talent Nation". */
export function transactionName(tx: Transaction): string {
  return (
    tx.title ??
    tx.description ??
    tx.destination?.name ??
    tx.source?.name ??
    tx.narration ??
    tx.reference ??
    "Transaction"
  );
}

/** Figma "Nov 21, 2025 | 12:00PM", in Lagos time. */
export function transactionDateTime(value: string | null | undefined): {
  date: string;
  time: string;
} | null {
  if (!value) return null;
  const parsed = parseISO(value);
  if (Number.isNaN(parsed.getTime())) return null;
  const lagos = new TZDate(parsed, LAGOS);
  return { date: format(lagos, "MMM d, yyyy"), time: format(lagos, "h:mma") };
}

/** Figma modal "Oct 25, 2026 at 09:00 AM", in Lagos time. */
export function transactionTimestamp(value: string | null | undefined): string | null {
  if (!value) return null;
  const parsed = parseISO(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return format(new TZDate(parsed, LAGOS), "MMM d, yyyy 'at' hh:mm a");
}

/** Signed amount as shown in the table: "-₦850,000" out, "₦850,000" in. */
export function signedAmount(tx: Transaction): string {
  const signed = tx.signedAmount ?? null;
  const amount = Math.abs(signed ?? tx.amount ?? 0);
  const direction = mapDirection(tx.direction, signed);
  const text = formatKobo(amount as Kobo, { decimals: "auto" });
  return direction === "out" ? `-${text}` : text;
}

/** "Wallet", "Beneficiary", "Salary" for the details modal's "Destination Type". */
export function kindLabel(kind: TransactionKind): string {
  return { salary: "Salary", wallet: "Wallet", beneficiary: "Beneficiary", other: "Transfer" }[
    kind
  ];
}

/** Category chip text; salary credits have none upstream, Figma shows "Salary". */
export function categoryLabel(tx: Transaction): string | null {
  return tx.category?.name ?? (transactionKind(tx) === "salary" ? "Salary" : null);
}
