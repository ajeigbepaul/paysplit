import { beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";

import { displayFirstName, getCurrentUser } from "./get-current-user";
import { API_BASE } from "@/mocks/handlers";
import { server } from "@/mocks/server";
import { resetCookies } from "@/test/next-headers";

vi.mock("next/headers", () => import("@/test/next-headers"));

beforeEach(() => resetCookies({ ps_session: "session-secret" }));

describe("getCurrentUser", () => {
  it("returns the signed-in user from /auth/me with the session token", async () => {
    let authorization: string | null = null;
    server.use(
      http.get(`${API_BASE}/auth/me`, ({ request }) => {
        authorization = request.headers.get("authorization");
        return HttpResponse.json({ user: { firstName: "Paul", email: "paul@paysplit.com" } });
      }),
    );

    const me = await getCurrentUser("/welcome");
    expect(authorization).toBe("Bearer session-secret");
    expect(displayFirstName(me)).toBe("Paul");
  });

  it("sends an expired session to login and back to the page afterwards", async () => {
    server.use(
      http.get(`${API_BASE}/auth/me`, () =>
        HttpResponse.json({ statusCode: 401, message: "Unauthorized" }, { status: 401 }),
      ),
    );

    await expect(getCurrentUser("/welcome")).rejects.toMatchObject({
      digest: expect.stringContaining("/login?next=%2Fwelcome&reason=session-expired"),
    });
  });
});

describe("displayFirstName", () => {
  it("prefers the first name, then the email's local part", () => {
    expect(displayFirstName({ user: { firstName: "  Ada " } })).toBe("Ada");
    expect(displayFirstName({ user: { firstName: "", email: "ada.o@example.com" } })).toBe("ada.o");
    expect(displayFirstName({ user: {} })).toBe("there");
  });
});
