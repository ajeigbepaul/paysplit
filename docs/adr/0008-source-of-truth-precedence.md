# ADR-0008: Source-of-truth precedence when the brief, PRD, API and Figma disagree

- **Status:** Accepted. Amended by [ADR-0012](0012-prd-first-for-missing-design-and-signup-password.md) (the PRD decides which elements a screen must contain when Figma omits them).
- **Date:** 2026-12-02
- **Related:** [API findings](../API-FINDINGS.md), [Figma gaps](../FIGMA-GAPS.md)

## Context

The four inputs conflict in places. For example:

- The PRD describes a single signup form; the API needs three steps.
- The PRD says priority is 1–10; the API allows 1–100.
- The PRD wants CSV and PDF statements; the API only exports CSV.
- The PRD expects a receipt download; the API has no receipt file.
- Figma has no screens for set-password, forgot-password or split-run history.

Without a rule, each conflict gets decided ad hoc, and reviewers may see inconsistencies.

## Decision

Precedence, highest first:

1. **The API contract (behaviour).** The brief says "consume the provided API" and the Scope §8 calls the OpenAPI "the single source of truth for the API". If the API can't do something the PRD wants, we don't fake it on the client.
2. **The Role Brief.** It decides scope: what the frontend must deliver.
3. **Figma (look, layout and interaction).** The brief calls it "the source of truth for the UI".
4. **The PRD (product intent).** It fills gaps in behaviour, copy and states where the API and Figma are silent, e.g. empty-state wording, expected vs confirmed labelling, and the meaning of statuses.

Rules:

- When the PRD asks for something the API lacks, we build it client-side **only if it can be correct** from data the API returns. Example: generating a PDF receipt from `GET /transactions/{id}`. Otherwise we leave it out and list it as a backend gap.
- When Figma lacks a screen the API requires, we design it with existing Figma components and tokens and record it in `FIGMA-GAPS.md`.
- **Every deviation gets a row** in `API-FINDINGS.md` or `FIGMA-GAPS.md`, saying what we did and why. The README summarises them.

## Consequences

- **Positive:** consistent, predictable resolutions that can be defended in review and in the demo.
- **Negative:** a few PRD items will knowingly be partial, e.g. PDF statements generated on the client from CSV-equivalent data.
