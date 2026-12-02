import { z } from "zod";
import { MAX_KOBO, isKobo, type Kobo } from "@/lib/money";
import { isApiDate, type ApiDate } from "@/lib/dates";

/**
 * Building blocks for the per-feature Zod schemas (ADR-0006).
 *
 * Response schemas are tolerant: `z.looseObject` keeps unknown keys and anything the
 * OpenAPI does not document is optional. Request schemas are strict and encode every
 * constraint the API states only in prose (api-analysis §4).
 */

// ---------------------------------------------------------------------------
// Responses
// ---------------------------------------------------------------------------

/** A signed integer amount in kobo, branded. Floats fail loudly: money must be exact. */
export const koboSchema = z
  .number()
  .refine(isKobo, { message: "Expected an integer amount in kobo" })
  .transform((value) => value as Kobo);

export const nullableKobo = koboSchema.nullable().optional();

/** IDs are UUIDs upstream; accepted as opaque strings so a format change can't break reads. */
export const idSchema = z.string().min(1);

/** ISO timestamp string (kept as a string; format with `lib/dates`). */
export const timestampSchema = z.string().min(1);

/** A string field the API may omit or null. */
export const optionalText = z.string().nullable().optional();

/** `{ message }` acknowledgements from mutations (logout, forgot password, …). */
export const messageResponseSchema = z
  .looseObject({ message: z.string().optional() })
  .or(z.undefined());

/**
 * A status mapper with an `unknown` fallback (API-FINDINGS A8). Raw values are matched
 * case-insensitively, after `-`/space → `_`, against a table of synonyms.
 */
export function createStatusMapper<const S extends string>(
  table: Record<S, readonly string[]>,
): (raw: unknown) => S | "unknown" {
  const lookup = new Map<string, S>();
  for (const [status, synonyms] of Object.entries(table) as [S, readonly string[]][]) {
    lookup.set(status, status);
    for (const synonym of synonyms) lookup.set(synonym, status);
  }
  return (raw) => {
    if (typeof raw !== "string") return "unknown";
    const key = raw
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, "_");
    return lookup.get(key) ?? "unknown";
  };
}

// ---------------------------------------------------------------------------
// Requests
// ---------------------------------------------------------------------------

export const PASSWORD_MIN_LENGTH = 8;

/** Shown as a live checklist on password fields (ADR-0012). */
export const PASSWORD_RULES = [
  {
    id: "length",
    label: "At least 8 characters",
    test: (v: string) => v.length >= PASSWORD_MIN_LENGTH,
  },
  { id: "upper", label: "One uppercase letter", test: (v: string) => /[A-Z]/.test(v) },
  { id: "lower", label: "One lowercase letter", test: (v: string) => /[a-z]/.test(v) },
  { id: "digit", label: "One number", test: (v: string) => /\d/.test(v) },
  { id: "special", label: "One special character", test: (v: string) => /[^A-Za-z0-9\s]/.test(v) },
] as const;

/** Min 8; upper, lower, digit and special character (SetPasswordDto, ChangePasswordDto). */
export const passwordSchema = z
  .string()
  .max(128, "Use at most 128 characters")
  .superRefine((value, ctx) => {
    for (const rule of PASSWORD_RULES) {
      if (!rule.test(value))
        ctx.addIssue({ code: "custom", message: `Password needs: ${rule.label.toLowerCase()}` });
    }
  });

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Enter your email")
  .pipe(z.email("Enter a valid email address"));

/** A person's name. The API sets no length; it must match the BVN/NIN record (A10). */
export const personNameSchema = z
  .string()
  .trim()
  .min(1, "Required")
  .max(100, "Use at most 100 characters");

/** 6-digit email or reset code. */
export const otpCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Enter the 6-digit code");

/** 11-digit BVN or NIN. */
export const idNumberSchema = z
  .string()
  .trim()
  .regex(/^\d{11}$/, "Enter the 11-digit number");

/** 10-digit NUBAN. */
export const nubanSchema = z
  .string()
  .trim()
  .regex(/^\d{10}$/, "Enter the 10-digit account number");

// `z.guid()` accepts any 8-4-4-4-12 hex id; `z.uuid()` would also enforce RFC version bits.
export const uuidSchema = z.guid("Choose an option");

/** A positive kobo amount entered by the user (already converted by `parseNairaToKobo`). */
export const positiveKoboInput = z
  .number()
  .int("Amounts are whole kobo")
  .positive("Enter an amount greater than zero")
  .max(MAX_KOBO, "That amount is too large");

/** `YYYY-MM-DD` (Lagos) for date filters (A20). */
export const apiDateSchema = z
  .string()
  .refine(isApiDate, "Use the YYYY-MM-DD format")
  .transform((value) => value as ApiDate);

export const MB = 1024 * 1024;

/** A file upload with type and size limits (KYC ≤ 2 MB PNG/JPG; avatar ≤ 4 MB). */
export function imageFileSchema(mimeTypes: readonly string[], maxBytes: number) {
  const label = mimeTypes.map((type) => type.replace("image/", "").toUpperCase()).join(", ");
  return z
    .file({ error: "Choose a file" })
    .mime([...mimeTypes], `Upload a ${label} file`)
    .max(maxBytes, `The file must be ${Math.round(maxBytes / MB)} MB or smaller`);
}
