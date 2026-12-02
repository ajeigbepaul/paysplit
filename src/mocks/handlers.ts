import { http, HttpResponse, type JsonBodyType } from "msw";
import * as account from "./fixtures/account";
import * as finance from "./fixtures/finance";
import * as reference from "./fixtures/reference";

/**
 * Default MSW handlers for the upstream PaySplit API: one per customer GET endpoint.
 * Fixtures are synthetic until recorded from the sandbox (ADR-0006), except categories
 * and countries, which are real public responses. Tests override per case with
 * `server.use(...)`.
 */
export const API_BASE = "https://paysplit-be-dev-14573850302.europe-west1.run.app/api/v1";

const api = (path: string) => `${API_BASE}${path}`;
const json = (body: JsonBodyType) => () => HttpResponse.json(body);

export const handlers = [
  http.get(api("/health"), json({ status: "ok" })),

  // public reference data
  http.get(api("/categories"), json(reference.categories)),
  http.get(api("/kyc/countries"), json(reference.countries)),

  // user, onboarding, kyc, salary account, setup, settings
  http.get(api("/auth/me"), json(account.me)),
  http.get(api("/kyc/status"), json(account.kycStatus)),
  http.get(api("/salary-account"), json(account.salaryAccount)),
  http.get(api("/setup/income"), json(account.income)),
  http.get(api("/setup/progress"), json(account.setupProgress)),
  http.get(api("/users/me/profile"), json(account.profile)),
  http.get(api("/users/me/notification-preferences"), json(account.notificationPreferences)),

  // wallets (literal paths before `:id`)
  http.get(api("/wallets"), json(finance.wallets)),
  http.get(api("/wallets/accent-colors"), json(reference.accentColors)),
  http.get(api("/wallets/activity"), json(finance.walletActivity)),
  http.get(api("/wallets/:id/transactions"), json(finance.walletTransactions)),
  http.get(api("/wallets/:id"), json(finance.walletDetail)),

  // banks and beneficiaries
  http.get(api("/banks"), json(reference.banks)),
  http.get(api("/beneficiaries"), json(finance.beneficiaries)),
  http.get(api("/beneficiaries/:id/transactions"), json(finance.beneficiaryTransactions)),
  http.get(api("/beneficiaries/:id"), json(finance.beneficiaryDetail)),

  // split rules and runs
  http.get(api("/split-rules/summary"), json(finance.splitRulesSummary)),
  http.get(api("/split-rules"), json(finance.splitRules)),
  http.get(api("/split-rules/:id"), json(finance.ruleEmergency)),
  http.get(api("/split-runs"), json(finance.splitRuns)),
  http.get(api("/split-runs/:id"), json(finance.splitRunDetail)),

  // transactions
  http.get(
    api("/transactions/export"),
    () =>
      new HttpResponse(finance.transactionsCsv, {
        headers: {
          "content-type": "text/csv; charset=utf-8",
          "content-disposition": 'attachment; filename="paysplit-statement.csv"',
        },
      }),
  ),
  http.get(api("/transactions"), json(finance.transactions)),
  http.get(api("/transactions/:id"), json(finance.transactionDetail)),

  // dashboard and notifications
  http.get(
    api("/dashboard/summary"),
    json({ ...finance.dashboardSummary, onboarding: account.onboarding }),
  ),
  http.get(api("/dashboard/cash-flow"), json(finance.cashFlow)),
  http.get(api("/notifications"), json(finance.notifications)),
];
