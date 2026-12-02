import { beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { API_BASE } from "@/mocks/handlers";
import { server } from "@/mocks/server";
import { cookieValue, resetCookies } from "@/test/next-headers";
import { meResponseSchema } from "@/features/auth/schemas";
import { ApiError } from "./errors";
import { APP_ERROR_CODES } from "./error-messages";
import { serverFetch, serverFetchRaw } from "./server-client";

vi.mock("next/headers", () => import("@/test/next-headers"));

const unauthorized = () =>
  HttpResponse.json(
    { message: "Token revoked", error: "Unauthorized", statusCode: 401 },
    { status: 401 },
  );

beforeEach(() => resetCookies());

describe("serverFetch", () => {
  it("attaches the session token", async () => {
    resetCookies({ ps_session: "jwt-123" });
    let auth: string | null = null;
    server.use(
      http.get(`${API_BASE}/auth/me`, ({ request }) => {
        auth = request.headers.get("authorization");
        return HttpResponse.json({ user: { id: "u1", email: "a@b.co" } });
      }),
    );
    const me = await serverFetch("/auth/me", { schema: meResponseSchema });
    expect(me.user.email).toBe("a@b.co");
    expect(auth).toBe("Bearer jwt-123");
  });

  it("fails fast without a session, without calling upstream", async () => {
    const upstream = vi.fn(() => HttpResponse.json({}));
    server.use(http.get(`${API_BASE}/auth/me`, upstream));
    const error = await serverFetch("/auth/me").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 401, code: APP_ERROR_CODES.unauthenticated });
    expect(upstream).not.toHaveBeenCalled();
  });

  it("clears the session on an upstream 401 and rethrows", async () => {
    resetCookies({ ps_session: "revoked" });
    server.use(http.get(`${API_BASE}/auth/me`, unauthorized));
    await expect(serverFetch("/auth/me")).rejects.toMatchObject({ status: 401 });
    expect(cookieValue("ps_session")).toBeUndefined();
  });

  it("still rethrows the 401 during a render, where cookies are read-only", async () => {
    resetCookies({ ps_session: "revoked" }, { readOnly: true });
    server.use(http.get(`${API_BASE}/auth/me`, unauthorized));
    await expect(serverFetch("/auth/me")).rejects.toMatchObject({ status: 401 });
    expect(cookieValue("ps_session")).toBe("revoked");
  });

  it("keeps the session on other errors", async () => {
    resetCookies({ ps_session: "jwt" });
    server.use(
      http.get(`${API_BASE}/split-runs/:id`, () =>
        HttpResponse.json(
          { statusCode: 404, code: "SPLIT_RUN_NOT_FOUND", message: "Not found" },
          { status: 404 },
        ),
      ),
    );
    await expect(serverFetch("/split-runs/x")).rejects.toMatchObject({
      code: "SPLIT_RUN_NOT_FOUND",
    });
    expect(cookieValue("ps_session")).toBe("jwt");
  });
});

describe("serverFetchRaw", () => {
  it("returns the raw response for streaming", async () => {
    resetCookies({ ps_session: "jwt" });
    const response = await serverFetchRaw("/transactions/export");
    expect(response.headers.get("content-type")).toMatch(/text\/csv/);
  });

  it("clears the session on 401", async () => {
    resetCookies({ ps_session: "revoked" });
    server.use(http.get(`${API_BASE}/transactions/export`, unauthorized));
    await expect(serverFetchRaw("/transactions/export")).rejects.toMatchObject({ status: 401 });
    expect(cookieValue("ps_session")).toBeUndefined();
  });
});
