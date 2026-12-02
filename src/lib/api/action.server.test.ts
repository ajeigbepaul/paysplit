import { beforeEach, describe, expect, it, vi } from "vitest";
import { redirect } from "next/navigation";
import { z } from "zod";
import { cookieValue, resetCookies } from "@/test/next-headers";
import { ActionFailure, createAction, formDataToObject, toActionError } from "./action";
import { ApiError, NetworkError } from "./errors";
import { APP_ERROR_CODES } from "./error-messages";

vi.mock("next/headers", () => import("@/test/next-headers"));

const schema = z.object({
  name: z.string().min(1, "Enter a name"),
  amount: z.coerce.number().int().positive(),
});

beforeEach(() => resetCookies({ ps_session: "jwt-123" }));

describe("createAction", () => {
  it("validates, runs the handler with the session token and returns { ok, data }", async () => {
    const handler = vi.fn(async (input: z.infer<typeof schema>, { token }: { token: string }) => ({
      echoed: input.name,
      token,
    }));
    const action = createAction(schema, handler);
    await expect(action({ name: "Rent", amount: 5 })).resolves.toEqual({
      ok: true,
      data: { echoed: "Rent", token: "jwt-123" },
    });
    expect(handler).toHaveBeenCalledWith({ name: "Rent", amount: 5 }, { token: "jwt-123" });
  });

  it("returns field errors for invalid input without calling the handler", async () => {
    const handler = vi.fn();
    const result = await createAction(schema, handler)({ name: "", amount: -1 });
    expect(result).toEqual({
      ok: false,
      error: {
        code: APP_ERROR_CODES.validation,
        message: "Check the highlighted fields and try again.",
        fieldErrors: { name: ["Enter a name"], amount: [expect.any(String)] },
      },
    });
    expect(handler).not.toHaveBeenCalled();
  });

  it("accepts FormData from a <form action>", async () => {
    const form = new FormData();
    form.set("name", "Rent");
    form.set("amount", "12");
    const result = await createAction(schema, async (input) => input)(form);
    expect(result).toEqual({ ok: true, data: { name: "Rent", amount: 12 } });
  });

  it("refuses to run without a session", async () => {
    resetCookies();
    const handler = vi.fn();
    const result = await createAction(schema, handler)({ name: "x", amount: 1 });
    expect(result).toEqual({
      ok: false,
      error: expect.objectContaining({ code: "UNAUTHENTICATED", status: 401 }),
    });
    expect(handler).not.toHaveBeenCalled();
  });

  it("public actions run without a session and get no token", async () => {
    resetCookies();
    const action = createAction(schema, async (_input, { token }) => token, { auth: "public" });
    await expect(action({ name: "x", amount: 1 })).resolves.toEqual({ ok: true, data: null });
  });

  it("maps ApiError codes to copy and form fields", async () => {
    const action = createAction(schema, async () => {
      throw new ApiError({ status: 409, code: "WALLET_NAME_TAKEN", message: "Wallet name taken" });
    });
    await expect(action({ name: "x", amount: 1 })).resolves.toEqual({
      ok: false,
      error: {
        code: "WALLET_NAME_TAKEN",
        status: 409,
        message: "You already have a wallet with this name. Choose another name.",
        fieldErrors: { name: ["You already have a wallet with this name. Choose another name."] },
        retryAfterSeconds: undefined,
      },
    });
  });

  it("uses the error context for code-less errors", async () => {
    const action = createAction(
      schema,
      async () => {
        throw new ApiError({ status: 409, message: "Conflict" });
      },
      { auth: "public", errorContext: "signup" },
    );
    const result = await action({ name: "x", amount: 1 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.fieldErrors).toHaveProperty("email");
  });

  it("clears the session when upstream returns 401", async () => {
    const action = createAction(schema, async () => {
      throw new ApiError({ status: 401, message: "Unauthorized" });
    });
    const result = await action({ name: "x", amount: 1 });
    expect(result).toMatchObject({ ok: false, error: { code: "SESSION_EXPIRED", status: 401 } });
    expect(cookieValue("ps_session")).toBeUndefined();
  });

  it("never retries: the handler runs exactly once, even on a network error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const handler = vi.fn(async () => {
      throw new NetworkError("offline");
    });
    const result = await createAction(schema, handler)({ name: "x", amount: 1 });
    expect(result).toMatchObject({ ok: false, error: { code: "NETWORK_ERROR" } });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("returns a handler's ActionFailure as-is", async () => {
    const failure = {
      code: APP_ERROR_CODES.setupPasswordPending,
      message: "Create your password to finish.",
    };
    const action = createAction(
      schema,
      async () => {
        throw new ActionFailure(failure);
      },
      { auth: "public" },
    );
    await expect(action({ name: "x", amount: 1 })).resolves.toEqual({ ok: false, error: failure });
  });

  it("lets Next redirects through", async () => {
    const action = createAction(schema, async () => redirect("/"));
    await expect(action({ name: "x", amount: 1 })).rejects.toMatchObject({
      digest: expect.stringContaining("NEXT_REDIRECT"),
    });
  });

  it("hides unexpected errors behind generic copy", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const action = createAction(schema, async () => {
      throw new Error("secret stack detail");
    });
    const result = await action({ name: "x", amount: 1 });
    expect(result).toMatchObject({ ok: false, error: { code: "UNKNOWN_ERROR" } });
    expect(JSON.stringify(result)).not.toContain("secret");
    expect(log).toHaveBeenCalled();
  });
});

describe("helpers", () => {
  it("formDataToObject keeps files, groups repeats and drops empty file inputs", () => {
    const form = new FormData();
    form.append("tag", "a");
    form.append("tag", "b");
    form.append("front", new File([new Uint8Array(1)], "front.jpg", { type: "image/jpeg" }));
    form.append("back", new File([], "", { type: "application/octet-stream" }));
    const object = formDataToObject(form);
    expect(object.tag).toEqual(["a", "b"]);
    expect(object.front).toBeInstanceOf(File);
    expect(object).not.toHaveProperty("back");
  });

  it("toActionError merges API field errors with the copy's field", () => {
    const error = new ApiError({
      status: 422,
      code: "INSUFFICIENT_BALANCE",
      message: "x",
      fieldErrors: { amount: ["amount must be positive"] },
    });
    expect(toActionError(error).fieldErrors).toEqual({
      amount: [
        "amount must be positive",
        "The amount is more than this wallet's available balance.",
      ],
    });
  });
});
