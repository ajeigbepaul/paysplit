import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  hasNextPage,
  hasPreviousPage,
  listSchema,
  normalizePage,
  pageQuerySchema,
  pageSchema,
} from "./pagination";

const items = [{ id: "a" }, { id: "b" }];

describe("normalizePage", () => {
  it("accepts a bare array as a single page", () => {
    expect(normalizePage(items)).toEqual({
      items,
      page: 1,
      limit: 2,
      total: 2,
      totalPages: 1,
      extras: {},
    });
    expect(normalizePage([])).toMatchObject({ items: [], limit: 0, total: 0, totalPages: 1 });
  });

  it.each([
    ["data + meta", { data: items, meta: { page: 2, limit: 2, total: 9, totalPages: 5 } }],
    ["items + meta", { items, meta: { page: 2, limit: 2, total: 9, totalPages: 5 } }],
    ["flat keys", { data: items, page: 2, limit: 2, total: 9, totalPages: 5 }],
    [
      "alternate meta names",
      { results: items, pagination: { currentPage: 2, perPage: 2, totalItems: 9, lastPage: 5 } },
    ],
    ["nested data", { data: { items, meta: { page: 2, limit: 2, total: 9, totalPages: 5 } } }],
    [
      "string numbers",
      { data: items, meta: { page: "2", limit: "2", total: "9", totalPages: "5" } },
    ],
  ])("maps %s", (_name, raw) => {
    expect(normalizePage(raw)).toMatchObject({ items, page: 2, limit: 2, total: 9, totalPages: 5 });
  });

  it("derives totalPages and total when missing", () => {
    expect(normalizePage({ data: items, meta: { page: 1, limit: 2, total: 5 } })).toMatchObject({
      totalPages: 3,
    });
    expect(normalizePage({ data: items, meta: { page: 3, limit: 2 } })).toMatchObject({
      total: 6,
      totalPages: 3,
    });
    expect(normalizePage({ data: items }, { page: 4, limit: 10 })).toMatchObject({
      page: 4,
      limit: 10,
    });
  });

  it("keeps non-pagination keys as extras (e.g. unreadCount)", () => {
    expect(normalizePage({ data: items, meta: { total: 2 }, unreadCount: 3 })?.extras).toEqual({
      unreadCount: 3,
    });
    expect(normalizePage({ data: { items, unreadCount: 1 }, requestId: "r" })?.extras).toEqual({
      unreadCount: 1,
      requestId: "r",
    });
  });

  it("returns null when there is no list", () => {
    expect(normalizePage(null)).toBeNull();
    expect(normalizePage("x")).toBeNull();
    expect(normalizePage({ total: 2 })).toBeNull();
    expect(normalizePage({ data: { total: 2 } })).toBeNull();
  });

  it("guards against nonsense numbers", () => {
    expect(normalizePage({ data: items, meta: { page: -1, limit: 0, total: -5 } })).toMatchObject({
      page: 1,
      limit: 2,
    });
  });

  it("page helpers", () => {
    expect(hasNextPage({ page: 1, totalPages: 2 })).toBe(true);
    expect(hasNextPage({ page: 2, totalPages: 2 })).toBe(false);
    expect(hasPreviousPage({ page: 1 })).toBe(false);
    expect(hasPreviousPage({ page: 2 })).toBe(true);
  });
});

describe("pageSchema / listSchema", () => {
  const item = z.object({ id: z.string() });

  it("validates items after normalising", () => {
    const parsed = pageSchema(item).parse({ data: items, meta: { page: 1, limit: 10, total: 2 } });
    expect(parsed.items).toEqual(items);
    expect(pageSchema(item).safeParse({ data: [{ id: 1 }] }).success).toBe(false);
    expect(pageSchema(item).safeParse({ nothing: true }).success).toBe(false);
  });

  it("accepts bare arrays and envelopes for unpaginated lists", () => {
    expect(listSchema(item).parse(items)).toEqual(items);
    expect(listSchema(item).parse({ data: items })).toEqual(items);
    expect(listSchema(item).safeParse({ nope: 1 }).success).toBe(false);
  });

  it("page query defaults and limits", () => {
    expect(pageQuerySchema.parse({})).toEqual({ page: 1, limit: 10 });
    expect(pageQuerySchema.safeParse({ limit: 101 }).success).toBe(false);
    expect(pageQuerySchema.safeParse({ page: 0 }).success).toBe(false);
  });
});
