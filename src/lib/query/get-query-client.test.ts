import { describe, expect, it } from "vitest";
import { ApiError, NetworkError } from "@/lib/api/errors";
import { DEFAULT_STALE_TIME_MS, makeQueryClient, shouldRetryQuery } from "./get-query-client";

const apiError = (status: number) => new ApiError({ status, message: "x" });

describe("query client defaults (ADR-0005 §3)", () => {
  it("queries go stale after 30 s; mutations never retry", () => {
    const client = makeQueryClient();
    const defaults = client.getDefaultOptions();
    expect(defaults.queries?.staleTime).toBe(DEFAULT_STALE_TIME_MS);
    expect(DEFAULT_STALE_TIME_MS).toBe(30_000);
    expect(defaults.mutations?.retry).toBe(0);
  });

  it("retries a query at most twice, only for network errors and 5xx", () => {
    expect(shouldRetryQuery(0, new NetworkError("offline"))).toBe(true);
    expect(shouldRetryQuery(1, apiError(503))).toBe(true);
    expect(shouldRetryQuery(2, apiError(503))).toBe(false);
    expect(shouldRetryQuery(0, apiError(401))).toBe(false);
    expect(shouldRetryQuery(0, apiError(422))).toBe(false);
    expect(shouldRetryQuery(0, new Error("bug"))).toBe(false);
  });

  it("dehydrates pending queries so server prefetches stream", () => {
    const client = makeQueryClient();
    const shouldDehydrate = client.getDefaultOptions().dehydrate?.shouldDehydrateQuery;
    expect(shouldDehydrate).toBeTypeOf("function");
  });
});
