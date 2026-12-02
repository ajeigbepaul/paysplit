import { describe, expect, it } from "vitest";
import { isAppRoute, isAuthRoute, loginUrl, safeNextPath } from "./auth-routes";

describe("route groups", () => {
  it("matches app routes by segment prefix", () => {
    expect(isAppRoute("/dashboard")).toBe(true);
    expect(isAppRoute("/destinations/wallets/123")).toBe(true);
    expect(isAppRoute("/dashboards")).toBe(false);
    expect(isAppRoute("/")).toBe(false);
    expect(isAppRoute("/design-system")).toBe(false);
  });

  it("matches auth routes", () => {
    expect(isAuthRoute("/login")).toBe(true);
    expect(isAuthRoute("/signup/verify")).toBe(true);
    expect(isAuthRoute("/forgot-password/reset")).toBe(true);
    expect(isAuthRoute("/loginx")).toBe(false);
  });
});

describe("safeNextPath (open-redirect guard)", () => {
  it.each([
    ["/dashboard", "/dashboard"],
    ["/transactions?page=2#top", "/transactions?page=2#top"],
  ])("keeps %s", (input, expected) => {
    expect(safeNextPath(input)).toBe(expected);
  });

  it.each([
    null,
    "",
    "dashboard",
    "//evil.com",
    "/\\evil.com",
    "https://evil.com/dashboard",
    "javascript:alert(1)",
    "/login",
    "/signup/verify",
  ])("rejects %j", (input) => {
    expect(safeNextPath(input)).toBeNull();
  });
});

describe("loginUrl", () => {
  it("adds next and the expired reason", () => {
    expect(loginUrl()).toBe("/login");
    expect(loginUrl("/dashboard")).toBe("/login?next=%2Fdashboard");
    expect(loginUrl("/dashboard", { expired: true })).toBe(
      "/login?next=%2Fdashboard&reason=session-expired",
    );
    expect(loginUrl("//evil.com", { expired: true })).toBe("/login?reason=session-expired");
  });
});
