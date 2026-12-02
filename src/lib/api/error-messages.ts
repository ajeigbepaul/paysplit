import { ApiContractError, ApiError, NetworkError } from "./errors";

/**
 * User-facing copy for every API error (API-FINDINGS A10, A14; api-analysis §6).
 *
 * Lookup order:
 * 1. The business `code` the API sent (e.g. `WALLET_NAME_TAKEN`).
 * 2. Errors the API documents without a `code`, keyed by the calling context and status
 *    (e.g. 409 on signup = "email already registered").
 * 3. A fallback by HTTP status, then network / contract errors.
 *
 * `field` names the form field the message belongs to, so forms can show it inline.
 */

export type ErrorCopy = {
  message: string;
  /** Request-body field the error belongs to, when there is one. */
  field?: string;
  /** Short heading for alerts and toasts. */
  title?: string;
};

export const API_ERROR_CODES = [
  // auth
  "ACCOUNT_SETUP_INCOMPLETE",
  "INVALID_CURRENT_PASSWORD",
  "PASSWORD_UNCHANGED",
  // kyc and salary-account identity
  "IDENTITY_NOT_FOUND",
  "NAME_MISMATCH",
  "DOB_MISMATCH",
  "ATTEMPTS_EXCEEDED",
  "PROVIDER_UNAVAILABLE",
  "SALARY_ACCOUNT_IDENTITY_NOT_NEEDED",
  "ID_ALREADY_USED",
  // profile
  "NAME_LOCKED",
  "INVALID_PHONE",
  // wallets
  "WALLET_NAME_TAKEN",
  "INVALID_CATEGORY",
  "WALLET_NOT_EMPTY",
  "INSUFFICIENT_BALANCE",
  // banks and beneficiaries
  "BANK_LOOKUP_UNAVAILABLE",
  "ACCOUNT_NOT_FOUND",
  "UNKNOWN_BANK",
  "BENEFICIARY_EXISTS",
  // split rules
  "DESTINATION_HAS_RULE",
  "ALLOCATION_EXCEEDS_SALARY",
  "DESTINATION_NOT_FOUND",
  "INVALID_RULE_VALUE",
  // split runs
  "SALARY_ACCOUNT_NOT_ACTIVE",
  "NO_ACTIVE_RULES",
  "NOTHING_TO_SPLIT",
  "SPLIT_RUN_NOT_FOUND",
  // salary account (dev)
  "SIMULATION_DISABLED",
  "KYC_REQUIRED",
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

/** Codes this app creates itself (never sent by the API). */
export const APP_ERROR_CODES = {
  validation: "VALIDATION_FAILED",
  unauthenticated: "UNAUTHENTICATED",
  sessionExpired: "SESSION_EXPIRED",
  network: "NETWORK_ERROR",
  timeout: "TIMEOUT",
  contract: "UNEXPECTED_RESPONSE",
  unknown: "UNKNOWN_ERROR",
  /** ADR-0012: email verified but `password/set` failed; continue on the fallback step. */
  setupPasswordPending: "SETUP_PASSWORD_PENDING",
} as const;

export const ERROR_CODE_COPY: Record<ApiErrorCode, ErrorCopy> = {
  ACCOUNT_SETUP_INCOMPLETE: {
    title: "Finish creating your account",
    message:
      "You haven't finished setting up your account. We've emailed you a new verification code.",
  },
  INVALID_CURRENT_PASSWORD: {
    message: "Your current password is incorrect.",
    field: "currentPassword",
  },
  PASSWORD_UNCHANGED: {
    message: "Your new password must be different from your current password.",
    field: "newPassword",
  },
  IDENTITY_NOT_FOUND: {
    title: "We couldn't verify that number",
    message: "We couldn't find a record for that number. Check the digits and try again.",
    field: "idNumber",
  },
  NAME_MISMATCH: {
    title: "Your name doesn't match",
    message:
      "The name on this record doesn't match the name on your PaySplit account. Use an ID registered in the same name.",
  },
  DOB_MISMATCH: {
    title: "Date of birth doesn't match",
    message: "The date of birth on this record doesn't match your verified identity.",
  },
  ATTEMPTS_EXCEEDED: {
    title: "Too many attempts today",
    message: "You've reached today's limit for identity checks. Please try again tomorrow.",
  },
  PROVIDER_UNAVAILABLE: {
    title: "Verification is unavailable",
    message:
      "Our verification partner is unavailable right now. Please try again in a few minutes.",
  },
  SALARY_ACCOUNT_IDENTITY_NOT_NEEDED: {
    message: "Your salary account doesn't need another ID. It's active or already being set up.",
  },
  ID_ALREADY_USED: {
    message: "This ID number is already linked to another PaySplit account.",
    field: "idNumber",
  },
  NAME_LOCKED: {
    message: "Your name can't be changed after your identity has been verified.",
    field: "firstName",
  },
  INVALID_PHONE: {
    message: "Enter a valid phone number.",
    field: "phoneNumber",
  },
  WALLET_NAME_TAKEN: {
    message: "You already have a wallet with this name. Choose another name.",
    field: "name",
  },
  INVALID_CATEGORY: {
    message: "Choose a valid category.",
    field: "categoryId",
  },
  WALLET_NOT_EMPTY: {
    title: "This wallet isn't empty",
    message: "Move the balance back to your salary account before deleting this wallet.",
  },
  INSUFFICIENT_BALANCE: {
    message: "The amount is more than this wallet's available balance.",
    field: "amount",
  },
  BANK_LOOKUP_UNAVAILABLE: {
    title: "Bank lookup is unavailable",
    message: "We can't reach the banks right now. Please try again in a few minutes.",
  },
  ACCOUNT_NOT_FOUND: {
    message: "We couldn't find an account with that number at this bank.",
    field: "accountNumber",
  },
  UNKNOWN_BANK: {
    message: "Choose a bank from the list.",
    field: "bankCode",
  },
  BENEFICIARY_EXISTS: {
    message: "You've already added this account as a beneficiary.",
    field: "accountNumber",
  },
  DESTINATION_HAS_RULE: {
    title: "This destination already has a rule",
    message: "Each wallet or beneficiary can have one split rule. Edit the existing rule instead.",
    field: "destination",
  },
  ALLOCATION_EXCEEDS_SALARY: {
    message: "Your rules would allocate more than your monthly salary. Reduce this amount.",
    field: "value",
  },
  DESTINATION_NOT_FOUND: {
    message: "That wallet or beneficiary no longer exists. Choose another destination.",
    field: "destination",
  },
  INVALID_RULE_VALUE: {
    message: "Enter a valid amount or percentage.",
    field: "value",
  },
  SALARY_ACCOUNT_NOT_ACTIVE: {
    title: "Your salary account isn't active yet",
    message: "You can run a split once your salary account is active.",
  },
  NO_ACTIVE_RULES: {
    title: "No active rules",
    message: "Activate at least one split rule before running a split.",
  },
  NOTHING_TO_SPLIT: {
    title: "Nothing to split",
    message: "Your salary account balance is empty, so there's nothing to split right now.",
  },
  SPLIT_RUN_NOT_FOUND: {
    message: "We couldn't find that split run.",
  },
  SIMULATION_DISABLED: {
    message: "Salary simulation is turned off in this environment.",
  },
  KYC_REQUIRED: {
    title: "Verify your identity first",
    message: "Complete identity verification before simulating a salary credit.",
  },
};

/**
 * Where an error happened. Used only for errors the API documents without a `code`.
 */
export type ErrorContext =
  | "signup"
  | "verifyEmail"
  | "setPassword"
  | "login"
  | "verifyResetCode"
  | "resetPassword"
  | "kycProfile"
  | "kycInternational"
  | "kycLiveness"
  | "profileImage";

const CONTEXT_COPY: Record<ErrorContext, Partial<Record<number, ErrorCopy>>> = {
  signup: {
    409: { message: "An account with this email already exists. Log in instead.", field: "email" },
  },
  verifyEmail: {
    401: { message: "That code is invalid or has expired. Request a new code.", field: "code" },
  },
  setPassword: {
    401: { message: "Your setup session has expired. Verify your email again to continue." },
    409: { message: "You've already set a password. Log in instead." },
  },
  login: {
    401: { message: "Incorrect email or password." },
  },
  verifyResetCode: {
    401: { message: "That code is invalid or has expired. Request a new code.", field: "code" },
  },
  resetPassword: {
    401: { message: "Verify your reset code before choosing a new password." },
  },
  kycProfile: {
    400: { message: "Choose a supported country and enter a valid phone number." },
  },
  kycInternational: {
    422: {
      message:
        "We couldn't accept this document. Upload a clear photo of a valid document in your name.",
    },
  },
  kycLiveness: {
    409: { message: "Verify your ID before taking your selfie." },
    422: {
      message:
        "We couldn't verify your selfie. Face the camera in good light, with nothing covering your face, and try again.",
    },
  },
  profileImage: {
    413: { message: "That image is too large. Choose one under 4 MB.", field: "image" },
    422: { message: "Upload a PNG, JPG or WebP image.", field: "image" },
  },
};

export const NETWORK_ERROR_COPY: ErrorCopy = {
  title: "You're offline",
  message: "We couldn't reach PaySplit. Check your connection and try again.",
};

export const TIMEOUT_ERROR_COPY: ErrorCopy = {
  title: "This is taking too long",
  message:
    "PaySplit took too long to respond. Check whether your change went through before trying again.",
};

export const CONTRACT_ERROR_COPY: ErrorCopy = {
  title: "Something went wrong",
  message: "We received an unexpected response. Please refresh the page.",
};

export const UNKNOWN_ERROR_COPY: ErrorCopy = {
  title: "Something went wrong",
  message: "Something went wrong. Please try again.",
};

function rateLimitMessage(seconds?: number): string {
  if (seconds === undefined || seconds <= 0)
    return "Too many attempts. Please wait a moment and try again.";
  return `Too many attempts. Try again in ${seconds} second${seconds === 1 ? "" : "s"}.`;
}

/** Copy by HTTP status, for errors with no known code. */
export function copyForStatus(status: number, retryAfterSeconds?: number): ErrorCopy {
  switch (status) {
    case 400:
      return { message: "Some details aren't valid. Check the highlighted fields and try again." };
    case 401:
      return { title: "Session ended", message: "Your session has ended. Please log in again." };
    case 403:
      return { message: "You don't have permission to do that." };
    case 404:
      return { message: "We couldn't find what you were looking for." };
    case 409:
      return {
        message: "That conflicts with something that already exists. Refresh and try again.",
      };
    case 413:
      return { message: "That file is too large." };
    case 422:
      return { message: "We couldn't process that. Check the details and try again." };
    case 429:
      return { title: "Slow down", message: rateLimitMessage(retryAfterSeconds) };
    default:
      if (status >= 500) {
        return {
          title: "PaySplit is having trouble",
          message: "PaySplit is having trouble right now. Please try again shortly.",
        };
      }
      return UNKNOWN_ERROR_COPY;
  }
}

export function isKnownErrorCode(code: string | undefined): code is ApiErrorCode {
  return code !== undefined && Object.hasOwn(ERROR_CODE_COPY, code);
}

/** Resolves any thrown value to user-facing copy. */
export function getErrorCopy(error: unknown, context?: ErrorContext): ErrorCopy {
  if (error instanceof ApiError) {
    // A known code wins over the status: ATTEMPTS_EXCEEDED is a 429 with a *daily*
    // limit, so the generic "try again in N seconds" would mislead.
    if (isKnownErrorCode(error.code)) return ERROR_CODE_COPY[error.code];
    const contextual = context ? CONTEXT_COPY[context][error.status] : undefined;
    return contextual ?? copyForStatus(error.status, error.retryAfterSeconds);
  }
  if (error instanceof NetworkError)
    return error.isTimeout ? TIMEOUT_ERROR_COPY : NETWORK_ERROR_COPY;
  if (error instanceof ApiContractError) return CONTRACT_ERROR_COPY;
  return UNKNOWN_ERROR_COPY;
}

/** The app-level code for any thrown value (the API's code when it sent one). */
export function getErrorCode(error: unknown): string {
  if (error instanceof ApiError) {
    return (
      error.code ?? (error.status === 401 ? APP_ERROR_CODES.sessionExpired : `HTTP_${error.status}`)
    );
  }
  if (error instanceof NetworkError) {
    return error.isTimeout ? APP_ERROR_CODES.timeout : APP_ERROR_CODES.network;
  }
  if (error instanceof ApiContractError) return APP_ERROR_CODES.contract;
  return APP_ERROR_CODES.unknown;
}
