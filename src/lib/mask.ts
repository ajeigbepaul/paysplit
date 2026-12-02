/**
 * Masking for sensitive identifiers on screen (ADR-0003 §Security, PRD §11.1).
 * Masking is for display only: it never replaces access control.
 */

const MASK_CHAR = "*";

function compact(value: string): string {
  return value.replace(/[\s-]/g, "");
}

/**
 * Keeps the last `visible` characters and masks the rest, preserving length.
 * Values no longer than `visible` are masked entirely so nothing leaks from short input.
 */
export function maskTail(value: string | null | undefined, visible = 4): string {
  if (!value) return "";
  const clean = compact(value);
  if (visible <= 0 || clean.length <= visible) return MASK_CHAR.repeat(clean.length);
  return MASK_CHAR.repeat(clean.length - visible) + clean.slice(-visible);
}

/** NUBAN account numbers: `0123452345` → `******2345`. */
export function maskAccountNumber(accountNumber: string | null | undefined): string {
  return maskTail(accountNumber, 4);
}

/** BVN / NIN (11 digits): `22345678901` → `*******8901`. */
export function maskIdNumber(idNumber: string | null | undefined): string {
  return maskTail(idNumber, 4);
}

/** Short form for lists and pills: `0123452345` → `•••• 2345`. */
export function lastFour(value: string | null | undefined): string {
  if (!value) return "";
  const clean = compact(value);
  return clean.length <= 4 ? "••••" : `•••• ${clean.slice(-4)}`;
}
