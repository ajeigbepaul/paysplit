import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { config, proxy } from "./proxy";

function run(path: string, cookie?: string) {
  const headers = new Headers(cookie ? { cookie } : {});
  return proxy(new NextRequest(new URL(path, "http://localhost:3000"), { headers }));
}

const location = (response: Response) => response.headers.get("location");

describe("proxy.ts (ADR-0003 §6)", () => {
  it.each([
    "/dashboard",
    "/onboarding/kyc",
    "/destinations/wallets/1",
    "/split-rules",
    "/transactions",
    "/notifications",
    "/settings",
    "/welcome",
  ])("redirects %s to login without a session", (path) => {
    const response = run(`${path}?tab=2`);
    expect(response.status).toBe(307);
    expect(location(response)).toBe(
      `http://localhost:3000/login?next=${encodeURIComponent(`${path}?tab=2`)}`,
    );
  });

  it("lets app routes through with a session cookie", () => {
    const response = run("/dashboard", "ps_session=jwt");
    expect(location(response)).toBeNull();
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("treats an empty cookie as signed out", () => {
    expect(run("/dashboard", "ps_session=").status).toBe(307);
  });

  it.each(["/login", "/signup", "/signup/verify", "/forgot-password"])(
    "sends signed-in users from %s to the dashboard",
    (path) => {
      expect(location(run(path, "ps_session=jwt"))).toBe("http://localhost:3000/dashboard");
    },
  );

  it("honours a safe ?next= on auth routes, and ignores an unsafe one", () => {
    expect(location(run("/login?next=%2Ftransactions", "ps_session=jwt"))).toBe(
      "http://localhost:3000/transactions",
    );
    expect(location(run("/login?next=%2F%2Fevil.com", "ps_session=jwt"))).toBe(
      "http://localhost:3000/dashboard",
    );
  });

  it("clears a rejected session instead of bouncing back to the app", () => {
    const response = run("/login?reason=session-expired&next=%2Fdashboard", "ps_session=revoked");
    expect(location(response)).toBeNull();
    const setCookie = response.headers.get("set-cookie") ?? "";
    expect(setCookie).toMatch(/ps_session=;/);
    expect(setCookie).toMatch(/Max-Age=0/i);
    expect(setCookie).toMatch(/HttpOnly/i);
  });

  it("leaves auth routes alone without a session", () => {
    expect(location(run("/login"))).toBeNull();
  });

  it("only matches the guarded route groups", () => {
    const sources = config.matcher;
    expect(sources).not.toContain("/");
    expect(sources.some((source) => source.startsWith("/api"))).toBe(false);
    expect(sources.some((source) => source.startsWith("/design-system"))).toBe(false);
    expect(sources.some((source) => source.startsWith("/_next"))).toBe(false);
  });
});
