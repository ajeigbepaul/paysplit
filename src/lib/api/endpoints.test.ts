import { describe, expect, it } from "vitest";
import { BFF_ALLOWLIST, bffPath, endpoints, filterQuery, matchBffRoute } from "./endpoints";

const seg = (path: string) => path.split("/").filter(Boolean);
const UUID = "0b6b2a52-6f0e-4b8e-9a51-2f1f7b0c9a11";

describe("endpoints", () => {
  it("encodes ids", () => {
    expect(endpoints.wallets.detail(UUID)).toBe(`/wallets/${UUID}`);
    expect(endpoints.wallets.detail("a/b")).toBe("/wallets/a%2Fb");
    expect(endpoints.notifications.read("x y")).toBe("/notifications/x%20y/read");
  });
});

describe("BFF allowlist", () => {
  it.each([
    "auth/me",
    "dashboard/summary",
    "dashboard/cash-flow",
    "wallets",
    `wallets/${UUID}`,
    `wallets/${UUID}/transactions`,
    "wallets/activity",
    "transactions/export",
    `split-runs/${UUID}`,
    "notifications",
    "users/me/profile",
  ])("allows %s", (path) => {
    expect(matchBffRoute(seg(path))).not.toBeNull();
  });

  it.each([
    "admin/users",
    "admin",
    "health",
    "auth/login",
    "auth/logout",
    "wallets/x/move",
    "notifications/read-all",
    "beneficiaries/resolve",
    "users/me",
    `wallets/${UUID}/transactions/extra`,
    "",
    "wallets/..",
    "wallets/%2e%2e",
    "wallets/a.b",
  ])("rejects %j", (path) => {
    expect(matchBffRoute(seg(path))).toBeNull();
  });

  it("prefers literal segments over :id", () => {
    expect(matchBffRoute(["wallets", "activity"])?.pattern).toEqual(["wallets", "activity"]);
    expect(matchBffRoute(["split-rules", "summary"])?.pattern).toEqual(["split-rules", "summary"]);
    expect(matchBffRoute(["transactions", "export"])?.download).toBeDefined();
  });

  it("never lists an admin or mutation path", () => {
    for (const route of BFF_ALLOWLIST) {
      expect(route.pattern[0]).not.toBe("admin");
      expect(route.pattern).not.toContain("move");
      expect(route.pattern).not.toContain("read-all");
      expect(route.pattern).not.toContain("resolve");
    }
  });

  it("forwards only allowlisted query params", () => {
    const route = matchBffRoute(["transactions"]);
    if (!route) throw new Error("expected a route");
    const filtered = filterQuery(
      route,
      new URLSearchParams("page=2&status=success&evil=1&limit=10"),
    );
    expect(filtered.toString()).toBe("page=2&status=success&limit=10");
  });

  it("names the statement download", () => {
    const route = matchBffRoute(["transactions", "export"]);
    expect(route?.download?.filename(new Date("2026-12-02T10:00:00Z"))).toBe(
      "paysplit-statement-2026-12-02.csv",
    );
  });
});

describe("bffPath", () => {
  it("builds same-origin BFF URLs", () => {
    expect(bffPath("/wallets")).toBe("/api/bff/wallets");
    expect(
      bffPath("/transactions", { page: 2, status: undefined, search: "", type: ["a", "b"] }),
    ).toBe("/api/bff/transactions?page=2&type=a&type=b");
    expect(bffPath("/x", new URLSearchParams("a=1"))).toBe("/api/bff/x?a=1");
  });
});
