import "server-only";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { getSession, tryClearSession } from "@/lib/session";
import { ApiError, type FieldErrors } from "./errors";
import { APP_ERROR_CODES, getErrorCode, getErrorCopy, type ErrorContext } from "./error-messages";

/**
 * The one shape every Server Action follows (ADR-0003 §4, ADR-0005 §2, ADR-0013):
 * validate → authenticate → call upstream → map errors → return a typed result.
 *
 * Actions **never retry**: money POSTs have no idempotency keys upstream (A13).
 *
 * ```ts
 * // features/wallets/actions.ts
 * "use server";
 * export const createWallet = createAction(createWalletRequestSchema, async (input, { token }) => {
 *   const wallet = await apiFetch(endpoints.wallets.list(), { method: "POST", json: input, token, schema: walletSchema });
 *   refresh();
 *   return { id: wallet.id };
 * });
 * ```
 */

export type ActionError = {
  code: string;
  message: string;
  status?: number;
  /** Field → messages, for inline form errors. */
  fieldErrors?: FieldErrors;
  retryAfterSeconds?: number;
};

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: ActionError };

/** Throw from a handler to return a specific failure (e.g. `SETUP_PASSWORD_PENDING`, ADR-0012). */
export class ActionFailure extends Error {
  override readonly name = "ActionFailure";
  readonly error: ActionError;

  constructor(error: ActionError) {
    super(error.message);
    this.error = error;
  }
}

type SessionContext = { token: string };
type PublicContext = { token: null };

type BaseOptions = {
  /** Picks copy for errors the API documents without a `code` (e.g. 409 on signup). */
  errorContext?: ErrorContext;
};

/** Server Action input: a plain object, or `FormData` from a `<form action>` (files included). */
export type ActionInput<S extends z.ZodType> = z.input<S> | FormData;

export type Action<S extends z.ZodType, R> = (input: ActionInput<S>) => Promise<ActionResult<R>>;

/** `FormData` → object. Repeated keys become arrays; files stay `File`s. */
export function formDataToObject(formData: FormData): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const key of new Set(formData.keys())) {
    const values = formData
      .getAll(key)
      .filter((value) => !(value instanceof File && value.size === 0 && value.name === ""));
    if (values.length === 0) continue;
    result[key] = values.length === 1 ? values[0] : values;
  }
  return result;
}

function mergeFieldErrors(...sources: (FieldErrors | undefined)[]): FieldErrors | undefined {
  const merged: FieldErrors = {};
  for (const source of sources) {
    if (!source) continue;
    for (const [field, messages] of Object.entries(source)) {
      merged[field] = [...new Set([...(merged[field] ?? []), ...messages])];
    }
  }
  return Object.keys(merged).length > 0 ? merged : undefined;
}

/** Maps any thrown value to the serialisable error a form can render. */
export function toActionError(error: unknown, context?: ErrorContext): ActionError {
  if (error instanceof ActionFailure) return error.error;
  const copy = getErrorCopy(error, context);
  const apiError = error instanceof ApiError ? error : undefined;
  return {
    code: getErrorCode(error),
    message: copy.message,
    status: apiError?.status,
    fieldErrors: mergeFieldErrors(
      apiError?.fieldErrors,
      copy.field ? { [copy.field]: [copy.message] } : undefined,
    ),
    retryAfterSeconds: apiError?.retryAfterSeconds,
  };
}

function validationError(error: z.ZodError): ActionError {
  const { formErrors, fieldErrors } = z.flattenError(error);
  const fields = Object.fromEntries(
    Object.entries(fieldErrors).filter((entry): entry is [string, string[]] =>
      Array.isArray(entry[1]),
    ),
  );
  return {
    code: APP_ERROR_CODES.validation,
    message: formErrors[0] ?? "Check the highlighted fields and try again.",
    fieldErrors: Object.keys(fields).length > 0 ? fields : undefined,
  };
}

const NOT_SIGNED_IN: ActionError = {
  code: APP_ERROR_CODES.unauthenticated,
  status: 401,
  message: "Your session has ended. Please log in again.",
};

export function createAction<S extends z.ZodType, R>(
  schema: S,
  handler: (input: z.output<S>, context: SessionContext) => Promise<R>,
  options?: BaseOptions & { auth?: "session" },
): Action<S, R>;
export function createAction<S extends z.ZodType, R>(
  schema: S,
  handler: (input: z.output<S>, context: PublicContext) => Promise<R>,
  options: BaseOptions & { auth: "public" },
): Action<S, R>;
export function createAction<S extends z.ZodType, R>(
  schema: S,
  handler: (input: z.output<S>, context: SessionContext & PublicContext) => Promise<R>,
  options: BaseOptions & { auth?: "session" | "public" } = {},
): Action<S, R> {
  const { auth = "session", errorContext } = options;

  return async (input) => {
    const parsed = await schema.safeParseAsync(
      input instanceof FormData ? formDataToObject(input) : input,
    );
    if (!parsed.success) return { ok: false, error: validationError(parsed.error) };

    let token: string | null = null;
    if (auth === "session") {
      const session = await getSession();
      if (!session) return { ok: false, error: NOT_SIGNED_IN };
      token = session.token;
    }

    try {
      // The overloads guarantee the handler only sees the context it declared.
      const data = await handler(parsed.data, { token } as SessionContext & PublicContext);
      return { ok: true, data };
    } catch (error) {
      // Let redirect(), notFound() and other Next control flow through.
      unstable_rethrow(error);
      if (auth === "session" && error instanceof ApiError && error.status === 401) {
        await tryClearSession();
      }
      if (!(error instanceof ApiError) && !(error instanceof ActionFailure)) {
        console.error("[action] unexpected failure", error);
      }
      return { ok: false, error: toActionError(error, errorContext) };
    }
  };
}
