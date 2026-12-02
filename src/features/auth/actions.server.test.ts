import { beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";

import {
  loginAction,
  logoutAction,
  resetPasswordAction,
  resendSignupCodeAction,
  completeSetupPasswordAction,
  signupAction,
  verifySignupCodeAction,
} from "./actions";
import { API_BASE } from "@/mocks/handlers";
import { cookieSets, cookieValue, resetCookies } from "@/test/next-headers";
import { server } from "@/mocks/server";

vi.mock("next/headers", () => import("@/test/next-headers"));

beforeEach(() => resetCookies());

function form(entries: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) data.set(key, value);
  return data;
}

describe("auth Server Actions", () => {
  it("keeps the login token in an httpOnly cookie and uses a safe next path", async () => {
    let requestBody: Record<string, unknown> | undefined;
    server.use(
      http.post(`${API_BASE}/auth/login`, async ({ request }) => {
        requestBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ accessToken: "secret-jwt" });
      }),
    );

    await expect(
      loginAction(
        null,
        form({
          email: "ada@example.com",
          password: "passphrase",
          rememberMe: "true",
          next: "//attacker.example",
        }),
      ),
    ).rejects.toMatchObject({
      digest: expect.stringMatching(/^NEXT_REDIRECT;replace;\/dashboard;/),
    });

    expect(requestBody).toEqual({
      email: "ada@example.com",
      password: "passphrase",
      rememberMe: true,
    });
    expect(cookieValue("ps_session")).toBe("secret-jwt");
    expect(cookieSets()).toContainEqual(
      expect.objectContaining({
        name: "ps_session",
        options: expect.objectContaining({ httpOnly: true, maxAge: 2_592_000 }),
      }),
    );
  });

  it("routes an unfinished signup to email verification without exposing a setup token", async () => {
    server.use(
      http.post(`${API_BASE}/auth/login`, () =>
        HttpResponse.json(
          { code: "ACCOUNT_SETUP_INCOMPLETE", message: "Verify your email" },
          { status: 401 },
        ),
      ),
    );

    await expect(
      loginAction(null, form({ email: "ada@example.com", password: "passphrase" })),
    ).rejects.toMatchObject({
      digest: expect.stringMatching(
        /^NEXT_REDIRECT;replace;\/signup\/verify\?email=ada%40example.com/,
      ),
    });
    expect(cookieValue("ps_session")).toBeUndefined();
    expect(cookieValue("ps_setup")).toBeUndefined();
  });

  it("sends only API-supported signup fields, never the password", async () => {
    let requestBody: Record<string, unknown> | undefined;
    server.use(
      http.post(`${API_BASE}/auth/signup`, async ({ request }) => {
        requestBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ message: "sent" });
      }),
    );

    await expect(
      signupAction(
        null,
        form({
          firstName: "Ada",
          lastName: "Okafor",
          email: "ada@example.com",
        }),
      ),
    ).resolves.toMatchObject({ ok: true });

    // Step 1 sends only the details; the password comes in step 3.
    expect(requestBody).toEqual({
      firstName: "Ada",
      lastName: "Okafor",
      email: "ada@example.com",
    });
  });

  it("step 2 keeps the setup token server-side; step 3 swaps it for a session", async () => {
    let passwordAuthorization: string | null = null;
    let passwordBody: Record<string, unknown> | undefined;
    server.use(
      http.post(`${API_BASE}/auth/email/verify`, () =>
        HttpResponse.json({ setupToken: "setup-secret" }),
      ),
      http.post(`${API_BASE}/auth/password/set`, async ({ request }) => {
        passwordAuthorization = request.headers.get("authorization");
        passwordBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ accessToken: "session-secret" });
      }),
    );

    await expect(
      verifySignupCodeAction(null, form({ email: "ada@example.com", code: "123456" })),
    ).resolves.toMatchObject({ ok: true });
    // Verified, not signed in yet: the token waits in the httpOnly setup cookie.
    expect(cookieValue("ps_setup")).toBe("setup-secret");
    expect(cookieValue("ps_session")).toBeUndefined();

    await expect(
      completeSetupPasswordAction(
        null,
        form({ password: "Strong1!pass", confirmPassword: "Strong1!pass" }),
      ),
    ).resolves.toMatchObject({ ok: true });

    expect(passwordAuthorization).toBe("Bearer setup-secret");
    expect(passwordBody).toEqual({ password: "Strong1!pass", confirmPassword: "Strong1!pass" });
    expect(cookieValue("ps_session")).toBe("session-secret");
    expect(cookieValue("ps_setup")).toBeUndefined();
  });

  it("step 3 rejects mismatched passwords without calling the API", async () => {
    resetCookies({ ps_setup: "setup-secret" });
    let called = false;
    server.use(
      http.post(`${API_BASE}/auth/password/set`, () => {
        called = true;
        return HttpResponse.json({ accessToken: "session-secret" });
      }),
    );

    const result = await completeSetupPasswordAction(
      null,
      form({ password: "Strong1!pass", confirmPassword: "Other1!pass" }),
    );
    expect(result).toMatchObject({ ok: false });
    expect(called).toBe(false);
    expect(cookieValue("ps_setup")).toBe("setup-secret");
  });

  it("step 3 asks for a new code when the setup session has expired", async () => {
    await expect(
      completeSetupPasswordAction(
        null,
        form({ password: "Strong1!pass", confirmPassword: "Strong1!pass" }),
      ),
    ).resolves.toMatchObject({ ok: false, error: { code: "SETUP_SESSION_EXPIRED" } });
  });

  it("uses the API resend cooldown and excludes confirmation from password-reset requests", async () => {
    let resetBody: Record<string, unknown> | undefined;
    server.use(
      http.post(`${API_BASE}/auth/email/resend`, () =>
        HttpResponse.json({ resendAvailableInSeconds: 30 }),
      ),
      http.post(`${API_BASE}/auth/password/reset`, async ({ request }) => {
        resetBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ message: "Password updated" });
      }),
    );

    await expect(resendSignupCodeAction(null, form({ email: "ada@example.com" }))).resolves.toEqual(
      { ok: true, data: { resendAvailableInSeconds: 30 } },
    );

    await expect(
      resetPasswordAction(
        null,
        form({
          email: "ada@example.com",
          newPassword: "Strong2!pass",
          confirmPassword: "Strong2!pass",
        }),
      ),
    ).resolves.toMatchObject({ ok: true });

    expect(resetBody).toEqual({ email: "ada@example.com", newPassword: "Strong2!pass" });
  });

  it("revokes the server session on successful logout", async () => {
    resetCookies({ ps_session: "session-secret" });
    let authorization: string | null = null;
    server.use(
      http.post(`${API_BASE}/auth/logout`, ({ request }) => {
        authorization = request.headers.get("authorization");
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await expect(logoutAction(null, new FormData())).rejects.toMatchObject({
      digest: expect.stringMatching(/^NEXT_REDIRECT;replace;\/login;/),
    });

    expect(authorization).toBe("Bearer session-secret");
    expect(cookieValue("ps_session")).toBeUndefined();
  });
});
