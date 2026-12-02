import { afterEach, describe, expect, it, vi } from "vitest";
import { delay, http, HttpResponse } from "msw";
import { z } from "zod";
import { API_BASE } from "@/mocks/handlers";
import { server } from "@/mocks/server";
import { walletListSchema } from "@/features/wallets/schemas";
import { ApiContractError, ApiError, NetworkError } from "./errors";
import { apiFetch, apiFetchRaw, buildApiUrl } from "./http";

afterEach(() => vi.restoreAllMocks());

describe("buildApiUrl", () => {
  it("joins the base URL and skips empty query values", () => {
    const url = buildApiUrl("/transactions", {
      page: 2,
      search: "",
      status: undefined,
      unreadOnly: false,
      type: ["wallet", null, "salary"],
    });
    expect(url.toString()).toBe(
      `${API_BASE}/transactions?page=2&unreadOnly=false&type=wallet&type=salary`,
    );
  });

  it("rejects relative paths", () => {
    expect(() => buildApiUrl("wallets")).toThrow(/must start with/);
  });
});

describe("apiFetch", () => {
  it("parses and validates a successful response", async () => {
    const wallets = await apiFetch("/wallets", { schema: walletListSchema });
    expect(wallets).toHaveLength(2);
    expect(wallets[0]?.balance).toBe(25_500_000);
  });

  it("sends the Bearer token, JSON body and method", async () => {
    let seen:
      { auth: string | null; type: string | null; body: unknown; method: string } | undefined;
    server.use(
      http.post(`${API_BASE}/wallets`, async ({ request }) => {
        seen = {
          auth: request.headers.get("authorization"),
          type: request.headers.get("content-type"),
          body: await request.json(),
          method: request.method,
        };
        return HttpResponse.json({ id: "w1" }, { status: 201 });
      }),
    );
    const result = await apiFetch("/wallets", {
      method: "POST",
      json: { name: "Rainy day" },
      token: "t0k3n",
    });
    expect(result).toEqual({ id: "w1" });
    expect(seen).toEqual({
      auth: "Bearer t0k3n",
      type: "application/json",
      body: { name: "Rainy day" },
      method: "POST",
    });
  });

  it("sends multipart bodies untouched", async () => {
    let field: FormDataEntryValue | null = null;
    server.use(
      http.post(`${API_BASE}/kyc/liveness`, async ({ request }) => {
        field = (await request.formData()).get("selfie");
        return HttpResponse.json({ status: "approved" });
      }),
    );
    const form = new FormData();
    form.set("selfie", new File([new Uint8Array(4)], "selfie.jpg", { type: "image/jpeg" }));
    await apiFetch("/kyc/liveness", { method: "POST", formData: form, token: "t" });
    expect(field).toBeInstanceOf(File);
  });

  it("refuses json and formData together", async () => {
    await expect(apiFetch("/x", { json: {}, formData: new FormData() })).rejects.toThrow(/either/);
  });

  it("returns undefined for an empty body and text for CSV", async () => {
    server.use(http.post(`${API_BASE}/auth/logout`, () => new HttpResponse(null, { status: 204 })));
    await expect(apiFetch("/auth/logout", { method: "POST", token: "t" })).resolves.toBeUndefined();
    const csv = await apiFetch("/transactions/export", { token: "t" });
    expect(csv).toMatch(/^date,reference/);
  });

  it("throws ApiContractError (and warns) when the schema does not match", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    server.use(http.get(`${API_BASE}/wallets`, () => HttpResponse.json([{ id: 1, balance: 1.5 }])));
    const error = await apiFetch("/wallets", { schema: walletListSchema }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiContractError);
    expect((error as ApiContractError).issues.length).toBeGreaterThan(0);
    expect(warn).toHaveBeenCalledWith(
      "[api] response contract mismatch",
      expect.objectContaining({ path: "/wallets" }),
    );
    // The payload itself is never logged.
    expect(JSON.stringify(warn.mock.calls)).not.toContain("1.5");
  });

  it("throws ApiContractError on an unparsable JSON body", async () => {
    server.use(
      http.get(
        `${API_BASE}/wallets`,
        () => new HttpResponse("{not json", { headers: { "content-type": "application/json" } }),
      ),
    );
    await expect(apiFetch("/wallets", { schema: z.unknown() })).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it("maps a 422 with a business code to ApiError", async () => {
    server.use(
      http.post(`${API_BASE}/wallets/:id/move`, () =>
        HttpResponse.json(
          {
            statusCode: 422,
            message: "Insufficient balance",
            error: "Unprocessable Entity",
            code: "INSUFFICIENT_BALANCE",
          },
          { status: 422 },
        ),
      ),
    );
    const error = await apiFetch("/wallets/abc/move", {
      method: "POST",
      json: { amount: 1 },
      token: "t",
    }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 422,
      code: "INSUFFICIENT_BALANCE",
      message: "Insufficient balance",
    });
  });

  it("maps a 401 to ApiError", async () => {
    server.use(
      http.get(`${API_BASE}/auth/me`, () =>
        HttpResponse.json(
          {
            message: "Missing or invalid Authorization header",
            error: "Unauthorized",
            statusCode: 401,
          },
          { status: 401 },
        ),
      ),
    );
    await expect(apiFetch("/auth/me")).rejects.toMatchObject({
      status: 401,
      message: "Missing or invalid Authorization header",
    });
  });

  it("reads the rate-limit reset on a 429", async () => {
    server.use(
      http.get(`${API_BASE}/categories`, () =>
        HttpResponse.json(
          { statusCode: 429, message: "ThrottlerException: Too Many Requests" },
          { status: 429, headers: { "x-ratelimit-reset": "37" } },
        ),
      ),
    );
    await expect(apiFetch("/categories")).rejects.toMatchObject({
      status: 429,
      retryAfterSeconds: 37,
    });
  });

  it("times out after the configured limit with a NetworkError", async () => {
    server.use(
      http.get(`${API_BASE}/dashboard/summary`, async () => {
        await delay(500);
        return HttpResponse.json({});
      }),
    );
    const error = await apiFetch("/dashboard/summary", { token: "t", timeoutMs: 20 }).catch(
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(NetworkError);
    expect((error as NetworkError).isTimeout).toBe(true);
  });

  it("maps a transport failure to a NetworkError", async () => {
    server.use(http.get(`${API_BASE}/banks`, () => HttpResponse.error()));
    const error = await apiFetch("/banks", { token: "t" }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(NetworkError);
    expect((error as NetworkError).isTimeout).toBe(false);
  });

  it("lets a caller's own abort through unchanged", async () => {
    server.use(
      http.get(`${API_BASE}/banks`, async () => {
        await delay(500);
        return HttpResponse.json([]);
      }),
    );
    const controller = new AbortController();
    const pending = apiFetchRaw("/banks", { signal: controller.signal });
    controller.abort();
    const error = await pending.catch((e: unknown) => e);
    expect(error).not.toBeInstanceOf(NetworkError);
  });
});
