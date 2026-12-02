# ADR-0006: Validate every API response at the boundary with Zod

- **Status:** Accepted
- **Date:** 2026-12-02
- **Related:** [API findings A6](../API-FINDINGS.md), ADR-0003

## Context

The OpenAPI document defines **request** DTOs, but **none of the 79 responses has a schema**; they are only described in prose. Field names such as the login token key, `onboarding`, pagination meta, KYC statuses and split-run statuses are unknown until observed. Trusting `as SomeType` casts would hide contract drift until it breaks the UI.

## Decision

- Use **Zod 4** schemas per feature: `src/features/<domain>/schemas.ts`. TypeScript types come from `z.infer`, with no hand-written duplicates.
- Every server-client and BFF-client call takes a schema and parses the response.
  - On failure we log a structured warning (dev: console; prod: Sentry if added) and throw an `ApiContractError`, which renders the standard error state.
- Schemas start **tolerant**: `.passthrough()`, optional fields for anything undocumented. They are tightened once real payloads are recorded.
- **Payload capture (Phase 2):** the user's sandbox test account is used to call each GET once. The sanitized JSON is saved as fixtures under `src/mocks/fixtures/`. These fixtures power both the Zod schemas and the MSW handlers used in tests.
- Request bodies are validated with the **same Zod schemas the forms use** (React Hook Form + `@hookform/resolvers/zod`). Constraints that appear only in the API's prose are encoded explicitly: priority, 11-digit BVN/NIN, 10-digit NUBAN, password complexity, 6-digit code, and the 2 MB / 5 MB file limits.

## Consequences

- **Positive:** contract drift fails loudly in one place. Types, validation and test fixtures share one source.
- **Negative:** a parsing cost per response (negligible), plus an upfront payload-capture step that depends on a test account.

## Alternatives considered

| Option                                                    | Why not chosen                                                                                                                                    |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Generate types from OpenAPI (`openapi-typescript`, orval) | The spec has no response schemas, so generated response types would be `unknown`. We may still generate **request** types later as a cross-check. |
| Valibot / ArkType                                         | Smaller or faster, but Zod has the most mature React Hook Form integration and is the most familiar to reviewers.                                 |
