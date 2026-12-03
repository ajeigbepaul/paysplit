import { categories } from "./reference";
import { ids } from "./ids";

/**
 * Wallets, beneficiaries, split rules, split runs, transactions, dashboard, notifications.
 * SYNTHETIC until recorded from sandbox with the project owner's test account (ADR-0006).
 * All amounts are integer kobo (₦850,000 = 85000000).
 */

const category = (slug: string) => {
  const found = categories.find((c) => c.slug === slug);
  if (!found) throw new Error(`Unknown category slug: ${slug}`);
  return found;
};

const page = <T>(items: T[], meta: { page?: number; limit?: number; total?: number } = {}) => {
  const limit = meta.limit ?? 10;
  const total = meta.total ?? items.length;
  return {
    data: items,
    meta: { page: meta.page ?? 1, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
};

// ---------------------------------------------------------------------------
// Wallets
// ---------------------------------------------------------------------------

export const walletEmergency = {
  id: ids.walletEmergency,
  name: "Emergency Fund",
  categoryId: category("emergency").id,
  category: category("emergency"),
  accentColor: "green",
  balance: 25_500_000,
  targetAmount: 100_000_000,
  goalProgress: 25.5,
  rule: {
    id: ids.ruleEmergency,
    name: "Emergency 20%",
    method: "percentage",
    value: 20,
    status: "active",
    priority: 1,
  },
  createdAt: "2026-06-03T09:35:00.000Z",
};

export const walletVacation = {
  id: ids.walletVacation,
  name: "Lisbon 2027",
  categoryId: category("vacation").id,
  category: category("vacation"),
  accentColor: "purple",
  balance: 0,
  targetAmount: null,
  goalProgress: null,
  rule: {
    id: ids.ruleVacation,
    name: "Vacation ₦50k",
    method: "fixed",
    value: 5_000_000,
    status: "paused",
    priority: 3,
  },
  createdAt: "2026-07-10T12:00:00.000Z",
};

export const wallets = [walletEmergency, walletVacation];

export const walletDetail = {
  ...walletEmergency,
  availableBalance: 25_500_000,
  totalAllocated: 34_000_000,
  totalMovedBack: 8_500_000,
};

// ---------------------------------------------------------------------------
// Beneficiaries and resolve
// ---------------------------------------------------------------------------

export const beneficiaryMum = {
  id: ids.beneficiaryMum,
  accountName: "NGOZI OKAFOR",
  accountNumber: "0123452345",
  bankCode: "058",
  bankName: "Guaranty Trust Bank",
  categoryId: category("family-support").id,
  category: category("family-support"),
  narration: "Monthly support",
  status: "active",
  totalAllocated: 30_000_000,
  rule: {
    id: ids.ruleMum,
    name: "Mum ₦100k",
    method: "fixed",
    value: 10_000_000,
    status: "active",
    priority: 2,
  },
  createdAt: "2026-06-03T09:40:00.000Z",
};

export const beneficiaryLandlord = {
  id: ids.beneficiaryLandlord,
  accountName: "TUNDE BELLO PROPERTIES",
  accountNumber: "2033445566",
  bankCode: "033",
  bankName: "United Bank For Africa",
  categoryId: category("rent-housing").id,
  category: category("rent-housing"),
  narration: null,
  status: "paused",
  totalAllocated: 0,
  rule: null,
  createdAt: "2026-08-01T10:00:00.000Z",
};

export const beneficiaries = page([beneficiaryMum, beneficiaryLandlord]);
export const beneficiaryDetail = { ...beneficiaryMum, lastTransferAt: "2026-11-28T08:01:30.000Z" };

export const resolvedAccount = {
  bankCode: "058",
  bankName: "Guaranty Trust Bank",
  accountNumber: "0123452345",
  accountName: "NGOZI OKAFOR",
};

// ---------------------------------------------------------------------------
// Transactions
// ---------------------------------------------------------------------------

export const txSalary = {
  id: ids.txSalary,
  reference: "PS-CR-20261128-0001",
  type: "salary",
  direction: "in",
  status: "success",
  amount: 85_000_000,
  signedAmount: 85_000_000,
  fee: 0,
  narration: "NOV SALARY KONGA TECH",
  category: null,
  source: { type: "salary", name: "Konga Technologies" },
  destination: null,
  createdAt: "2026-11-28T07:59:00.000Z",
  completedAt: "2026-11-28T07:59:02.000Z",
};

export const txWallet = {
  id: ids.txWallet,
  reference: "PS-SP-20261128-0002",
  type: "wallet",
  direction: "out",
  status: "success",
  amount: 17_000_000,
  signedAmount: -17_000_000,
  fee: 0,
  narration: "Split: Emergency 20%",
  category: category("emergency"),
  destination: { id: ids.walletEmergency, type: "wallet", name: "Emergency Fund" },
  walletId: ids.walletEmergency,
  splitRunId: ids.splitRunLatest,
  createdAt: "2026-11-28T08:00:00.000Z",
  completedAt: "2026-11-28T08:00:00.000Z",
};

export const txBeneficiary = {
  id: ids.txBeneficiary,
  reference: "PS-TR-20261128-0003",
  type: "beneficiary",
  direction: "out",
  status: "pending",
  amount: 10_000_000,
  signedAmount: -10_000_000,
  fee: 5_375,
  narration: "Monthly support",
  category: category("family-support"),
  destination: {
    id: ids.beneficiaryMum,
    type: "beneficiary",
    name: "NGOZI OKAFOR",
    accountNumber: "0123452345",
    bankName: "Guaranty Trust Bank",
  },
  beneficiaryId: ids.beneficiaryMum,
  splitRunId: ids.splitRunLatest,
  createdAt: "2026-11-28T08:00:01.000Z",
  completedAt: null,
};

export const txMoveBack = {
  id: ids.txMoveBack,
  reference: "PS-MV-20261120-0004",
  type: "wallet",
  direction: "in",
  status: "success",
  amount: 8_500_000,
  signedAmount: 8_500_000,
  fee: 0,
  narration: "Moved back from Emergency Fund",
  category: category("emergency"),
  source: { id: ids.walletEmergency, type: "wallet", name: "Emergency Fund" },
  walletId: ids.walletEmergency,
  createdAt: "2026-11-20T14:22:00.000Z",
  completedAt: "2026-11-20T14:22:00.000Z",
};

export const transactions = page([txBeneficiary, txWallet, txSalary, txMoveBack], { total: 4 });
export const transactionDetail = { ...txWallet, balanceAfter: 68_000_000 };

export const walletActivity = page([
  { ...txWallet, walletName: "Emergency Fund" },
  { ...txMoveBack, walletName: "Emergency Fund" },
]);
export const walletTransactions = page([txWallet, txMoveBack]);
export const beneficiaryTransactions = page([txBeneficiary]);

/** `GET /transactions/export` (CSV; synthetic columns). */
export const transactionsCsv = [
  "date,reference,type,direction,status,amount,narration",
  "2026-11-28T08:00:01.000Z,PS-TR-20261128-0003,beneficiary,out,pending,-100000.00,Monthly support",
  "2026-11-28T08:00:00.000Z,PS-SP-20261128-0002,wallet,out,success,-170000.00,Split: Emergency 20%",
  "2026-11-28T07:59:00.000Z,PS-CR-20261128-0001,salary,in,success,850000.00,NOV SALARY KONGA TECH",
].join("\n");

// ---------------------------------------------------------------------------
// Split rules
// ---------------------------------------------------------------------------

export const ruleEmergency = {
  id: ids.ruleEmergency,
  name: "Emergency 20%",
  priority: 1,
  destinationType: "wallet",
  walletId: ids.walletEmergency,
  beneficiaryId: null,
  destination: {
    id: ids.walletEmergency,
    type: "wallet",
    name: "Emergency Fund",
    accentColor: "green",
  },
  method: "percentage",
  value: 20,
  status: "active",
  projectedAmount: 17_000_000,
  createdAt: "2026-06-03T09:45:00.000Z",
};

export const ruleMum = {
  id: ids.ruleMum,
  name: "Mum ₦100k",
  priority: 2,
  destinationType: "beneficiary",
  walletId: null,
  beneficiaryId: ids.beneficiaryMum,
  destination: {
    id: ids.beneficiaryMum,
    type: "beneficiary",
    name: "NGOZI OKAFOR",
    accountNumber: "0123452345",
    bankName: "Guaranty Trust Bank",
  },
  method: "fixed",
  value: 10_000_000,
  status: "active",
  projectedAmount: 10_000_000,
  createdAt: "2026-06-03T09:50:00.000Z",
};

export const ruleVacation = {
  id: ids.ruleVacation,
  name: "Vacation ₦50k",
  priority: 3,
  destinationType: "wallet",
  walletId: ids.walletVacation,
  beneficiaryId: null,
  destination: {
    id: ids.walletVacation,
    type: "wallet",
    name: "Lisbon 2027",
    accentColor: "purple",
  },
  method: "fixed",
  value: 5_000_000,
  status: "paused",
  projectedAmount: 5_000_000,
  createdAt: "2026-07-10T12:05:00.000Z",
};

export const splitRules = page([ruleEmergency, ruleMum, ruleVacation]);

export const splitRulesSummary = {
  monthlySalary: 85_000_000,
  totalAllocated: 27_000_000,
  remainder: 58_000_000,
  allocatedPercent: 31.76,
  activeRules: 2,
  segments: [
    {
      ruleId: ids.ruleEmergency,
      name: "Emergency Fund",
      amount: 17_000_000,
      percent: 20,
      accentColor: "green",
      destinationType: "wallet",
    },
    {
      ruleId: ids.ruleMum,
      name: "NGOZI OKAFOR",
      amount: 10_000_000,
      percent: 11.76,
      accentColor: null,
      destinationType: "beneficiary",
    },
  ],
};

// ---------------------------------------------------------------------------
// Split runs
// ---------------------------------------------------------------------------

export const splitRunLatest = {
  id: ids.splitRunLatest,
  status: "processing",
  trigger: "automatic",
  startingBalance: 85_000_000,
  totalAllocated: 27_000_000,
  remainder: 58_000_000,
  transactionCount: 2,
  skippedCount: 1,
  createdAt: "2026-11-28T08:00:00.000Z",
  completedAt: null,
};

export const splitRunPrevious = {
  id: ids.splitRunPrevious,
  status: "completed",
  trigger: "manual",
  startingBalance: 40_000_000,
  totalAllocated: 18_000_000,
  remainder: 22_000_000,
  transactionCount: 2,
  skippedCount: 0,
  createdAt: "2026-10-28T09:12:00.000Z",
  completedAt: "2026-10-28T09:12:05.000Z",
};

export const splitRuns = page([splitRunLatest, splitRunPrevious]);

export const splitRunDetail = {
  ...splitRunLatest,
  transactions: [
    {
      ...txWallet,
      ruleId: ids.ruleEmergency,
      ruleName: "Emergency 20%",
      destinationType: "wallet",
    },
    {
      ...txBeneficiary,
      status: "processing",
      ruleId: ids.ruleMum,
      ruleName: "Mum ₦100k",
      destinationType: "beneficiary",
    },
  ],
  skipped: [
    {
      ruleId: ids.ruleVacation,
      name: "Vacation ₦50k",
      reason: "Rule is paused",
      amount: 5_000_000,
    },
  ],
};

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

/** `GET /dashboard/summary`, shaped like the sandbox response recorded 2026-12-03 (A30). */
export const dashboardSummary = {
  firstName: "Ngozi",
  tier: 2,
  salaryAccount: {
    status: "active",
    accountNumber: "4009588624",
    maskedAccountNumber: "*****8624",
    bankName: "Wema bank",
    accounts: [{ bankName: "Wema bank", accountNumber: "4009588624", accountName: "Ngozi" }],
    actionRequired: null,
    balance: 58_000_000,
    currency: "NGN",
    accountName: "Ngozi Okafor",
  },
  income: {
    employerName: "Talent Nation",
    monthlyAmount: 85_000_000,
    paydayDay: 28,
    paydayLabel: "28th",
    nextPayday: "2026-12-28",
  },
  splitAllocation: { amount: 27_000_000, activeRules: 2, percentOfSalary: 31.76 },
  wallets: { total: 25_500_000, activeCount: 2, withTargetCount: 1 },
  nextSplitRun: { date: "2026-12-28", fundStatus: "unavailable" },
  partition: {
    baselineSalary: 85_000_000,
    toWallets: 17_000_000,
    toBeneficiaries: 10_000_000,
    remaining: 58_000_000,
    remainingPercent: 68.24,
  },
  unreadNotifications: 1,
};

/** `GET /dashboard/cash-flow` default: 9 monthly buckets (Apr–Dec 2026). */
export const cashFlow = {
  from: "2026-04-01",
  to: "2026-12-02",
  granularity: "month",
  buckets: [
    "2026-04",
    "2026-05",
    "2026-06",
    "2026-07",
    "2026-08",
    "2026-09",
    "2026-10",
    "2026-11",
    "2026-12",
  ].map((period, i) => ({
    period,
    inflow: i < 2 ? 0 : 85_000_000,
    toWallets: i < 2 || i === 8 ? 0 : 17_000_000,
    toBeneficiaries: i < 2 || i === 8 ? 0 : 10_000_000,
    movedBack: 0,
  })),
  totals: {
    inflow: 595_000_000,
    toWallets: 102_000_000,
    toBeneficiaries: 60_000_000,
    movedBack: 0,
  },
  monthOverMonth: { current: 0, previous: 85_000_000, changePercent: -100 },
};

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

export const notifications = {
  ...page([
    {
      id: ids.notificationSplit,
      type: "split_completed",
      title: "Your salary was split",
      body: "₦270,000.00 was allocated across 2 destinations. 1 rule was skipped.",
      read: false,
      readAt: null,
      createdAt: "2026-11-28T08:00:05.000Z",
      data: { splitRunId: ids.splitRunLatest },
    },
    {
      id: ids.notificationSalary,
      type: "salary_received",
      title: "Salary received",
      body: "₦850,000.00 arrived in your salary account.",
      read: true,
      readAt: "2026-11-28T09:00:00.000Z",
      createdAt: "2026-11-28T07:59:05.000Z",
      data: { transactionId: ids.txSalary },
    },
  ]),
  unreadCount: 1,
};
