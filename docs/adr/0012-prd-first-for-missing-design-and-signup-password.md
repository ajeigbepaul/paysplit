# ADR-0012: PRD fills missing design elements; registration collects the password up front

- **Status:** Accepted
- **Date:** 2026-12-02
- **Deciders:** Paul (project owner), Claude (implementation)
- **Related:** Amends [ADR-0008](0008-source-of-truth-precedence.md) and [ADR-0003](0003-bff-session-httponly-cookie.md) §2. [API-FINDINGS A3](../API-FINDINGS.md), [FIGMA-GAPS G-01, I-06, P-01…P-08](../FIGMA-GAPS.md), PRD FR-01.

## Context

- The Figma "Create an account" modal has first name, last name and email only. **PRD FR-01** requires the registration form to contain first name, last name, email, **password** and **confirm password**, with password requirements displayed and enforced.
- The API registers in three calls: `POST /auth/signup {firstName,lastName,email}` → `POST /auth/email/verify {email, code}` returns a `setupToken` → `POST /auth/password/set {password, confirmPassword}` authorised with that token.
- The project owner decided: **where the Figma is missing an element that the PRD specifies, follow the PRD**, and document it.

## Decision

### 1. The precedence rule is refined (amends ADR-0008)

- **The API still governs behaviour.** We never send fields the API doesn't accept, and never fake capabilities it lacks.
- **The PRD governs which elements a screen must contain** when the Figma omits them. We add the PRD element using existing Figma components and tokens, so it looks native. Every addition is listed in `FIGMA-GAPS.md` under "PRD-driven additions" (P-xx).
- **Figma still governs look, layout and interaction** for everything it does design.

### 2. Registration follows the PRD form; the server chains the API calls

1. **Create account modal** (Figma layout plus PRD fields): first name, last name, email, **password**, **confirm password**.
   - A live password-requirements checklist (≥8 characters, upper, lower, digit, special) and a match check, all validated with Zod before submit.
   - Helper text warns that the name must match the user's BVN/NIN record (API-FINDINGS A10).
2. **On submit**, the `signup` Server Action sends **only** `{firstName, lastName, email}` upstream. The password stays **in React state in the browser tab**: never in `localStorage`, `sessionStorage`, URLs or logs.
3. **Email OTP modal.** On submit, the `verifyEmailAndSetPassword` Server Action receives `{email, code, password, confirmPassword}` and on the server:
   - Calls `email/verify` to get the `setupToken`.
   - Calls `password/set` with Bearer `setupToken`.
   - Sets the `ps_session` cookie. **The setupToken never leaves the server**, and no `ps_setup` cookie is needed on this path.
4. **Welcome modal**, as designed.

**Fallbacks:**

- If the tab is refreshed between steps (password lost from memory), or login returns `ACCOUNT_SETUP_INCOMPLETE` (API-FINDINGS A4), the user verifies the code on the OTP modal and is then shown the **standalone "Create your password" step** (FIGMA-GAPS G-01).
- Only this fallback path keeps the setupToken in the short-lived httpOnly `ps_setup` cookie (ADR-0003 §2).
- If `password/set` fails after `email/verify` succeeded (e.g. a network error), the action returns `SETUP_PASSWORD_PENDING`. The UI moves to the fallback step, with the setupToken already in `ps_setup`, so the user doesn't have to request a new code.

## Consequences

- **Positive:** matches the PRD and user expectations (one form with password); one fewer screen in the happy path; the token never reaches the browser.
- **Negative:** the password lives in browser memory for the length of the OTP step. This is acceptable: it is the same exposure as any login form, it is cleared when the flow completes or the modal unmounts, and it is never persisted.
- **Follow-ups:**
  - `features/auth/actions.ts` (`signup`, `verifyEmailAndSetPassword`, `setPassword` fallback).
  - Tests for: chained success, code invalid, set failure → fallback, refresh → fallback.

## Alternatives considered

| Option                                                                   | Why not chosen                                                                              |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| Follow Figma exactly (password asked after the OTP)                      | The project owner chose PRD-first for missing elements; it also matches FR-01.              |
| Store the password in an httpOnly cookie or server session between steps | We would be persisting a plaintext password server-side. Worse than short-lived tab memory. |
| Send the password at signup                                              | The API's `SignupDto` doesn't accept it (the API governs behaviour).                        |
