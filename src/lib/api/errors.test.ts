import { describe, expect, it } from "vitest";
import {
  ApiContractError,
  ApiError,
  NetworkError,
  fieldErrorsFrom,
  isRetryableError,
  retryAfterFrom,
} from "./errors";
import {
  API_ERROR_CODES,
  APP_ERROR_CODES,
  CONTRACT_ERROR_COPY,
  ERROR_CODE_COPY,
  NETWORK_ERROR_COPY,
  TIMEOUT_ERROR_COPY,
  UNKNOWN_ERROR_COPY,
  copyForStatus,
  getErrorCode,
  getErrorCopy,
} from "./error-messages";

const apiError = (status: number, body: unknown = {}, headers?: HeadersInit) =>
  ApiError.fromResponse(status, body, headers ? new Headers(headers) : undefined);

describe("ApiError.fromResponse", () => {
  it("reads the NestJS body with a business code", () => {
    const error = apiError(422, {
      statusCode: 422,
      message: "Insufficient balance",
      error: "Unprocessable Entity",
      code: "INSUFFICIENT_BALANCE",
    });
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 422,
      code: "INSUFFICIENT_BALANCE",
      message: "Insufficient balance",
    });
  });

  it("handles class-validator's message array and derives field errors", () => {
    const error = apiError(400, {
      statusCode: 400,
      message: [
        "password must be longer than or equal to 8 characters",
        "email must be an email",
        "Something general",
      ],
      error: "Bad Request",
    });
    expect(error.message).toBe("password must be longer than or equal to 8 characters");
    expect(error.messages).toHaveLength(3);
    expect(error.fieldErrors).toEqual({
      password: ["password must be longer than or equal to 8 characters"],
      email: ["email must be an email"],
    });
  });

  it("falls back to the error label, then the status", () => {
    expect(apiError(404, { error: "Not Found" }).message).toBe("Not Found");
    expect(apiError(502, "<html>bad gateway</html>").message).toBe("HTTP 502");
    expect(apiError(500, null).code).toBeUndefined();
  });

  it("reads retry-after from the rate-limit headers", () => {
    expect(apiError(429, {}, { "x-ratelimit-reset": "42" }).retryAfterSeconds).toBe(42);
    expect(apiError(429, {}, { "retry-after": "7" }).retryAfterSeconds).toBe(7);
    expect(apiError(429, {}).retryAfterSeconds).toBeUndefined();
  });

  it("round-trips through the BFF's JSON (field errors and retry-after kept)", () => {
    const original = apiError(
      429,
      { message: "Too many", code: "ATTEMPTS_EXCEEDED" },
      { "retry-after": "30" },
    );
    const rebuilt = ApiError.fromResponse(429, original.toJSON());
    expect(rebuilt).toMatchObject({
      status: 429,
      code: "ATTEMPTS_EXCEEDED",
      retryAfterSeconds: 30,
    });

    const withFields = apiError(400, {
      message: ["name must be shorter than or equal to 60 characters"],
    });
    const json = JSON.parse(JSON.stringify(withFields)) as unknown;
    expect(ApiError.fromResponse(400, json).fieldErrors).toEqual(withFields.fieldErrors);
  });
});

describe("helpers", () => {
  it("fieldErrorsFrom ignores messages without a property prefix", () => {
    expect(fieldErrorsFrom(["Unsupported country or invalid phone number"])).toBeUndefined();
    expect(fieldErrorsFrom(["targetAmount.value must be a number"])).toEqual({
      "targetAmount.value": ["targetAmount.value must be a number"],
    });
  });

  it("retryAfterFrom tolerates epoch timestamps and junk", () => {
    const inTenSeconds = Math.floor(Date.now() / 1000) + 10;
    const value = retryAfterFrom(new Headers({ "x-ratelimit-reset": String(inTenSeconds) }));
    expect(value).toBeGreaterThanOrEqual(9);
    expect(value).toBeLessThanOrEqual(11);
    expect(retryAfterFrom(new Headers({ "retry-after": "soon" }))).toBeUndefined();
  });

  it("only network errors and 5xx are retryable", () => {
    expect(isRetryableError(new NetworkError("offline"))).toBe(true);
    expect(isRetryableError(apiError(503))).toBe(true);
    expect(isRetryableError(apiError(500))).toBe(true);
    expect(isRetryableError(apiError(429))).toBe(false);
    expect(isRetryableError(apiError(422))).toBe(false);
    expect(isRetryableError(new ApiContractError("/x", []))).toBe(false);
    expect(isRetryableError(new Error("boom"))).toBe(false);
  });
});

describe("error copy", () => {
  it("has user-facing copy for every documented error code", () => {
    for (const code of API_ERROR_CODES) {
      const copy = ERROR_CODE_COPY[code];
      expect(copy.message.length, code).toBeGreaterThan(10);
      expect(copy.message, code).not.toMatch(/[A-Z]{3,}_[A-Z]/); // no raw codes in copy
    }
  });

  it.each([
    ["WALLET_NAME_TAKEN", 409, "name"],
    ["INSUFFICIENT_BALANCE", 422, "amount"],
    ["ACCOUNT_NOT_FOUND", 422, "accountNumber"],
    ["IDENTITY_NOT_FOUND", 422, "idNumber"],
    ["ALLOCATION_EXCEEDS_SALARY", 422, "value"],
    ["INVALID_CURRENT_PASSWORD", 401, "currentPassword"],
    ["INVALID_PHONE", 422, "phoneNumber"],
  ])("%s maps to the %s field", (code, status, field) => {
    expect(getErrorCopy(apiError(status, { code })).field).toBe(field);
  });

  it("a known code wins over the status (ATTEMPTS_EXCEEDED is a daily limit)", () => {
    const error = apiError(429, { code: "ATTEMPTS_EXCEEDED" }, { "x-ratelimit-reset": "60" });
    expect(getErrorCopy(error).message).toMatch(/tomorrow/);
  });

  it("uses the context for errors documented without a code", () => {
    expect(getErrorCopy(apiError(409), "signup")).toMatchObject({ field: "email" });
    expect(getErrorCopy(apiError(401), "verifyEmail")).toMatchObject({ field: "code" });
    expect(getErrorCopy(apiError(401), "login").message).toBe("Incorrect email or password.");
    expect(getErrorCopy(apiError(413), "profileImage").field).toBe("image");
    expect(getErrorCopy(apiError(422), "kycLiveness").message).toMatch(/selfie/);
    // Unknown status for the context → status fallback
    expect(getErrorCopy(apiError(500), "signup")).toEqual(copyForStatus(500));
  });

  it.each([
    [400, /highlighted fields/],
    [401, /session has ended/],
    [403, /permission/],
    [404, /couldn't find/],
    [409, /conflicts/],
    [413, /too large/],
    [422, /couldn't process/],
    [500, /having trouble/],
    [503, /having trouble/],
    [418, /Something went wrong/],
  ])("falls back by status %i", (status, pattern) => {
    expect(getErrorCopy(apiError(status)).message).toMatch(pattern);
  });

  it("429 says when to try again", () => {
    expect(getErrorCopy(apiError(429, {}, { "x-ratelimit-reset": "12" })).message).toBe(
      "Too many attempts. Try again in 12 seconds.",
    );
    expect(getErrorCopy(apiError(429, {}, { "retry-after": "1" })).message).toMatch(
      /in 1 second\./,
    );
    expect(getErrorCopy(apiError(429)).message).toMatch(/wait a moment/);
  });

  it("covers network, timeout, contract and unknown errors", () => {
    expect(getErrorCopy(new NetworkError("x"))).toBe(NETWORK_ERROR_COPY);
    expect(getErrorCopy(new NetworkError("x", { isTimeout: true }))).toBe(TIMEOUT_ERROR_COPY);
    expect(getErrorCopy(new ApiContractError("/x", []))).toBe(CONTRACT_ERROR_COPY);
    expect(getErrorCopy("weird")).toBe(UNKNOWN_ERROR_COPY);
  });

  it("derives a stable code for every failure", () => {
    expect(getErrorCode(apiError(409, { code: "WALLET_NAME_TAKEN" }))).toBe("WALLET_NAME_TAKEN");
    expect(getErrorCode(apiError(401))).toBe(APP_ERROR_CODES.sessionExpired);
    expect(getErrorCode(apiError(404))).toBe("HTTP_404");
    expect(getErrorCode(new NetworkError("x"))).toBe(APP_ERROR_CODES.network);
    expect(getErrorCode(new NetworkError("x", { isTimeout: true }))).toBe(APP_ERROR_CODES.timeout);
    expect(getErrorCode(new ApiContractError("/x", []))).toBe(APP_ERROR_CODES.contract);
    expect(getErrorCode(new Error("x"))).toBe(APP_ERROR_CODES.unknown);
  });
});
