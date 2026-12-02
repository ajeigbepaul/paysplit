import { ids } from "./ids";

/**
 * Signed-in user, onboarding, KYC, salary account, setup and settings.
 * SYNTHETIC until recorded from sandbox with the project owner's test account (ADR-0006):
 * key names follow the API's prose and will be corrected from real payloads.
 */

export const onboarding = {
  kycStatus: "approved",
  setupChecklist: { income: true, wallet: true, beneficiary: true, splitRule: true },
  progress: { percent: 100 },
  salaryAccountStatus: "active",
  nextStep: null,
};

export const user = {
  id: ids.user,
  email: "ada.okafor@example.com",
  firstName: "Ada",
  lastName: "Okafor",
  phoneNumber: "+2348031234567",
  profileImageUrl: null,
  emailVerified: true,
  createdAt: "2026-06-03T09:15:00.000Z",
};

/** `GET /auth/me`. */
export const me = { user, onboarding };

/** `POST /auth/login` / `password/set` / `password/change` (synthetic token). */
export const sessionResponse = {
  accessToken: "synthetic.jwt.token",
  user,
  onboarding,
};

/** `GET /kyc/status`. */
export const kycStatus = {
  status: "approved",
  currentStep: "complete",
  steps: {
    profile: { status: "completed", completedAt: "2026-06-03T09:20:00.000Z" },
    identity: { status: "completed", completedAt: "2026-06-03T09:24:00.000Z" },
    liveness: { status: "completed", completedAt: "2026-06-03T09:26:00.000Z" },
  },
  attemptsRemaining: 3,
  country: "NG",
  method: "bvn",
};

/** `GET /salary-account`. */
export const salaryAccount = {
  status: "active",
  balance: 12_500_000,
  accountNumber: "9012345678",
  accountName: "Ada Okafor / PaySplit",
  bankName: "HePaid MFB",
  actionRequired: null,
  updatedAt: "2026-11-28T08:00:00.000Z",
};

/** `GET /setup/income`. */
export const income = {
  employerName: "Konga Technologies",
  monthlyAmount: 85_000_000,
  paydayDay: 28,
  nextPayday: "2026-12-28",
  updatedAt: "2026-06-03T09:30:00.000Z",
};

/** `GET /setup/progress`. */
export const setupProgress = {
  setupChecklist: onboarding.setupChecklist,
  progress: { percent: 100, completed: 4, total: 4 },
};

/** `GET /users/me/notification-preferences`. */
export const notificationPreferences = {
  push: {
    salaryReceived: true,
    splitCompleted: true,
    transferUpdates: true,
    accountUpdates: false,
  },
  sms: {
    salaryReceived: false,
    splitCompleted: false,
    transferUpdates: false,
    accountUpdates: false,
  },
  email: {
    salaryReceived: true,
    splitCompleted: true,
    transferUpdates: true,
    accountUpdates: true,
  },
};

/** `GET /users/me/profile`. */
export const profile = {
  user,
  accountId: "PS-0042-7781",
  memberSince: "2026-06-03T09:15:00.000Z",
  tier: "Tier 2",
  accountDetails: {
    accountNumber: salaryAccount.accountNumber,
    accountName: salaryAccount.accountName,
    bankName: salaryAccount.bankName,
    status: salaryAccount.status,
  },
  income,
  notificationPreferences,
  kycStatus: "approved",
};
