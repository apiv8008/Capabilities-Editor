---
phase: 02-edition-department-navigation
plan: 03
subsystem: ui
tags: [react, next.js, tailwind, dashboard, action-items, department-scoping]

# Dependency graph
requires:
  - phase: 02-edition-department-navigation
    plan: 01
    provides: ACTION_HINTS constant, ProjectCard component with status badges and action hints
  - phase: 01-data-model-foundation
    provides: Department/Project Prisma models with pmId relation, getCurrentUser auth
provides:
  - PM dashboard page at /dashboard with action items and department-grouped project list
  - Status-based action item derivation (draft, waiting_for_info, pm_review)
  - Urgency-sorted action items (waiting_for_info > pm_review > draft)
  - Edition-grouped department view for multi-edition PMs
affects: [03-enhanced-editor-unified-comments]

# Tech tracking
tech-stack:
  added: []
  patterns: [department-scoped data fetching via pmId filter, status urgency sorting, edition grouping for multi-department PMs]

key-files:
  created:
    - src/app/(app)/dashboard/page.tsx
  modified: []

key-decisions:
  - "Action items use status-based conditions only for Phase 2; comment-based action items deferred to Phase 3 per research open question #1"
  - "Action items sorted by urgency: waiting_for_info (blocked) first, then pm_review (needs review), then draft (needs writing)"
  - "All project data flows through department-scoped query (pmId: user.id) -- no global project queries"

patterns-established:
  - "PM dashboard pattern: query departments by pmId, derive action items from department-scoped projects, group by edition"
  - "Urgency sorting: define STATUS_URGENCY map for custom sort order on action items"

requirements-completed: [DEPT-02, PROJ-03]

# Metrics
duration: 3min
completed: 2026-02-20
---

# Phase 2 Plan 03: PM Dashboard Summary

**PM-focused dashboard at /dashboard with urgency-sorted action items (draft, waiting_for_info, pm_review), department-grouped project list using ProjectCard, and strict department isolation via pmId filter**

## Performance

- **Duration:** 3 min
- **Started:** 2026-02-19T23:17:09Z
- **Completed:** 2026-02-19T23:20:15Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments
- PM dashboard at /dashboard with action items section showing projects needing PM attention (draft, waiting_for_info, pm_review statuses)
- Action items sorted by urgency: waiting_for_info (blocked, most urgent) first, then pm_review, then draft, with secondary sort by updatedAt
- Full project list grouped by edition and department, using ProjectCard components with action hints
- Strict department isolation -- all data scoped through pmId filter, zero visibility into other departments
- Empty states for no departments ("Contact your editor") and no action items ("All caught up")
- Editors redirected to / when accessing /dashboard

## Task Commits

Each task was committed atomically:

1. **Task 1: Build PM dashboard with action items and department-grouped project list** - `bf7a07f` (feat)

## Files Created/Modified
- `src/app/(app)/dashboard/page.tsx` - PM dashboard server component with action items, department-grouped project list, and role-based access control

## Decisions Made
- Action items use status-based conditions only (draft, waiting_for_info, pm_review) for Phase 2. Comment-based action items deferred to Phase 3 when InlineComment with resolved field is active. This follows the plan's explicit guidance and research open question #1.
- Action item urgency sort order: waiting_for_info first (blocked, most urgent), pm_review second (needs review), draft third (needs writing). Within each urgency level, sorted by updatedAt descending.
- All project data flows exclusively through department-scoped query (`prisma.department.findMany({ where: { pmId: user.id } })`). No global project queries exist in the file.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
- Initial build failure due to missing `EditionListView` module in `editions/[id]/page.tsx` (pre-existing issue from Plan 02, not related to dashboard changes). File existed on disk but build cache was stale. Resolved by refreshing file timestamp. Build passes cleanly after refresh.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- PM dashboard is functional and ready for use
- Action items currently status-based only; Phase 3 will add comment-based action items when InlineComment with resolved field is active
- ProjectCard and ACTION_HINTS integration verified working in dashboard context
- All Phase 2 plans (01, 02, 03) are now complete

## Self-Check: PASSED

All 1 file verified present on disk. Task commit (bf7a07f) verified in git log.

---
*Phase: 02-edition-department-navigation*
*Completed: 2026-02-20*
