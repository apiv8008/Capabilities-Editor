# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-19)

**Core value:** Every project draft has a clear status — who owns the next action, what's missing, and what's approved — so nothing falls through the cracks between editor and PMs.
**Current focus:** Phase 0 — Authorization Hardening

## Current Position

**Phase:** 0 of 8 (Authorization Hardening)
**Current Plan:** Not started
**Total Plans in Phase:** 2
**Status:** Milestone complete
**Last activity:** 2026-02-19

Progress: [░░░░░░░░░░] 0%

## Performance Metrics

**Velocity:**
- Total plans completed: 1
- Average duration: 4min
- Total execution time: 4min

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| Phase 00 P01 | 1 | 4min | 4min |

**Recent Trend:**
- Last 5 plans: 4min
- Trend: N/A (first plan)

*Updated after each plan completion*
| Phase 00 P02 | 5min | 2 tasks | 5 files |

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- Keep existing Next.js 14 + Prisma stack — solid foundation, no rewrite
- Department-based organization over flat project list — matches newsletter structure
- Two-step approval (PM accuracy → Editor final) — mirrors real workflow
- SSO hard cutover — password auth removed in same release, not separately
- Inline comment anchors use text snapshots (anchorText + anchorOffset) — avoids real-time infrastructure
- Jira import is explicit point-in-time snapshot — no live sync, user-triggered with timestamp
- [Phase 00]: Auth errors use plain Error; authorization errors use AuthorizationError (distinct error classes)
- [Phase 00]: Authorization guards are pure synchronous functions (no Prisma, no async) for testability
- [Phase 00]: Role field stays String (not Prisma enum) for SQLite compatibility
- [Phase 00]: changeStatus simplified: requireAuth() returns user with name, eliminating separate DB lookup
- [Phase 00]: PM ownerId filter applied as base constraint before URL-param filters, preventing scope escape
- [Phase 00]: Pages use getCurrentUser (null-returning) not requireAuth (throwing) for read-only context

### Pending Todos

None yet.

### Blockers/Concerns

- **Phase 2 (SSO):** SSO provider (Azure AD vs. Okta) must be confirmed with IT/Identity team before Phase 2 begins. Phase research required.
- **Phase 4 (Editor):** Tiptap custom mark implementation for inline comment anchoring needs spike before coding. Content migration from markdown to Tiptap JSON has data transformation risk — migration script required.
- **Phase 6 (Jira):** Must coordinate with Jira integration expert before any code is written. Custom field mapping cannot be validated without live Jira instance access.
- **Phase 7 (Export):** Export JSON schema must be co-designed with downstream Claude webpage generation step owner before implementation.

## Session Continuity

**Last session:** 2026-02-19T20:50:25.362Z
**Stopped at:** Phase 1 context gathered
**Resume file:** .planning/phases/01-data-model-foundation/01-CONTEXT.md
