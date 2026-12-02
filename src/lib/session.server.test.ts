import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cookieSets, cookieValue, resetCookies } from "@/test/next-headers";
import {
  REMEMBER_ME_MAX_AGE_SECONDS,
  SETUP_TOKEN_MAX_AGE_SECONDS,
  clearSession,
  clearSetupToken,
  getSession,
  getSetupToken,
  sessionCookieOptions,
  setSession,
  setSetupToken,
  tryClearSession,
} from "./session";

vi.mock("next/headers", () => import("@/test/next-headers"));

beforeEach(() => resetCookies());
afterEach(() => vi.unstubAllEnvs());

describe("session cookie flags (ADR-0003 §2)", () => {
  it("remember me: httpOnly, SameSite=Lax, Path=/, 30 days", async () => {
    await setSession("jwt-123", { rememberMe: true });
    expect(cookieSets()).toEqual([
      {
        name: "ps_session",
        value: "jwt-123",
        options: {
          httpOnly: true,
          secure: false,
          sameSite: "lax",
          path: "/",
          maxAge: REMEMBER_ME_MAX_AGE_SECONDS,
        },
      },
    ]);
    expect(REMEMBER_ME_MAX_AGE_SECONDS).toBe(2_592_000);
  });

  it("without remember me: a session cookie (no Max-Age)", async () => {
    await setSession("jwt-123", { rememberMe: false });
    const [set] = cookieSets();
    expect(set?.options).toEqual({ httpOnly: true, secure: false, sameSite: "lax", path: "/" });
    expect(set?.options).not.toHaveProperty("maxAge");
  });

  it("is Secure in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(sessionCookieOptions({ rememberMe: false }).secure).toBe(true);
  });

  it("clearing expires the cookie with the same flags", async () => {
    resetCookies({ ps_session: "jwt-123" });
    await clearSession();
    expect(cookieSets()[0]).toEqual({
      name: "ps_session",
      value: "",
      options: { httpOnly: true, secure: false, sameSite: "lax", path: "/", maxAge: 0 },
    });
    expect(cookieValue("ps_session")).toBeUndefined();
  });
});

describe("getSession", () => {
  it("returns the token from the cookie, or null", async () => {
    expect(await getSession()).toBeNull();
    resetCookies({ ps_session: "jwt-123" });
    const session = await getSession();
    expect(session).toEqual({ token: "jwt-123" });
    expect(Object.isFrozen(session)).toBe(true);
  });

  it("treats an empty cookie as no session", async () => {
    resetCookies({ ps_session: "" });
    expect(await getSession()).toBeNull();
  });
});

describe("tryClearSession", () => {
  it("clears where cookies are writable", async () => {
    resetCookies({ ps_session: "jwt" });
    await expect(tryClearSession()).resolves.toBe(true);
    expect(cookieValue("ps_session")).toBeUndefined();
  });

  it("is a no-op during a Server Component render", async () => {
    resetCookies({ ps_session: "jwt" }, { readOnly: true });
    await expect(tryClearSession()).resolves.toBe(false);
    expect(cookieValue("ps_session")).toBe("jwt");
  });
});

describe("signup setupToken cookie (ADR-0012 fallback)", () => {
  it("lives for 15 minutes with the same flags", async () => {
    await setSetupToken("setup-abc");
    expect(cookieSets()[0]).toEqual({
      name: "ps_setup",
      value: "setup-abc",
      options: {
        httpOnly: true,
        secure: false,
        sameSite: "lax",
        path: "/",
        maxAge: SETUP_TOKEN_MAX_AGE_SECONDS,
      },
    });
    expect(SETUP_TOKEN_MAX_AGE_SECONDS).toBe(900);
    await expect(getSetupToken()).resolves.toBe("setup-abc");
    await clearSetupToken();
    await expect(getSetupToken()).resolves.toBeNull();
  });
});
