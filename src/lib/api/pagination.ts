import { z } from "zod";

/**
 * One page shape for every list (API-FINDINGS A19). The API's pagination meta is
 * undocumented and some lists are bare arrays, so `normalizePage()` accepts the common
 * envelope shapes and maps them onto this. Tighten it once real payloads are recorded.
 */
export type Page<T> = {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  /** Top-level keys that are neither the list nor pagination meta (e.g. `unreadCount`). */
  extras: Record<string, unknown>;
};

export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 100;

const LIST_KEYS = ["items", "data", "results", "rows", "records"] as const;
const META_KEYS = ["meta", "pagination", "pageInfo"] as const;
const PAGE_KEYS = ["page", "currentPage", "current_page", "pageNumber"] as const;
const LIMIT_KEYS = ["limit", "perPage", "per_page", "pageSize", "page_size", "size"] as const;
const TOTAL_KEYS = [
  "total",
  "totalItems",
  "total_items",
  "totalCount",
  "total_count",
  "count",
  "itemCount",
] as const;
const TOTAL_PAGES_KEYS = [
  "totalPages",
  "total_pages",
  "lastPage",
  "last_page",
  "pageCount",
] as const;

const RESERVED = new Set<string>([
  ...LIST_KEYS,
  ...META_KEYS,
  ...PAGE_KEYS,
  ...LIMIT_KEYS,
  ...TOTAL_KEYS,
  ...TOTAL_PAGES_KEYS,
  "hasNextPage",
  "hasPreviousPage",
  "hasNext",
  "hasPrev",
  "next",
  "previous",
  "prev",
  "links",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function pickNumber(
  source: Record<string, unknown>,
  keys: readonly string[],
  min: number,
): number | undefined {
  for (const key of keys) {
    const raw = source[key];
    const value = typeof raw === "string" && raw.trim() !== "" ? Number(raw) : raw;
    if (typeof value === "number" && Number.isInteger(value) && value >= min) return value;
  }
  return undefined;
}

function findList(source: Record<string, unknown>): { key: string; list: unknown[] } | null {
  for (const key of LIST_KEYS) {
    const value = source[key];
    if (Array.isArray(value)) return { key, list: value };
  }
  return null;
}

export type NormalizePageFallback = { page?: number; limit?: number };

/**
 * Maps a list response onto {@link Page}. Accepts:
 * - a bare array;
 * - `{ data | items | results | rows: [...], meta | pagination: { page, limit, total, totalPages } }`;
 * - the same keys flat on the envelope (`{ data: [...], page, limit, total }`);
 * - one level of nesting (`{ data: { items: [...], meta } }`).
 *
 * Missing meta is derived (`totalPages = ceil(total / limit)`). Returns `null` when no
 * list can be found, which the page schema turns into a contract error.
 */
export function normalizePage(
  raw: unknown,
  fallback: NormalizePageFallback = {},
): Page<unknown> | null {
  if (Array.isArray(raw)) {
    return {
      items: raw,
      page: 1,
      limit: Math.max(raw.length, fallback.limit ?? 0),
      total: raw.length,
      totalPages: 1,
      extras: {},
    };
  }
  if (!isRecord(raw)) return null;

  let envelope = raw;
  let found = findList(envelope);
  if (!found && isRecord(raw.data)) {
    envelope = raw.data;
    found = findList(envelope);
  }
  if (!found) return null;

  const metaSource = META_KEYS.map((key) => envelope[key] ?? raw[key]).find(isRecord) ?? {};
  const sources = [metaSource, envelope, raw];
  const read = (keys: readonly string[], min: number) =>
    sources.reduce<number | undefined>(
      (acc, source) => acc ?? pickNumber(source, keys, min),
      undefined,
    );

  const items = found.list;
  const limit = Math.max(1, read(LIMIT_KEYS, 1) ?? fallback.limit ?? Math.max(items.length, 1));
  const page = Math.max(1, read(PAGE_KEYS, 1) ?? fallback.page ?? 1);
  const total = read(TOTAL_KEYS, 0) ?? (page - 1) * limit + items.length;
  const totalPages = read(TOTAL_PAGES_KEYS, 0) ?? Math.max(1, Math.ceil(total / limit));

  const extras: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!RESERVED.has(key)) extras[key] = value;
  }
  if (envelope !== raw) {
    for (const [key, value] of Object.entries(envelope)) {
      if (!RESERVED.has(key)) extras[key] = value;
    }
  }

  return { items, page, limit, total, totalPages, extras };
}

export function hasNextPage(page: Pick<Page<unknown>, "page" | "totalPages">): boolean {
  return page.page < page.totalPages;
}

export function hasPreviousPage(page: Pick<Page<unknown>, "page">): boolean {
  return page.page > 1;
}

/**
 * Zod schema for a paginated response: normalises the envelope, then validates each item.
 * A response with no recognisable list fails validation (→ `ApiContractError`).
 */
export function pageSchema<T extends z.ZodType>(item: T) {
  return z.preprocess(
    (raw) => normalizePage(raw) ?? raw,
    z.object({
      items: z.array(item),
      page: z.number().int().min(1),
      limit: z.number().int().min(1),
      total: z.number().int().min(0),
      totalPages: z.number().int().min(0),
      extras: z.record(z.string(), z.unknown()),
    }),
  );
}

/**
 * Zod schema for an unpaginated list. The API sends bare arrays (wallets, banks,
 * categories); an envelope is tolerated in case that changes.
 */
export function listSchema<T extends z.ZodType>(item: T) {
  return z.preprocess(
    (raw) => (Array.isArray(raw) ? raw : (normalizePage(raw)?.items ?? raw)),
    z.array(item),
  );
}

/** Shared `page` / `limit` query params (1-based page; limit 1–100, API default 10). */
export const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});

export type PageQuery = z.infer<typeof pageQuerySchema>;
