---
phase: 01-data-model-foundation
plan: 01
subsystem: database
tags: [prisma, sqlite, schema, edition, department, project, constants, seed]

# Dependency graph
requires:
  - phase: 00-authorization-hardening
    provides: "Role field as String (not enum), authorization guards, ownership checks"
provides:
  - "Edition, Department, Project models with full hierarchy"
  - "ProjectSection with flexible sectionType String field"
  - "ApprovalStep, InlineComment, InlineCommentReply scaffolded models"
  - "EditionStatus, ProjectStatus, SectionType TypeScript types and label maps"
  - "Seed data with Edition > Department > Project hierarchy"
affects: [01-02, 01-03, phase-3-navigation, phase-4-editor, phase-5-approval]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Edition > Department > Project hierarchy in Prisma schema"
    - "String fields for all status/type values (no Prisma enum) for SQLite compatibility"
    - "Explicit @relation names on all User back-relations to prevent ambiguity"
    - "Nested prisma.edition.create for hierarchy seed data"
    - "as const arrays + union types for type-safe status constants"

key-files:
  created: []
  modified:
    - "prisma/schema.prisma"
    - "src/lib/constants.ts"
    - "prisma/seed.ts"

key-decisions:
  - "All status fields use String (not Prisma enum) for SQLite/PostgreSQL compatibility, consistent with Phase 0 role field"
  - "ActivityEvent.projectId made optional (nullable) to support edition-level and department-level events"
  - "roughNotes field on Project for freeform content (not a special section type)"
  - "Free-movement status transitions: all statuses can transition to any other (informational labels, not enforced gates)"

patterns-established:
  - "Newsletter hierarchy: Edition > Department > Project (replaces flat Post model)"
  - "Section typing via String field + TypeScript constants (not database enum)"
  - "Status constants pattern: STATUSES array, Status type, STATUS_LABELS map, STATUS_COLORS map"

requirements-completed: [EDIT-01, EDIT-03, DEPT-01, DEPT-02, PROJ-02, PROJ-05, PROJ-06]

# Metrics
duration: 4min
completed: 2026-02-19
---

# Phase 1 Plan 01: Prisma Schema, Constants, and Seed Data Summary

**Edition > Department > Project hierarchy with 13 Prisma models, newsletter-specific status constants, and nested seed data**

## Performance

- **Duration:** 4 min
- **Started:** 2026-02-19T21:19:00Z
- **Completed:** 2026-02-19T21:23:00Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments
- Prisma schema restructured from flat Post model to hierarchical Edition > Department > Project with 13 total models
- Three new models added (Edition, Department) plus three scaffolded for future phases (ApprovalStep, InlineComment, InlineCommentReply)
- Post renamed to Project, PostSection renamed to ProjectSection with new sectionType field
- Newsletter-specific EditionStatus, ProjectStatus, and SectionType constants with labels, colors, and transitions
- Seed script creates realistic hierarchy: 1 edition, 3 departments with PMs, 3 projects with newsletter sections

## Task Commits

Each task was committed atomically:

1. **Task 1: Update Prisma schema with Edition > Department > Project hierarchy and scaffolded models** - `e3d7104` (feat)
2. **Task 2: Update constants.ts and rewrite seed.ts for new hierarchy** - `4b319ca` (feat)

## Files Created/Modified
- `prisma/schema.prisma` - 13 models: User, Edition, Department, Project, ProjectSection, Comment, ReviewAssignment, ActivityEvent, Revision, ApprovalStep, InlineComment, InlineCommentReply, Template
- `src/lib/constants.ts` - EditionStatus, ProjectStatus, SectionType types with labels, colors, transitions; DEFAULT_SECTIONS
- `prisma/seed.ts` - Nested Edition > Department > Project hierarchy creation with sample comments, reviews, activity events

## Decisions Made
- **ActivityEvent.projectId made nullable:** Changed from required to optional so edition-level and department-level activity events can be tracked without a project reference. This extends the original plan's "add optional editionId and departmentId" by also making projectId optional for consistency.
- **Free-movement transitions:** All status transitions are allowed (any status to any other). The PROJECT_STATUS_TRANSITIONS map lists all other statuses for each status. This matches the locked decision that statuses are informational labels.
- **roughNotes as direct field:** Added `roughNotes String @default("")` on Project (not a special section type) per the research recommendation and user constraint.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] Made ActivityEvent.projectId nullable**
- **Found during:** Task 1 (schema update)
- **Issue:** Plan specified adding optional editionId and departmentId to ActivityEvent for broader tracking, but kept projectId required. An edition-level event (e.g., "Edition created") has no associated project, so projectId must also be nullable.
- **Fix:** Changed `projectId String` to `projectId String?` and relation from `Project` to `Project?` with optional onDelete: Cascade.
- **Files modified:** prisma/schema.prisma
- **Verification:** prisma validate and prisma generate both pass. Seed script creates edition-level activity event without projectId.
- **Committed in:** e3d7104 (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 missing critical)
**Impact on plan:** Necessary for correctness -- edition-level activity events cannot reference a project. No scope creep.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Schema is ready for Plan 02 (server actions migration: Post -> Project rename across all action files)
- Schema is ready for Plan 03 (pages and components migration: /posts -> /projects routes)
- Prisma Client types are generated and available for immediate use
- Seed data provides realistic test data for development
- TypeScript will surface all remaining `prisma.post.*` references as type errors after `prisma generate`

## Self-Check: PASSED

- All 3 modified files exist on disk
- Commit e3d7104 (Task 1) verified in git log
- Commit 4b319ca (Task 2) verified in git log

---
*Phase: 01-data-model-foundation*
*Completed: 2026-02-19*
