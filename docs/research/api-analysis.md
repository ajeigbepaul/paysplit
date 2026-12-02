# PaySplit API: analysis for frontend planning

Source: `scratchpad/api/openapi.json` (identical to the live `/docs-json` fetched 2026-12-02, byte-for-byte).
Base: `https://paysplit-be-dev-14573850302.europe-west1.run.app`, all routes under `/api/v1`.
Live calls made (all read-only GETs/OPTIONS): `/`, `/api/v1/health`, `/api/v1/kyc/countries`, `/api/v1/categories`, unauthenticated `GET /api/v1/auth/me` (to see 401 shape), a nonexistent path (404 shape), `/docs-json`, and CORS preflights. No accounts created, no mutating calls.

---

## 0. The single biggest finding: no response schemas

**Every one of the 79 responses in the spec has `content: null`.** Request DTOs are documented; response bodies are described only in prose (`summary`/`description`). Field names like `accessToken`, `user`, `onboarding.*`, `meta.total`, KYC step names, etc. are **not knowable from the spec**.

Implications:

- Plan a typed API layer with runtime validation (zod or similar) whose schemas are written after capturing real responses from a test account (someone needs to sign up once, by hand, with a real inbox to receive the 6-digit code).
- Keep parsing tolerant at first (`.passthrough()`), tighten once shapes are observed.
- Things we _do_ know from prose are listed per endpoint below.

Also note: the spec declares no `servers`, no tags, and only one security scheme: `bearer` (HTTP bearer, JWT).

---

## 1. Auth model

### 1.1 Signup is three steps (password is NOT collected at signup)

| Step | Endpoint                  | Auth                                     | Body                                                                                                                   | Result                                                                                                                                                                                                                         |
| ---- | ------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1    | `POST /auth/signup`       | none                                     | `SignupDto { firstName*, lastName*, email* }` (all strings; no format/length constraints declared)                     | 201 "Account created, verification code sent" (emails a 6-digit code). 409 email already exists.                                                                                                                               |
| 2    | `POST /auth/email/verify` | none                                     | `VerifyCodeDto { email*, code* }` (code = 6-digit string)                                                              | 200 returns a **short-lived `setupToken`**. 401 invalid/expired code. Code invalidated after **5 wrong attempts**.                                                                                                             |
| 2b   | `POST /auth/email/resend` | none                                     | `ResendCodeDto { email* }`                                                                                             | 200 always (also while cooldown runs). Response includes **`resendAvailableInSeconds`** to drive the countdown UI.                                                                                                             |
| 3    | `POST /auth/password/set` | **`Authorization: Bearer <setupToken>`** | `SetPasswordDto { password* (minLength 8; must include upper, lower, digit, special), confirmPassword* (must match) }` | 200 "Password set, user logged in": returns an **access token + `onboarding`** (drives the "Welcome to PaySplit" modal: Continue to KYC / Go to Dashboard). 401 missing/invalid/expired setup token. 409 password already set. |

**What the setup token is:** a separate, short-lived bearer token returned by the email-verify step, valid only for `password/set`. Its lifetime is undocumented ("short-lived"). The frontend has to carry it from the verify screen to the set-password screen (in memory or sessionStorage); if the user refreshes or it expires, they need a fresh code (resend, then verify again).

### 1.2 Login

`POST /auth/login`, body `LoginDto { email*, password*, rememberMe?: boolean (default false) }`.

- 200: "returns token + user + onboarding" (exact key names undocumented).
- `rememberMe: true` issues a **30-day access token**. The default lifetime is **not documented**.
- 401: invalid credentials, **or** `code: "ACCOUNT_SETUP_INCOMPLETE"` when signup was never finished; in that case the server **emails a new verification code**, so the frontend should route to the verify-email screen (then set-password) with the email pre-filled.

### 1.3 Tokens, refresh, cookies

- **No refresh endpoint and no refresh token.** One access token (JWT) per session; when it expires the user must log in again. The frontend needs a global 401 handler that clears the session and redirects to login (preserving `returnTo`).
- **No cookies**: no endpoint is documented as setting cookies, and none of the live responses observed had `Set-Cookie`. Auth is purely `Authorization: Bearer`.
- Token revocation is server-side: logout and password change invalidate previously issued tokens, so a "valid-looking" JWT can still get a 401. Don't decode `exp` client-side and assume validity.

### 1.4 `/auth/me`

`GET /auth/me` (bearer): "The current user with onboarding status". Shape undocumented. From other endpoints, `onboarding` probably includes KYC status and the setup checklist / progress (see `/setup/progress`, `/dashboard/summary`, which also return `onboarding`). 401 response observed live:

```json
{ "message": "Missing or invalid Authorization header", "error": "Unauthorized", "statusCode": 401 }
```

### 1.5 Logout

`POST /auth/logout` (bearer, no body): **revokes every access token issued so far for this user, on all devices.** Matches a "Sign out of Paysplit?" modal. Worth showing "this signs you out everywhere" copy.

### 1.6 Change password (Settings, Security)

`POST /auth/password/change`, `ChangePasswordDto { currentPassword*, newPassword* (8+, upper/lower/digit/special), confirmPassword* }`.

- 200: **returns a fresh access token** for the current device; other sessions are signed out. **The frontend must swap in the new token** or the next request 401s.
- 401 `INVALID_CURRENT_PASSWORD`, 409 `PASSWORD_UNCHANGED`.

### 1.7 Forgot password (three steps, no token involved)

1. `POST /auth/password/forgot` `{ email* }`: 200 always ("sent if the email exists"; no enumeration).
2. `POST /auth/password/verify-code` `VerifyCodeDto { email*, code* }`: 200 "POST /auth/password/reset is unlocked"; 401 invalid/expired.
3. `POST /auth/password/reset` `ResetPasswordDto { email*, newPassword* (minLength 8 + complexity) }`: 200; 401 "Reset code not verified".

The unlock state lives server-side keyed by email, so no token is passed between steps 2 and 3. **No `confirmPassword` in the reset DTO**; confirmation is client-side only here (unlike set/change). Unknown how long the "unlocked" window lasts. No resend endpoint for reset codes (just call `forgot` again).

### 1.8 Admin auth (ignore)

`POST /admin/auth/login` (same `LoginDto`); customer accounts get 401 there. All `/admin/*` routes are bearer + admin role (401/403).

---

## 2. KYC

Stepper: **Step 1 Profile Basics, Step 2 Identity (Nigeria or International), Step 3 Liveness**.

### 2.1 `GET /kyc/countries` (public). Real response:

```json
[
  {
    "code": "NG",
    "name": "Nigeria",
    "dialCode": "+234",
    "currency": "NGN",
    "region": "nigeria",
    "methods": ["bvn", "nin"]
  },
  {
    "code": "GH",
    "name": "Ghana",
    "dialCode": "+233",
    "currency": "GHS",
    "region": "international",
    "methods": ["passport", "drivers_license"]
  },
  {
    "code": "KE",
    "name": "Kenya",
    "dialCode": "+254",
    "currency": "KES",
    "region": "international",
    "methods": ["passport", "drivers_license"]
  },
  {
    "code": "ZA",
    "name": "South Africa",
    "dialCode": "+27",
    "currency": "ZAR",
    "region": "international",
    "methods": ["passport", "drivers_license"]
  },
  {
    "code": "GB",
    "name": "United Kingdom",
    "dialCode": "+44",
    "currency": "GBP",
    "region": "international",
    "methods": ["passport", "drivers_license"]
  },
  {
    "code": "US",
    "name": "United States",
    "dialCode": "+1",
    "currency": "USD",
    "region": "international",
    "methods": ["passport", "drivers_license"]
  }
]
```

Bare array, no envelope. `region` is `nigeria | international` and picks the step-2 branch; `methods` fills the ID-type selector. Rate limited to 30 req/min (`x-ratelimit-limit: 30`), so cache it (React Query `staleTime: Infinity`).

### 2.2 `GET /kyc/status` (bearer)

"Per-step status, attempts remaining and the step to resume at (`currentStep`)." **No enums documented** for step names or step statuses. Expect something like `{ status, currentStep, steps: {...}, attemptsRemaining }`; confirm with a real account. Overall KYC "approved" is referenced elsewhere (names locked after approval; admin filter `verified = KYC approved`).

### 2.3 `PUT /kyc/profile` (bearer): Step 1, "country + mobile phone number"

- **Spec bug:** the body references `#/components/schemas/UpdateProfileDto`, which resolves to `{ firstName?, lastName?, phoneNumber? }`. That is the _users_ `PATCH /users/me` DTO. Two NestJS classes are named `UpdateProfileDto` and the Swagger generator kept only one. **The real KYC body (country field name, e.g. `countryCode` vs `country`) is not documented.** Likely `{ countryCode: "NG", phoneNumber: "+234..." }`; must verify (400 "Unsupported country or invalid phone number" will tell you).
- 200: "Profile saved; returns KYC status" (same shape as `GET /kyc/status`).
- Phone: "International format, or local format for the country chosen at KYC".

### 2.4 `POST /kyc/identity/nigeria` (bearer): Step 2 Nigeria

- JSON `NigeriaIdentityDto { method*: "bvn" | "nin", idNumber*: string (11 digits; no pattern declared) }`.
- **No OTP step.** Single call, checked synchronously with Dojah, plus a name match against the PaySplit account name.
- 200 "Identity passed; proceed to liveness". 422 not found / name mismatch (see `code`; codes seen on the sibling endpoint: `IDENTITY_NOT_FOUND`, `NAME_MISMATCH`, `DOB_MISMATCH`). **429 daily attempt limit** (`ATTEMPTS_EXCEEDED`). 503 provider unavailable (`PROVIDER_UNAVAILABLE`).
- UX: because names must match the BVN/NIN record, the signup name matters; names become locked after approval.

### 2.5 `POST /kyc/identity/international` (bearer): Step 2 International

- **`multipart/form-data`** `InternationalIdentityUploadDto { documentType*: "passport" | "drivers_license", front*: binary, back?: binary }`. Files are **PNG/JPG, max 2 MB each**. `back` is "if it has one" (driver's licence).
- No country or document number field (country comes from step 1).
- 200 "Document accepted; proceed to liveness". 422 invalid document / name mismatch (see `code`).

### 2.6 `POST /kyc/liveness` (bearer): Step 3

- **`multipart/form-data`** with a single field **`selfie`** (binary, **PNG/JPG, max 2 MB**). Not base64, not video. One still capture ("Take shot"): use `getUserMedia`, draw to canvas, `canvas.toBlob('image/jpeg', ~0.85)` (keep it under 2 MB), and append to `FormData`.
- Server runs liveness, then a face match against the BVN/NIN record or the ID document. **On success KYC is approved**; the response feeds the "Identity Approved" modal.
- 409 "Identity step not completed yet". 422 no face / not live / face mismatch (see `code`; exact codes undocumented).

### 2.7 `POST /salary-account/identity` (bearer)

- Same `NigeriaIdentityDto { method: bvn|nin, idNumber }`.
- For approved users whose salary account shows **`actionRequired: "add_bvn_or_nin"`** (verified with passport/licence, or the HePaid provider rejected the account). Checked against the verified name (and DOB for NIN); then the salary account is retried. Returns the salary-account view.
- Errors: 409 `SALARY_ACCOUNT_IDENTITY_NOT_NEEDED` | `ID_ALREADY_USED`; 422 `IDENTITY_NOT_FOUND` | `NAME_MISMATCH` | `DOB_MISMATCH`; 429 `ATTEMPTS_EXCEEDED`; 503 `PROVIDER_UNAVAILABLE`.
- Note: no 200 is declared in the spec (documentation gap); assume 200/201 with the salary-account view.

### 2.8 KYC-related enums (documented)

- Country `region`: `nigeria`, `international`
- Nigeria method: `bvn`, `nin`
- International `documentType`: `passport`, `drivers_license`
- Salary account `status`: `not_issued` (before KYC approval), `pending` (being created at HePaid), `active`, `failed`, `closed`
- Salary account `actionRequired`: `add_bvn_or_nin` (only value mentioned)
- Admin filter `verification`: `all | verified | unverified`
- **Not documented:** KYC overall status values, per-step status values, `currentStep` values.

---

## 3. Money representation

**All amounts are integers in kobo (minor units), typed as JSON `number`.** The spec repeatedly states "in kobo (₦850,000 = 85000000)". No decimal strings. Currency is effectively **NGN only** for money (banks are Nigerian NUBANs, salary account at HePaid); `currency` appears only on `/kyc/countries` rows (country metadata, not wallet currency). No `currency` field on any money DTO.

Amount fields in request DTOs:

| Field           | DTO                                         | Unit                                                                                                              |
| --------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `monthlyAmount` | `UpsertIncomeDto`                           | kobo                                                                                                              |
| `targetAmount`  | `CreateWalletDto` / `UpdateWalletDto`       | kobo, nullable ("No targeted amount"). Spec types it `object, nullable` (a Swagger artifact of `number \| null`). |
| `amount`        | `MoveWalletFundsDto`                        | kobo                                                                                                              |
| `amount`        | `SimulateCreditDto`                         | kobo                                                                                                              |
| `value`         | `CreateSplitRuleDto` / `UpdateSplitRuleDto` | **depends on `method`**: `fixed` means kobo; `percentage` means percent with up to 2 decimals (e.g. `20`, `12.5`) |

Response amount fields named in prose: `signedAmount` on transactions (negative = money leaving the salary account); "balance", "target", "goal progress", "total allocated", "total moved back", "remainder", "salary paid", "allocated this month" (exact keys unknown, presumably kobo).

Frontend: keep kobo integers everywhere in state; convert only at the input boundary (₦ string to kobo with `Math.round(parseFloat * 100)`, or better a string-based parser to avoid float issues) and format with `Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' })` on `kobo / 100`. The rule form needs a dual-mode input (₦ vs %) where `value` switches unit.

---

## 4. Resources

Common conventions:

- **Pagination: offset style**, `page` (1-based, min 1, default 1) and `limit` (min 1, max 100, default 10). Query types are `number` (sent as strings in the URL; server transforms). **Response meta shape is undocumented** (likely `{ data/items, meta: { page, limit, total, totalPages } }` or similar; verify).
- Unpaginated lists return **bare arrays** (verified for `/categories`, `/kyc/countries`).
- Dates in filters: `YYYY-MM-DD`, inclusive, **Lagos time** (Africa/Lagos, UTC+1). Build date-range pickers to emit local dates, not ISO timestamps.
- IDs are UUID strings (`format: uuid` on `categoryId`, `walletId`, `beneficiaryId`).
- Constraint caveat: many constraints appear only in `description` text, not as schema keywords (priority 1-100, 11-digit ID, 10-digit NUBAN, 6-digit code, email format). Mirror them in client validation.

### 4.1 Setup / onboarding

- `GET /setup/income`: salary income source, or `null` if not set.
- `PUT /setup/income`: `UpsertIncomeDto { employerName* (maxLength 120), monthlyAmount* (kobo), paydayDay* (1-31; 31 means last day of short months) }`. Response `{ income, onboarding }`. Also used by Profile & Settings, Salary Income Source.
- `GET /setup/progress`: `setupChecklist` (drives the **4-step setup modal**: 1 income, 2 wallet, 3 beneficiary, 4 split rule, per the "setup step N" mentions on each create endpoint) and `progress.percent` (drives the "Complete your account setup" card).
- `onboarding` also comes back from login, password/set, `/auth/me`, `PUT /setup/income`, `POST /split-rules`, `/dashboard/summary`. Use those to update a single cached onboarding object (e.g. `queryClient.setQueryData(['me'], ...)`).

### 4.2 Categories (public)

`GET /categories`: bare array `[{ id, name, slug }]` in display order; **stable UUIDs across environments**. Real data: Emergency, Savings, Vacation, Investment, Rent & Housing, Food & Drinks, Family Support, Tax & Compliance, Education, Utilities, Other. Send `id` as `categoryId`. Rate limit 30/min, so cache it forever.

### 4.3 Wallets

- `GET /wallets`: list (unpaginated) with balance, target and goal progress.
- `POST /wallets`: `CreateWalletDto { name* (maxLength 60), categoryId* (uuid), accentColor* (enum), targetAmount? (kobo | null) }`. 201 wallet. 409 `WALLET_NAME_TAKEN`, 422 `INVALID_CATEGORY`.
- `GET /wallets/accent-colors`: options for the form (enum: `green, orange, purple, blue, red, yellow, teal, pink`).
- `GET /wallets/activity`: all wallets; `page`, `limit`, `direction = all | in | out` ("in" = allocations into wallets, "out" = moved back to salary), `search` (reference, wallet name, category).
- `GET /wallets/{id}`: available balance, total allocated, total moved back, linked rule.
- `PATCH /wallets/{id}`: `UpdateWalletDto` (all optional, same constraints).
- `DELETE /wallets/{id}`: only when empty; **its split rule is deleted too**. 409 `WALLET_NOT_EMPTY`. (No 200 declared.)
- `GET /wallets/{id}/transactions`: `page`, `limit`, `filter = all | allocated | moved`, `search` (reference, narration, category).
- `POST /wallets/{id}/move`: `MoveWalletFundsDto { amount* (kobo) }` moves money back to the salary account. 422 `INSUFFICIENT_BALANCE`. **No idempotency key.** (No 200 declared.)

### 4.4 Banks and beneficiaries

- `GET /banks`: `[{ code, name }]` sorted by name, cached 24h server-side. 503 `BANK_LOOKUP_UNAVAILABLE`. Bank list is long; use a searchable combobox.
- `POST /beneficiaries/resolve`: `ResolveAccountDto { bankCode*, accountNumber* (10-digit NUBAN) }` returns `{ bankCode, bankName, accountNumber, accountName }`. Call **when the 10th digit is entered** (cached 30 min). 422 `ACCOUNT_NOT_FOUND` | `UNKNOWN_BANK`; 503 `BANK_LOOKUP_UNAVAILABLE`.
- `GET /beneficiaries`: `page`, `limit`, `status = all | active | paused`, `search` (name, bank, last digits of account number).
- `POST /beneficiaries`: `CreateBeneficiaryDto { bankCode*, accountNumber*, categoryId* (uuid), narration? (maxLength 100) }`. **Account name is resolved server-side; don't send it.** 201 beneficiary. 409 `BENEFICIARY_EXISTS`; 422 `ACCOUNT_NOT_FOUND` | `UNKNOWN_BANK` | `INVALID_CATEGORY`.
- `GET /beneficiaries/{id}`: account, total allocated, linked rule.
- `PATCH /beneficiaries/{id}`: `UpdateBeneficiaryDto { categoryId?, narration? (string|null, maxLength 100), status?: active | paused }`. Paused beneficiaries are skipped by splits. Bank/account are **not editable** (delete and re-add).
- `DELETE /beneficiaries/{id}`: also deletes its split rule.
- `GET /beneficiaries/{id}/transactions`: `page`, `limit`, `search` (reference, narration).

### 4.5 Split rules

- `GET /split-rules/summary`: monthly salary baseline, total allocated, remainder, and the "allocation bar" (segments).
- `GET /split-rules`: in **priority order**; `page`, `limit`, `status = all | active | paused`, `search` (rule or destination name).
- `POST /split-rules`: `CreateSplitRuleDto`
  - `name*` (maxLength 80)
  - `priority*` number, **1-100**, lower runs first (constraint is in the description only)
  - `destinationType*`: `wallet | beneficiary`
  - `walletId` (uuid, required if wallet) / `beneficiaryId` (uuid, required if beneficiary)
  - `method*`: `fixed | percentage`
  - `value*`: kobo if fixed; percent (≤2 decimals) if percentage
  - `status?`: `active | paused` (default active)
  - 201 `{ rule, onboarding }`. 409 `DESTINATION_HAS_RULE` (**one rule per destination**). 422 `ALLOCATION_EXCEEDS_SALARY` | `DESTINATION_NOT_FOUND` | `INVALID_RULE_VALUE`.
- `GET /split-rules/{id}`, `PATCH /split-rules/{id}` (`UpdateSplitRuleDto`, all optional; **send `method` and `value` together** when changing allocation; `status` pauses/resumes), `DELETE /split-rules/{id}`.
- Priority uniqueness is not documented (whether two rules can share a priority, or whether reordering shifts others).

### 4.6 Split runs

- `POST /split-runs` (no body): **"Run Now"** splits the current salary-account balance by active rules, by priority (lower first). **"Percentage rules apply to the current balance."** Wallet allocations complete immediately; beneficiary transfers may finish later (status **`processing`**). Rules that don't fit are listed in **`skipped`**. 409 `SALARY_ACCOUNT_NOT_ACTIVE`; 422 `NO_ACTIVE_RULES` | `NOTHING_TO_SPLIT`. No 200/201 declared. **No idempotency key.**
- `GET /split-runs`: history (automatic and Run Now), newest first; `page`, `limit`.
- `GET /split-runs/{id}`: detail with its transactions and skipped rules. 404 `SPLIT_RUN_NOT_FOUND`.
- Automatic split happens on a salary credit **≥ half the expected salary**.
- Because beneficiary legs can be `processing`, the run detail / transactions views need polling (or refetch on focus) until settled.

### 4.7 Transactions

- `GET /transactions`: `page`, `limit`, `type = all | wallet | beneficiary | salary` (salary = incoming credits only), `direction = all | in | out`, `status = pending | success | failed | reversed` (optional, no "all"), `search` (reference, destination, narration, category), `from` / `to` (YYYY-MM-DD Lagos, inclusive). Dashboard "Recent Activity & Splits" uses `limit=5`. `signedAmount` is negative for outflows.
- `GET /transactions/export`: **"Export Statement CSV"**, same filters minus pagination, up to **5,000 rows**. Content type not declared (presumably `text/csv`). Requires bearer, so a plain `<a href>` will not work: `fetch` with the header, then `blob` and `URL.createObjectURL`, or go through a proxy route that streams it.
- `GET /transactions/{id}`: "Transaction details / receipt" (JSON). **No PDF/file receipt endpoint.**

### 4.8 Dashboard

- `GET /dashboard/summary`: balance, split allocation, wallets total, next split run, partition, onboarding.
- `GET /dashboard/cash-flow`: `from` / `to` (YYYY-MM-DD Lagos). Default is **monthly buckets for the last 9 months** (from the first day 8 months ago through today). **Daily buckets when the range is ≤62 days.** The chart must handle both granularities.

### 4.9 Notifications

- `GET /notifications`: newest first; `page`, `limit`, `unreadOnly` (boolean, default false). Includes **`unreadCount`** for the bell badge. Also feeds a dashboard banner. No realtime/websocket/SSE, so poll (e.g. 30-60s, or refetch on focus).
- `POST /notifications/{id}/read`, `POST /notifications/read-all`.

### 4.10 Users / profile / preferences

- `GET /users/me/profile`: user, account ID, member since, tier, account details, income, notification preferences.
- `PATCH /users/me`: `UpdateProfileDto { firstName?, lastName?, phoneNumber? }`. **Names locked after KYC approval** (409 `NAME_LOCKED`); 422 `INVALID_PHONE`. Income is edited through `PUT /setup/income`. Email is not editable. (No 200 declared.)
- `GET /users/me/notification-preferences`; `PUT` the same (partial): `{ push?, sms?, email? }`, each a `ChannelPreferencesDto { salaryReceived?, splitCompleted?, transferUpdates?, accountUpdates? }` (booleans). Only email is delivered today.
- `PUT /users/me/profile-image`: multipart field **`image`**, PNG/JPG/WebP, **max 5 MB**. Returns `{ profileImageUrl }`. 413 too large; 422 missing or wrong type.
- `DELETE /users/me/profile-image`.

### 4.11 Salary account

- `GET /salary-account`: status (`not_issued | pending | active | failed | closed`), balance, funding account number(s) (**null until active**), `actionRequired` (e.g. `add_bvn_or_nin`).
- `POST /salary-account/simulate-credit`: dev/QA only (`PAYMENTS_SIMULATION=true`). `SimulateCreditDto { amount* (kobo), senderName?, narration? }`. Runs the real credit flow: notification, then auto-split if amount ≥ half the expected salary; beneficiary payouts settle without HePaid. 403 `SIMULATION_DISABLED` | `KYC_REQUIRED`. Useful for demoing the take-home; consider a hidden "Simulate salary" dev button.

---

## 5. All enums

| Enum                             | Values                                                                                                                                                               | Where                            |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| Rule status / beneficiary status | `active`, `paused`                                                                                                                                                   | split rules, beneficiaries       |
| Status list filter               | `all`, `active`, `paused`                                                                                                                                            | GET split-rules, beneficiaries   |
| Destination type                 | `wallet`, `beneficiary`                                                                                                                                              | split rules                      |
| Allocation method                | `fixed`, `percentage`                                                                                                                                                | split rules                      |
| Transaction status               | `pending`, `success`, `failed`, `reversed`                                                                                                                           | GET /transactions filter         |
| Transaction type filter          | `all`, `wallet`, `beneficiary`, `salary`                                                                                                                             | /transactions, /export           |
| Direction                        | `all`, `in`, `out`                                                                                                                                                   | /transactions, /wallets/activity |
| Wallet tx filter                 | `all`, `allocated`, `moved`                                                                                                                                          | /wallets/{id}/transactions       |
| Accent color                     | `green`, `orange`, `purple`, `blue`, `red`, `yellow`, `teal`, `pink`                                                                                                 | wallets                          |
| Category slugs                   | `emergency`, `savings`, `vacation`, `investment`, `rent-housing`, `food-drinks`, `family-support`, `tax-compliance`, `education`, `utilities`, `other` (fixed UUIDs) | categories                       |
| Nigeria ID method                | `bvn`, `nin`                                                                                                                                                         | KYC, salary-account identity     |
| Document type                    | `passport`, `drivers_license`                                                                                                                                        | KYC international                |
| Country region                   | `nigeria`, `international`                                                                                                                                           | /kyc/countries                   |
| Salary account status            | `not_issued`, `pending`, `active`, `failed`, `closed`                                                                                                                | /salary-account                  |
| Salary account actionRequired    | `add_bvn_or_nin`                                                                                                                                                     | /salary-account                  |
| Split run leg status             | `processing` mentioned (others undocumented)                                                                                                                         | /split-runs                      |
| Notification channels            | `push`, `sms`, `email` × `salaryReceived`, `splitCompleted`, `transferUpdates`, `accountUpdates`                                                                     | prefs                            |
| Admin verification filter        | `all`, `verified`, `unverified`                                                                                                                                      | admin only                       |

**Undocumented:** split-run status values, KYC overall/step statuses, notification types, transaction `type` values in responses (vs filter values).

---

## 6. Errors

Format (observed live): standard NestJS `HttpException` body:

```json
{"message":"Missing or invalid Authorization header","error":"Unauthorized","statusCode":401}
{"message":"Cannot GET /api/v1/does-not-exist","error":"Not Found","statusCode":404}
```

Business errors add a **`code`** string (spec: "see `code`", `code: "ACCOUNT_SETUP_INCOMPLETE"`). Validation errors (400) were not observed live (that would need a POST), but with class-validator NestJS's default is `message: string[]`. Handle **`message: string | string[]`** and map `code` to friendly copy.

Documented error codes:

| Code                                                                       | HTTP      | Endpoint                                                    |
| -------------------------------------------------------------------------- | --------- | ----------------------------------------------------------- |
| (dup email)                                                                | 409       | signup                                                      |
| (invalid/expired code)                                                     | 401       | email/verify, password/verify-code                          |
| (invalid setup token) / already set                                        | 401 / 409 | password/set                                                |
| `ACCOUNT_SETUP_INCOMPLETE`                                                 | 401       | login                                                       |
| `INVALID_CURRENT_PASSWORD`                                                 | 401       | password/change                                             |
| `PASSWORD_UNCHANGED`                                                       | 409       | password/change                                             |
| (reset code not verified)                                                  | 401       | password/reset                                              |
| (unsupported country / invalid phone)                                      | 400       | kyc/profile                                                 |
| `IDENTITY_NOT_FOUND`, `NAME_MISMATCH`, `DOB_MISMATCH`                      | 422       | kyc/identity/nigeria, salary-account/identity               |
| `ATTEMPTS_EXCEEDED`                                                        | 429       | kyc/identity/nigeria (daily limit), salary-account/identity |
| `PROVIDER_UNAVAILABLE`                                                     | 503       | same                                                        |
| (invalid doc / name mismatch)                                              | 422       | kyc/identity/international                                  |
| (identity step not done)                                                   | 409       | kyc/liveness                                                |
| (no face / not live / face mismatch)                                       | 422       | kyc/liveness                                                |
| `SALARY_ACCOUNT_IDENTITY_NOT_NEEDED`, `ID_ALREADY_USED`                    | 409       | salary-account/identity                                     |
| `NAME_LOCKED`                                                              | 409       | PATCH users/me                                              |
| `INVALID_PHONE`                                                            | 422       | PATCH users/me                                              |
| (file > 5MB) / (missing or bad type)                                       | 413 / 422 | profile-image                                               |
| `WALLET_NAME_TAKEN`                                                        | 409       | POST wallets                                                |
| `INVALID_CATEGORY`                                                         | 422       | POST wallets, beneficiaries                                 |
| `WALLET_NOT_EMPTY`                                                         | 409       | DELETE wallet                                               |
| `INSUFFICIENT_BALANCE`                                                     | 422       | wallet move                                                 |
| `BANK_LOOKUP_UNAVAILABLE`                                                  | 503       | banks, resolve                                              |
| `ACCOUNT_NOT_FOUND`, `UNKNOWN_BANK`                                        | 422       | resolve, POST beneficiaries                                 |
| `BENEFICIARY_EXISTS`                                                       | 409       | POST beneficiaries                                          |
| `DESTINATION_HAS_RULE`                                                     | 409       | POST split-rules                                            |
| `ALLOCATION_EXCEEDS_SALARY`, `DESTINATION_NOT_FOUND`, `INVALID_RULE_VALUE` | 422       | POST split-rules                                            |
| `SALARY_ACCOUNT_NOT_ACTIVE`                                                | 409       | POST split-runs                                             |
| `NO_ACTIVE_RULES`, `NOTHING_TO_SPLIT`                                      | 422       | POST split-runs                                             |
| `SPLIT_RUN_NOT_FOUND`                                                      | 404       | GET split-runs/{id}                                         |
| `SIMULATION_DISABLED`, `KYC_REQUIRED`                                      | 403       | simulate-credit                                             |

**KYC gating:** apart from `simulate-credit` (403 `KYC_REQUIRED`), there is **no documented 403 KYC gate** on wallets, beneficiaries or rules. Gating appears to be indirect: the salary account is `not_issued` until KYC approval, so Run Now gives 409 `SALARY_ACCOUNT_NOT_ACTIVE`. The setup checklist (income, wallet, beneficiary, rule) seems doable before KYC. The frontend should gate by reading onboarding/KYC/salary-account status, not by relying on 403s.

**Rate limiting:** live responses carry `x-ratelimit-limit`, `x-ratelimit-remaining`, `x-ratelimit-reset` (seconds). Observed: 30/min on `/kyc/countries` and `/categories`; 1000/min on `/health` and `/auth/me`. Expect stricter buckets on auth endpoints. A generic 429 isn't documented as a response but will happen (ThrottlerGuard); handle it globally ("Too many attempts, try again in N s" using `x-ratelimit-reset`, if CORS exposes it, which it currently doesn't; see section 9).

---

## 7. Idempotency

**None.** No `Idempotency-Key` (or any header parameter) appears anywhere in the spec. `POST /split-runs`, `POST /wallets/{id}/move`, `POST /beneficiaries` and `POST /split-rules` are not idempotent. (The CORS preflight echoes back whatever headers you request, `idempotency-key` included, which is reflection, not support.) Frontend mitigations: disable buttons while a mutation is pending, use confirm modals for Run Now and Move, never auto-retry POSTs (set React Query `retry: 0` for mutations), and refetch state after network errors before letting the user retry.

---

## 8. Discrepancies vs PRD

| PRD expectation                                                          | API reality                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Signup collects first name, last name, email, password, confirm password | **Three steps**: `signup {firstName, lastName, email}`, then a 6-digit email code, then `password/set {password, confirmPassword}` with the setup token. One form can be kept visually, but the password can only be sent after email verification. A single-page form would need to hold the password in memory across the code step (works, but is awkward); a wizard (details, code, password) maps more cleanly.                                                                                                                                                                                                                  |
| One split rule per destination                                           | Matches: 409 `DESTINATION_HAS_RULE`. Deleting a wallet/beneficiary cascades to its rule.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Priority 1-10                                                            | **API allows 1-100** ("1 before 10" example). The UI can restrict to 1-10 (valid subset) but must display API values >10 if they exist (e.g. created via Swagger). Uniqueness of priority is undocumented.                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Percentage of original salary                                            | **Ambiguous / conflicting.** The rule DTO says "percent of salary" and creation validates `ALLOCATION_EXCEEDS_SALARY` against the monthly baseline (`/split-rules/summary`). But `POST /split-runs` says "**Percentage rules apply to the current balance**", and it runs in priority order, so a percentage may apply to the balance _remaining_ when that rule runs, or to the balance at the start of the run. Needs confirming; it affects preview math in the UI. Safest: show percentages "of monthly salary" in planning views (summary bar), and display the actual split-run amounts from the server, never client-computed. |
| Fixed rules skipped if insufficient                                      | Matches in spirit: "Rules that do not fit are listed in `skipped`" (applies to any rule, fixed or otherwise). Paused beneficiaries are also skipped.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Statement export CSV **and PDF**                                         | **CSV only** (`/transactions/export`, ≤5,000 rows). PDF has to be generated client-side (e.g. from list data, `@react-pdf/renderer` or jsPDF), or scoped out / noted as a backend gap.                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Receipts downloadable                                                    | **No file endpoint.** `GET /transactions/{id}` returns JSON receipt details. A "Download receipt" button has to render client-side (print stylesheet + `window.print()`, or generated PDF/PNG).                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| (implicit) password rules                                                | min 8, uppercase, lowercase, digit, special. Only `minLength: 8` is in the schema; the rest is in the description.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| (implicit) KYC profile body                                              | Spec shows the wrong DTO for `PUT /kyc/profile` (name collision); the country field name is unknown.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

---

## 9. CORS and cookies

Requested preflight:

```
curl -s -i -X OPTIONS -H "Origin: http://localhost:3000" -H "Access-Control-Request-Method: GET" .../api/v1/categories
HTTP/2 204
access-control-allow-origin: http://localhost:3000
access-control-allow-credentials: true
access-control-allow-methods: GET,HEAD,PUT,PATCH,POST,DELETE
vary: Origin, Access-Control-Request-Headers
```

Preflight with `Access-Control-Request-Headers: authorization,content-type,idempotency-key` returns `access-control-allow-headers: authorization,content-type,idempotency-key` (headers are reflected). Actual GET with Origin: `access-control-allow-origin: http://localhost:3000`, `access-control-allow-credentials: true`.

**The origin is reflected for any origin** (tested `https://evil.example.com`, which was also allowed, with credentials). So:

- **The browser can call the API directly** from localhost or any deployed origin (Vercel previews etc.). **No proxy is required for CORS.**
- **No `Access-Control-Expose-Headers`** was observed, so JS cannot read `x-ratelimit-*` or `Content-Disposition` (export filename) cross-origin. If you want those, go through a same-origin proxy, or hardcode the filename (e.g. `paysplit-statement-YYYY-MM-DD.csv`).
- **Cookies:** none set by any observed response, and none documented. The token comes back in the JSON body. The choice is yours:
  - (a) **Direct SPA calls** with the token in memory plus `localStorage`/`sessionStorage` (respecting `rememberMe`). Simplest; XSS exposure of the token.
  - (b) **BFF / proxy** (e.g. Next.js route handlers) that stores the JWT in an httpOnly, Secure, SameSite=Lax cookie and forwards `Authorization: Bearer`. Better security story for a fintech take-home, hides the base URL, allows exposing headers and streaming the CSV with a proper filename. Costs one extra layer; multipart uploads (KYC docs, selfie, profile image) must be streamed through the proxy (mind platform body limits: ≤2 MB KYC files and ≤5 MB avatar are fine for Vercel's ~4.5 MB limit except a max-size avatar).
- `rememberMe` maps naturally to cookie `Max-Age` (30 days) vs a session cookie under (b), or `localStorage` vs `sessionStorage` under (a).

---

## 10. Architecture-relevant summary

1. **Write response types yourself**: the spec has none. Capture real payloads from one manually created test account, then encode them as zod schemas.
2. **Auth**: bearer JWT, no refresh, server-side revocation (logout = all devices; password change returns a new token). Needs a global 401 interceptor. A signup wizard with a transient `setupToken`. Login 401 `ACCOUNT_SETUP_INCOMPLETE` routes to verify.
3. **Onboarding state** is spread across `/auth/me`, `/setup/progress`, `/kyc/status`, `/salary-account`, `/dashboard/summary`; many mutations return `onboarding`. Centralize it in one query cache entry and patch it from mutation responses.
4. **KYC uploads** are multipart (`front`/`back`, `selfie`, `image`), PNG/JPG ≤2 MB (avatar adds WebP and allows up to 5 MB). Selfie = a single canvas capture to a JPEG blob.
5. **Money** = integer kobo; the rule `value` unit switches by `method`.
6. **Pagination** = page/limit (max 100); meta shape unknown. Filters are well-enumerated (see section 5). Dates are Lagos-local `YYYY-MM-DD`.
7. **Non-idempotent money POSTs** need UI guards.
8. **CORS** is wide open, so a direct SPA is viable; a BFF is optional (security, httpOnly cookie, exposed headers, CSV filename).
9. **Gaps vs PRD**: no PDF export, no receipt file, priority range 1-100, percentage basis ambiguity, three-step signup, wrong `PUT /kyc/profile` schema in the docs.
10. **Polling**: notifications (no push channel), split runs with `processing` beneficiary legs, and salary account `pending` to `active` after KYC.
11. **Dev affordance**: `POST /salary-account/simulate-credit` (if `PAYMENTS_SIMULATION` is on in the sandbox) lets the demo show a full salary-in, auto-split flow.
