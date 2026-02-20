# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-19)

**Core value:** Every project draft has a clear status — who owns the next action, what's missing, and what's approved — so nothing falls through the cracks between editor and PMs.
**Current focus:** Phase 3 — Enhanced Editor and Unified Comments

## Current Position

**Phase:** 3 of 8 (Enhanced Editor and Unified Comments)
**Current Plan:** 3 of 3 (complete)
**Total Plans in Phase:** 3
**Status:** Phase 3 complete -- awaiting human verification checkpoint
**Last activity:** 2026-02-20

Progress: [####░░░░░░] 37%

## Performance Metrics

**Velocity:**
- Total plans completed: 6
- Average duration: 4min
- Total execution time: 24min

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| Phase 00 P01 | 1 | 4min | 4min |
| Phase 00 P02 | 1 | 5min | 5min |
| Phase 01 P01 | 1 | 4min | 4min |
| Phase 01 P02 | 3min | 2 tasks | 7 files |
| Phase 01 P03 | 9min | 2 tasks | 16 files |
| Phase 02 P01 | 4min | 2 tasks | 7 files |

**Recent Trend:**
- Last 5 plans: 3min, 9min, 4min, 2min, 5min
- Trend: Stable (~4min)

*Updated after each plan completion*
| Phase 02 P02 | 3min | 2 tasks | 4 files |
| Phase 02 P03 | 3min | 1 tasks | 1 files |
| Phase 03 P02 | 2min | 2 tasks | 2 files |
| Phase 03 P01 | 4min | 2 tasks | 7 files |
| Phase 03 P03 | 5min | 2 tasks | 7 files |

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
- [Phase 01]: All status fields use String (not Prisma enum) for SQLite/PostgreSQL compatibility
- [Phase 01]: ActivityEvent.projectId made nullable to support edition-level and department-level events
- [Phase 01]: roughNotes field on Project for freeform content (not a special section type)
- [Phase 01]: Free-movement status transitions: all statuses can transition to any other (informational labels)
- [Phase 01]: createProject uses explicit parameters (departmentId, title, roughNotes) instead of FormData for type safety
- [Phase 01]: Template logic removed from createProject (will be reworked in Phase 4 with new section type system)
- [Phase 01]: PM uniqueness per edition validated at application level with descriptive error message in assignPM
- [Phase 01]: New project page uses client-side department fetch via /api/departments for progressive form UX
- [Phase 01]: MetadataWidget simplified: removed category/tags, added department/edition display
- [Phase 01]: Department PM has edit access to all projects in their department (canEdit: owner OR editor OR PM)
- [Phase 02]: ACTION_HINTS uses dotColor (bg-*) + color (text-*) + text for flexible ProjectCard rendering
- [Phase 02]: EditionSwitcher extracts currentEditionId from URL pathname via regex, not from server context
- [Phase 02]: Root page shows CreateEditionForm inline (not modal) when no editions exist
- [Phase 02]: Sidebar nav label changes from 'Dashboard' to 'Editions' for editor role
- [Phase 02]: DepartmentWithProjects type exported from page.tsx for shared use by EditionBoard, DepartmentColumn, and EditionListView
- [Phase 02]: EditionListView is client component (useState for collapse); EditionBoard and DepartmentColumn are server components
- [Phase 02]: Status counts computed server-side in page component, passed to child components to avoid recomputation
- [Phase 02]: Action items use status-based conditions only for Phase 2; comment-based deferred to Phase 3
- [Phase 02]: PM dashboard urgency sort: waiting_for_info > pm_review > draft, then updatedAt desc
- [Phase 03]: Author-only resolve: only the comment author can resolve an inline comment
- [Phase 03]: Anyone reopen: any authenticated user can reopen a resolved inline comment
- [Phase 03]: Inline comments data prepared as variable in project page, not passed to components yet (Plan 03 will wire UnifiedCommentPanel)
- [Phase 03]: TableKit named export used instead of default Table import (Tiptap v3 API change)
- [Phase 03]: Ref-based onSave and sectionId to avoid stale closure bugs in editor callbacks
- [Phase 03]: Comment mark uses resolved attribute for CSS state toggle rather than removing/re-adding marks
- [Phase 03]: InlineCommentData.sectionId typed as string|null to match Prisma schema nullable FK
- [Phase 03]: BubbleMenu imported from @tiptap/react/menus (v3 subpath export)
- [Phase 03]: Inline comment form is state-driven below shared toolbar (not modal)
- [Phase 03]: Editor instances tracked via useRef<Map<string, Editor>> for multi-editor management

### Pending Todos

None yet.

### Blockers/Concerns

- **Phase 3 (Editor):** Tiptap custom mark implementation for inline comment anchoring needs spike before coding. Content migration from markdown to Tiptap JSON has data transformation risk — migration script required.
- **Phase 5 (SSO):** SSO provider (Azure AD vs. Okta) must be confirmed with IT/Identity team before Phase 5 begins. Phase research required.
- **Phase 6 (Jira):** Must coordinate with Jira integration expert before any code is written. Custom field mapping cannot be validated without live Jira instance access.
- **Phase 7 (Export):** Export JSON schema must be co-designed with downstream Claude webpage generation step owner before implementation.

## Session Continuity

**Last session:** 2026-02-20T00:12:47Z
**Stopped at:** Completed 03-03-PLAN.md (Tasks 1-2 auto-complete, Task 3 checkpoint pending human verification)
**Resume file:** None
