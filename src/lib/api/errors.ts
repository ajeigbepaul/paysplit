import type { z } from "zod";

/**
 * Error types shared by the server client, the BFF and the browser client (API-FINDINGS A14).
 * No server-only imports: the browser rebuilds an `ApiError` from the BFF's JSON.
 */

export type FieldErrors = Record<string, string[]>;

/** The NestJS error body: `{ statusCode, message: string | string[], error, code? }`. */
export type UpstreamErrorBody = {
  statusCode?: number;
  message?: string | string[];
  error?: string;
  code?: string;
  /** Added by our BFF, which forwards errors it has already parsed. */
  fieldErrors?: unknown;
  retryAfterSeconds?: unknown;
};

export type ApiErrorInit = {
  status: number;
  code?: string;
  message: string;
  messages?: string[];
  fieldErrors?: FieldErrors;
  retryAfterSeconds?: number;
};

/** A non-2xx answer from the PaySplit API (or the BFF in front of it). */
export class ApiError extends Error {
  override readonly name = "ApiError";
  readonly status: number;
  readonly code?: string;
  /** Every message the API sent (class-validator sends several). */
  readonly messages: string[];
  readonly fieldErrors?: FieldErrors;
  /** From `x-ratelimit-reset` / `retry-after` on a 429. */
  readonly retryAfterSeconds?: number;

  constructor(init: ApiErrorInit) {
    super(init.message);
    this.status = init.status;
    this.code = init.code;
    this.messages = init.messages ?? [init.message];
    this.fieldErrors = init.fieldErrors;
    this.retryAfterSeconds = init.retryAfterSeconds;
  }

  /** Builds an error from a parsed (or unparsable) upstream body and its headers. */
  static fromResponse(status: number, body: unknown, headers?: Headers): ApiError {
    const parsed = isRecord(body) ? (body as UpstreamErrorBody) : {};
    const messages = normaliseMessages(parsed.message);
    const fallback = typeof parsed.error === "string" ? parsed.error : `HTTP ${status}`;
    const fieldErrors =
      asFieldErrors(parsed.fieldErrors) ??
      (status === 400 || status === 422 ? fieldErrorsFrom(messages) : undefined);
    const bodyRetry =
      typeof parsed.retryAfterSeconds === "number" ? parsed.retryAfterSeconds : undefined;
    return new ApiError({
      status,
      code: typeof parsed.code === "string" ? parsed.code : undefined,
      message: messages[0] ?? fallback,
      messages: messages.length > 0 ? messages : [fallback],
      fieldErrors,
      retryAfterSeconds: (headers ? retryAfterFrom(headers) : undefined) ?? bodyRetry,
    });
  }

  /** A plain, serialisable view (for the BFF response and Server Action results). */
  toJSON() {
    return {
      statusCode: this.status,
      code: this.code,
      message: this.messages.length > 1 ? this.messages : this.message,
      fieldErrors: this.fieldErrors,
      retryAfterSeconds: this.retryAfterSeconds,
    };
  }
}

/** The response did not match the Zod schema we expected (ADR-0006). */
export class ApiContractError extends Error {
  override readonly name = "ApiContractError";
  readonly path: string;
  readonly issues: z.core.$ZodIssue[];

  constructor(path: string, issues: z.core.$ZodIssue[], message?: string) {
    super(message ?? `Unexpected response shape from ${path}`);
    this.path = path;
    this.issues = issues;
  }
}

/** The request never got an HTTP answer: offline, DNS, reset, or our timeout. */
export class NetworkError extends Error {
  override readonly name = "NetworkError";
  readonly isTimeout: boolean;

  constructor(message: string, options: { cause?: unknown; isTimeout?: boolean } = {}) {
    super(message, { cause: options.cause });
    this.isTimeout = options.isTimeout ?? false;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function isNetworkError(error: unknown): error is NetworkError {
  return error instanceof NetworkError;
}

export function isApiContractError(error: unknown): error is ApiContractError {
  return error instanceof ApiContractError;
}

/** Only failures that could succeed on a retry: network trouble and 5xx. Never 4xx. */
export function isRetryableError(error: unknown): boolean {
  return isNetworkError(error) || (isApiError(error) && error.status >= 500);
}

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normaliseMessages(message: unknown): string[] {
  if (typeof message === "string" && message.trim()) return [message];
  if (Array.isArray(message)) {
    return message.filter((m): m is string => typeof m === "string" && m.trim() !== "");
  }
  return [];
}

/**
 * class-validator messages start with the property path:
 * `"password must be longer than or equal to 8 characters"`,
 * `"targetAmount.value must be a number"`. Messages without one are left out.
 */
const PROPERTY_PREFIX = /^([a-zA-Z_][\w]*(?:\.[\w]+)*)\s+(?:must|should|is|has)\b/;

export function fieldErrorsFrom(messages: readonly string[]): FieldErrors | undefined {
  const result: FieldErrors = {};
  for (const message of messages) {
    const field = PROPERTY_PREFIX.exec(message)?.[1];
    if (!field) continue;
    (result[field] ??= []).push(message);
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

function asFieldErrors(value: unknown): FieldErrors | undefined {
  if (!isRecord(value)) return undefined;
  const entries = Object.entries(value).filter(
    (entry): entry is [string, string[]] =>
      Array.isArray(entry[1]) && entry[1].every((m) => typeof m === "string"),
  );
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

/** Seconds until the rate-limit window resets, from the API's headers. */
export function retryAfterFrom(headers: Headers): number | undefined {
  for (const name of ["retry-after", "x-ratelimit-reset"]) {
    const raw = headers.get(name);
    if (raw === null) continue;
    const value = Number(raw);
    if (!Number.isFinite(value) || value < 0) continue;
    // Observed as "seconds until reset" (60); tolerate an epoch timestamp too.
    const seconds = value > 1e9 ? value - Date.now() / 1000 : value;
    return Math.max(0, Math.ceil(seconds));
  }
  return undefined;
}
