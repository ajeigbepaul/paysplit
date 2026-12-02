import { beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";

import {
  loginAction,
  logoutAction,
  resetPasswordAction,
  resendSignupCodeAction,
  signupAction,
  verifySignupAndSetPasswordAction,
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
          password: "Strong1!pass",
          confirmPassword: "Strong1!pass",
        }),
      ),
    ).resolves.toMatchObject({ ok: true });

    expect(requestBody).toEqual({
      firstName: "Ada",
      lastName: "Okafor",
      email: "ada@example.com",
    });
  });

  it("keeps the setup token server-side and swaps it for a session after verification", async () => {
    let passwordAuthorization: string | null = null;
    server.use(
      http.post(`${API_BASE}/auth/email/verify`, () =>
        HttpResponse.json({ setupToken: "setup-secret" }),
      ),
      http.post(`${API_BASE}/auth/password/set`, async ({ request }) => {
        passwordAuthorization = request.headers.get("authorization");
        return HttpResponse.json({ accessToken: "session-secret" });
      }),
    );

    await expect(
      verifySignupAndSetPasswordAction(
        null,
        form({
          email: "ada@example.com",
          code: "123456",
          password: "Strong1!pass",
          confirmPassword: "Strong1!pass",
        }),
      ),
    ).resolves.toMatchObject({ ok: true });

    expect(passwordAuthorization).toBe("Bearer setup-secret");
    expect(cookieValue("ps_session")).toBe("session-secret");
    expect(cookieValue("ps_setup")).toBeUndefined();
  });

  it("retains the setup token and returns an explicit password fallback after set-password fails", async () => {
    server.use(
      http.post(`${API_BASE}/auth/email/verify`, () =>
        HttpResponse.json({ setupToken: "setup-secret" }),
      ),
      http.post(`${API_BASE}/auth/password/set`, () =>
        HttpResponse.json({ message: "Temporary failure" }, { status: 503 }),
      ),
    );

    await expect(
      verifySignupAndSetPasswordAction(
        null,
        form({
          email: "ada@example.com",
          code: "123456",
          password: "Strong1!pass",
          confirmPassword: "Strong1!pass",
        }),
      ),
    ).resolves.toEqual({
      ok: false,
      error: {
        code: "SETUP_PASSWORD_PENDING",
        message: "Your email is verified. Create your password to finish setting up your account.",
      },
    });

    expect(cookieValue("ps_session")).toBeUndefined();
    expect(cookieValue("ps_setup")).toBe("setup-secret");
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
