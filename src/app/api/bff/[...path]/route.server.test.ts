import { beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { API_BASE } from "@/mocks/handlers";
import { server } from "@/mocks/server";
import { cookieSets, cookieValue, resetCookies } from "@/test/next-headers";
import { GET } from "./route";

vi.mock("next/headers", () => import("@/test/next-headers"));

const UUID = "0b6b2a52-6f0e-4b8e-9a51-2f1f7b0c9a11";

function call(path: string, search = "") {
  const segments = path.split("/").filter(Boolean);
  const request = new Request(`http://localhost:3000/api/bff/${path}${search}`);
  return GET(request, { params: Promise.resolve({ path: segments }) });
}

beforeEach(() => resetCookies({ ps_session: "jwt-123" }));

describe("BFF /api/bff/[...path]", () => {
  it("passes an allowlisted GET through with the Bearer token", async () => {
    let auth: string | null = null;
    server.use(
      http.get(`${API_BASE}/wallets`, ({ request }) => {
        auth = request.headers.get("authorization");
        return HttpResponse.json([{ id: "w1", name: "Rainy day" }]);
      }),
    );
    const response = await call("wallets");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([{ id: "w1", name: "Rainy day" }]);
    expect(auth).toBe("Bearer jwt-123");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("content-type")).toMatch(/application\/json/);
  });

  it("forwards only allowlisted query parameters", async () => {
    let query = "";
    server.use(
      http.get(`${API_BASE}/transactions`, ({ request }) => {
        query = new URL(request.url).search;
        return HttpResponse.json({ data: [], meta: { total: 0 } });
      }),
    );
    await call("transactions", "?page=2&limit=5&status=success&token=steal&from=2026-11-01");
    expect(query).toBe("?page=2&limit=5&status=success&from=2026-11-01");
  });

  it("handles detail paths", async () => {
    const response = await call(`wallets/${UUID}/transactions`);
    expect(response.status).toBe(200);
  });

  it.each([
    "admin/users",
    "admin/auth/login",
    "health",
    "auth/logout",
    `wallets/${UUID}/move`,
    "nope",
    "",
  ])("404s %j without calling upstream", async (path) => {
    const upstream = vi.fn(() => HttpResponse.json({}));
    server.use(http.get(`${API_BASE}/*`, upstream));
    const response = await call(path);
    expect(response.status).toBe(404);
    expect(upstream).not.toHaveBeenCalled();
  });

  it("returns 401 without a session cookie", async () => {
    resetCookies();
    const response = await call("wallets");
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ statusCode: 401, code: "UNAUTHENTICATED" });
  });

  it("clears the cookie and returns 401 JSON when upstream says 401", async () => {
    server.use(
      http.get(`${API_BASE}/dashboard/summary`, () =>
        HttpResponse.json({ statusCode: 401, message: "Token revoked" }, { status: 401 }),
      ),
    );
    const response = await call("dashboard/summary");
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ statusCode: 401, code: "SESSION_EXPIRED" });
    expect(cookieValue("ps_session")).toBeUndefined();
    expect(cookieSets()).toContainEqual(
      expect.objectContaining({
        name: "ps_session",
        value: "",
        options: expect.objectContaining({ maxAge: 0, httpOnly: true }),
      }),
    );
  });

  it("passes upstream business errors through with their code", async () => {
    server.use(
      http.get(`${API_BASE}/split-runs/:id`, () =>
        HttpResponse.json(
          { statusCode: 404, code: "SPLIT_RUN_NOT_FOUND", message: "Split run not found" },
          { status: 404 },
        ),
      ),
    );
    const response = await call(`split-runs/${UUID}`);
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({
      code: "SPLIT_RUN_NOT_FOUND",
      message: "Split run not found",
    });
    expect(cookieValue("ps_session")).toBe("jwt-123");
  });

  it("exposes the rate-limit wait on a 429", async () => {
    server.use(
      http.get(`${API_BASE}/banks`, () =>
        HttpResponse.json(
          { statusCode: 429, message: "Too Many Requests" },
          { status: 429, headers: { "x-ratelimit-reset": "30" } },
        ),
      ),
    );
    const response = await call("banks");
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("30");
    expect(await response.json()).toMatchObject({ retryAfterSeconds: 30 });
  });

  it("returns 502 when the API is unreachable", async () => {
    server.use(http.get(`${API_BASE}/banks`, () => HttpResponse.error()));
    const response = await call("banks");
    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({ code: "NETWORK_ERROR" });
  });

  it("streams the CSV export with Content-Disposition", async () => {
    const response = await call("transactions/export", "?type=wallet&page=3");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toMatch(/text\/csv/);
    expect(response.headers.get("content-disposition")).toBe(
      'attachment; filename="paysplit-statement.csv"',
    );
    expect(await response.text()).toMatch(/^date,reference/);
  });

  it("names the CSV when upstream sends no Content-Disposition", async () => {
    server.use(
      http.get(
        `${API_BASE}/transactions/export`,
        () => new HttpResponse("a,b\n1,2", { headers: { "content-type": "text/csv" } }),
      ),
    );
    const response = await call("transactions/export");
    expect(response.headers.get("content-disposition")).toMatch(
      /^attachment; filename="paysplit-statement-\d{4}-\d{2}-\d{2}\.csv"$/,
    );
  });

  it("exports GET only", async () => {
    const route = await import("./route");
    expect(Object.keys(route).filter((key) => /^[A-Z]+$/.test(key))).toEqual(["GET"]);
  });
});
