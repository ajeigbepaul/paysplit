import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ApiContractError, ApiError, NetworkError } from "@/lib/api/errors";
import { bffDownload, bffFetch, sessionRedirect } from "./browser-fetch";

const fetchMock = vi.fn<typeof fetch>();
const toLogin = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(sessionRedirect, "toLogin").mockImplementation(toLogin);
});

afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
  toLogin.mockReset();
});

const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), {
    ...init,
    headers: { "content-type": "application/json", ...init.headers },
  });

const schema = z.array(z.object({ id: z.string() }));

describe("bffFetch", () => {
  it("GETs the same-origin BFF path with the query and validates", async () => {
    fetchMock.mockResolvedValue(json([{ id: "w1" }]));
    await expect(bffFetch("/wallets", { schema, query: { page: 2, search: "" } })).resolves.toEqual(
      [{ id: "w1" }],
    );
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("/api/bff/wallets?page=2");
    expect(init).toMatchObject({ method: "GET", credentials: "same-origin" });
    expect(new Headers(init?.headers).get("authorization")).toBeNull();
  });

  it("throws ApiContractError on a schema mismatch", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    fetchMock.mockResolvedValue(json([{ id: 1 }]));
    await expect(bffFetch("/wallets", { schema })).rejects.toBeInstanceOf(ApiContractError);
  });

  it("rebuilds ApiError (code, field errors, retry-after) from the BFF's JSON", async () => {
    fetchMock.mockResolvedValue(
      json(
        {
          statusCode: 429,
          code: "ATTEMPTS_EXCEEDED",
          message: "Limit",
          fieldErrors: { idNumber: ["x"] },
        },
        { status: 429, headers: { "retry-after": "30" } },
      ),
    );
    const error = await bffFetch("/kyc/status", { schema: z.unknown() }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 429,
      code: "ATTEMPTS_EXCEEDED",
      retryAfterSeconds: 30,
      fieldErrors: { idNumber: ["x"] },
    });
    expect(toLogin).not.toHaveBeenCalled();
  });

  it("redirects to login on 401", async () => {
    fetchMock.mockResolvedValue(
      json({ statusCode: 401, code: "SESSION_EXPIRED" }, { status: 401 }),
    );
    await expect(bffFetch("/auth/me", { schema: z.unknown() })).rejects.toMatchObject({
      status: 401,
    });
    expect(toLogin).toHaveBeenCalledTimes(1);
  });

  it("treats an unreachable BFF or upstream as a network error", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await expect(bffFetch("/wallets", { schema })).rejects.toBeInstanceOf(NetworkError);

    fetchMock.mockResolvedValueOnce(
      json({ statusCode: 504, code: "TIMEOUT", message: "slow" }, { status: 504 }),
    );
    const timeout = await bffFetch("/wallets", { schema }).catch((e: unknown) => e);
    expect(timeout).toBeInstanceOf(NetworkError);
    expect((timeout as NetworkError).isTimeout).toBe(true);

    // An upstream 503 with a business code stays an ApiError (it has user copy).
    fetchMock.mockResolvedValueOnce(
      json({ statusCode: 503, code: "BANK_LOOKUP_UNAVAILABLE" }, { status: 503 }),
    );
    await expect(bffFetch("/banks", { schema })).rejects.toMatchObject({
      code: "BANK_LOOKUP_UNAVAILABLE",
    });
  });

  it("rethrows the caller's abort unchanged", async () => {
    const controller = new AbortController();
    controller.abort();
    const abort = new DOMException("Aborted", "AbortError");
    fetchMock.mockRejectedValue(abort);
    await expect(bffFetch("/wallets", { schema, signal: controller.signal })).rejects.toBe(abort);
  });

  it("rejects an unparsable body", async () => {
    fetchMock.mockResolvedValue(
      new Response("<html>", { headers: { "content-type": "text/html" } }),
    );
    await expect(bffFetch("/wallets", { schema })).rejects.toBeInstanceOf(ApiContractError);
  });
});

describe("bffDownload", () => {
  it("returns the CSV blob and the server's filename", async () => {
    fetchMock.mockResolvedValue(
      new Response("a,b\n1,2", {
        headers: {
          "content-type": "text/csv",
          "content-disposition": 'attachment; filename="statement-nov.csv"',
        },
      }),
    );
    const { blob, filename } = await bffDownload("/transactions/export", {
      query: { type: "wallet" },
    });
    expect(filename).toBe("statement-nov.csv");
    expect(await blob.text()).toBe("a,b\n1,2");
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/bff/transactions/export?type=wallet");
  });

  it("falls back to a default filename", async () => {
    fetchMock.mockResolvedValue(new Response("x"));
    await expect(bffDownload("/transactions/export")).resolves.toMatchObject({
      filename: "paysplit-statement.csv",
    });
  });
});
