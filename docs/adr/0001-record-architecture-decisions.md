# ADR-0001: Record architecture decisions

- **Status:** Accepted
- **Date:** 2026-12-02
- **Related:** [`docs/README.md`](../README.md), [`0000-template.md`](0000-template.md)

## Context

The assessment grades **judgement and communication** as well as the code. The Project Scope (§9, §13) requires a tool-choice writeup and says "the architecture and the reasoning are graded, not just the result". The brief gives goals, not instructions, so we make every structural choice ourselves, and reviewers have to be able to see why.

## Decision

We record every significant decision as a lightweight **Architecture Decision Record** (Michael Nygard format) in `docs/adr/`.

- One decision per file, numbered sequentially: `NNNN-kebab-title.md`. Use the template in `0000-template.md`.
- A decision is "significant" if it affects structure, dependencies, security, data flow, money handling, UX contracts, or deviates from the PRD, API or Figma.
- ADRs are **immutable once accepted**. To change a decision, write a new ADR that supersedes the old one, and update the old one's Status line only.
- Every ADR cites its sources: brief, scope, PRD (FR-xx), API (endpoint or error code), Figma (node ID) or research doc.
- The ADR index in `docs/README.md` is updated in the same commit as the ADR.
- Commits that implement an ADR reference it in the body, e.g. `Refs: ADR-0003`.
- Smaller decisions (naming, a one-off component behaviour) go in the **Decision Log** table in `docs/README.md` rather than a full ADR.

## Consequences

- **Positive:** reviewers can trace any choice to its reasoning. The tool-choice writeup (`docs/TOOLS.md`) and README can link to ADRs instead of repeating them.
- **Negative:** a small writing overhead per decision. We keep ADRs short to limit it.

## Alternatives considered

| Option                            | Why not chosen                                                                                                                                 |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Single long ARCHITECTURE.md only  | Mixes the current state with history; changes in reasoning get lost. We keep ARCHITECTURE.md for the _current_ picture and ADRs for the _why_. |
| Decisions in PR descriptions only | Not discoverable from the repo; reviewers may only read the code.                                                                              |
