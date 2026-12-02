#!/usr/bin/env node
/* eslint-disable no-console -- CLI script */
/**
 * Records real response payloads from the PaySplit sandbox so we can write
 * accurate Zod schemas and MSW fixtures (ADR-0006, API-FINDINGS A6/A7/A8/A19).
 *
 * - READ-ONLY: logs in, then calls GET endpoints only. Nothing is created or changed.
 * - You type your credentials into your own terminal; they are never written to disk.
 * - Output is SANITISED (names, emails, phones, account numbers, IDs, tokens masked)
 *   because the fixtures are committed to a public repository.
 *
 * Usage:  node scripts/capture-payloads.mjs
 * Output: src/mocks/fixtures/recorded/<endpoint>.json
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import readline from "node:readline";

const BASE =
  process.env.PAYSPLIT_API_BASE_URL ??
  "https://paysplit-be-dev-14573850302.europe-west1.run.app/api/v1";
const OUT_DIR = path.resolve("src/mocks/fixtures/recorded");

/** GET endpoints to record. `{walletId}` etc. are filled from earlier list responses. */
const ENDPOINTS = [
  ["auth-me", "/auth/me"],
  ["kyc-status", "/kyc/status"],
  ["salary-account", "/salary-account"],
  ["setup-income", "/setup/income"],
  ["setup-progress", "/setup/progress"],
  ["dashboard-summary", "/dashboard/summary"],
  ["dashboard-cash-flow", "/dashboard/cash-flow"],
  ["wallets", "/wallets"],
  ["wallets-accent-colors", "/wallets/accent-colors"],
  ["wallets-activity", "/wallets/activity?page=1&limit=5"],
  ["wallet-detail", "/wallets/{walletId}"],
  ["wallet-transactions", "/wallets/{walletId}/transactions?page=1&limit=5"],
  ["banks", "/banks"],
  ["beneficiaries", "/beneficiaries?page=1&limit=5"],
  ["beneficiary-detail", "/beneficiaries/{beneficiaryId}"],
  ["beneficiary-transactions", "/beneficiaries/{beneficiaryId}/transactions?page=1&limit=5"],
  ["split-rules-summary", "/split-rules/summary"],
  ["split-rules", "/split-rules?page=1&limit=5"],
  ["split-rule-detail", "/split-rules/{ruleId}"],
  ["split-runs", "/split-runs?page=1&limit=5"],
  ["split-run-detail", "/split-runs/{runId}"],
  ["transactions", "/transactions?page=1&limit=5"],
  ["transaction-detail", "/transactions/{transactionId}"],
  ["notifications", "/notifications?page=1&limit=5"],
  ["users-me-profile", "/users/me/profile"],
  ["users-me-notification-preferences", "/users/me/notification-preferences"],
];

// ── prompts ──────────────────────────────────────────────────────────────────
function ask(question, { hidden = false } = {}) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    if (hidden) {
      rl._writeToOutput = (s) => {
        if (s.includes(question)) rl.output.write(s);
      };
    }
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer.trim());
    });
  });
}

// ── sanitising ───────────────────────────────────────────────────────────────
const SENSITIVE_KEY =
  /(token|password|secret|bvn|nin|idnumber|phone|email|firstname|lastname|fullname|accountname|sendername|name_on|dob|dateofbirth|address|selfie|imageurl|profileimage)/i;
const ACCOUNT_KEY = /(accountnumber|nuban|account_no)/i;

function maskString(key, value) {
  if (ACCOUNT_KEY.test(key)) return value.replace(/\d(?=\d{4})/g, "0");
  if (/email/i.test(key)) return "user@example.com";
  if (/phone/i.test(key)) return "+2348000000000";
  if (/(token|password|secret)/i.test(key)) return "[redacted]";
  if (/(bvn|nin|idnumber)/i.test(key)) return "00000000000";
  if (/(imageurl|profileimage|selfie)/i.test(key)) return "https://example.com/avatar.png";
  if (/(firstname)/i.test(key)) return "Ada";
  if (/(lastname)/i.test(key)) return "Obi";
  return "Ada Obi";
}

function sanitize(value, key = "") {
  if (Array.isArray(value)) return value.map((v) => sanitize(v, key));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, sanitize(v, k)]));
  }
  if (typeof value === "string" && (SENSITIVE_KEY.test(key) || ACCOUNT_KEY.test(key))) {
    return maskString(key, value);
  }
  if (typeof value === "string") {
    // Catch stray emails / 10–11 digit identifiers inside free text (narrations etc.).
    return value
      .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "user@example.com")
      .replace(/\b\d{10,11}\b/g, (m) => "0".repeat(m.length - 4) + m.slice(-4));
  }
  return value;
}

// ── helpers ──────────────────────────────────────────────────────────────────
function firstId(json) {
  const list = Array.isArray(json) ? json : (json?.data ?? json?.items ?? json?.results ?? []);
  const item = Array.isArray(list) ? list[0] : undefined;
  return item?.id ?? item?.reference ?? undefined;
}

function findToken(json) {
  if (!json || typeof json !== "object") return undefined;
  for (const key of ["accessToken", "access_token", "token", "jwt"]) {
    if (typeof json[key] === "string") return json[key];
  }
  for (const v of Object.values(json)) {
    const t = typeof v === "object" ? findToken(v) : undefined;
    if (t) return t;
  }
  return undefined;
}

async function call(pathname, { method = "GET", token, body } = {}) {
  const res = await fetch(`${BASE}${pathname}`, {
    method,
    headers: {
      accept: "application/json",
      ...(body ? { "content-type": "application/json" } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20_000),
  });
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { _nonJson: text.slice(0, 200) };
  }
  return { status: res.status, json };
}

// ── main ─────────────────────────────────────────────────────────────────────
const email = await ask("Sandbox email: ");
const password = await ask("Sandbox password (hidden): ", { hidden: true });

const login = await call("/auth/login", {
  method: "POST",
  body: { email, password, rememberMe: false },
});
const token = findToken(login.json);
if (login.status >= 400 || !token) {
  console.error(
    `Login failed (HTTP ${login.status}). Response keys:`,
    Object.keys(login.json ?? {}),
  );
  process.exit(1);
}

await mkdir(OUT_DIR, { recursive: true });
// Record the login response SHAPE (token redacted) — needed for the auth schema.
await writeFile(
  path.join(OUT_DIR, "auth-login.json"),
  JSON.stringify({ status: login.status, body: sanitize(login.json) }, null, 2) + "\n",
);

const ids = {};
const summary = [];
for (const [name, template] of ENDPOINTS) {
  const missing = [...template.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).filter((k) => !ids[k]);
  if (missing.length) {
    summary.push(`skip  ${name} (no ${missing.join(", ")} yet)`);
    continue;
  }
  const pathname = template.replace(/\{(\w+)\}/g, (_, k) => encodeURIComponent(ids[k]));
  const { status, json } = await call(pathname, { token });

  if (name === "wallets") ids.walletId = firstId(json);
  if (name === "beneficiaries") ids.beneficiaryId = firstId(json);
  if (name === "split-rules") ids.ruleId = firstId(json);
  if (name === "split-runs") ids.runId = firstId(json);
  if (name === "transactions") ids.transactionId = firstId(json);

  await writeFile(
    path.join(OUT_DIR, `${name}.json`),
    JSON.stringify({ request: `GET ${template}`, status, body: sanitize(json) }, null, 2) + "\n",
  );
  summary.push(`${String(status).padEnd(5)} ${name}`);
}

console.log(`\nSaved sanitised payloads to ${path.relative(process.cwd(), OUT_DIR)}/`);
console.log(summary.join("\n"));
console.log("\nReview the files before committing (they go to a public repo).");
