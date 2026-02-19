---
phase: 02-edition-department-navigation
plan: 02
subsystem: ui
tags: [react, next.js, tailwind, kanban, edition-board, department-columns, list-view]

# Dependency graph
requires:
  - phase: 02-edition-department-navigation
    plan: 01
    provides: ACTION_HINTS constant, ProjectCard component, EditionSwitcher, role-based landing redirect
  - phase: 01-data-model-foundation
    provides: Edition/Department/Project Prisma models, constants (PROJECT_STATUS_COLORS/LABELS)
provides:
  - Edition board page at /editions/[id] with server-side data fetching
  - EditionBoard kanban component with horizontal-scrolling department columns
  - DepartmentColumn component with PM name, status counts, and project cards
  - EditionListView client component with collapsible department sections
  - DepartmentWithProjects exported type for department data with enriched status counts
  - View toggle between kanban and list via URL query parameter
affects: [03-enhanced-editor-unified-comments, 04-two-step-approval-workflow]

# Tech tracking
tech-stack:
  added: []
  patterns: [server-side status count computation, URL-based view toggle with searchParams, kanban flex layout with overflow-x-auto]

key-files:
  created:
    - src/app/(app)/editions/[id]/page.tsx
    - src/components/EditionBoard.tsx
    - src/components/DepartmentColumn.tsx
    - src/components/EditionListView.tsx
  modified: []

key-decisions:
  - "DepartmentWithProjects type exported from page.tsx for shared use by EditionBoard, DepartmentColumn, and EditionListView"
  - "Status counts computed server-side in the page component to avoid client-side recomputation"
  - "EditionListView is a client component (useState for collapse state); EditionBoard and DepartmentColumn are server components"

patterns-established:
  - "View toggle via searchParams: ?view=kanban (default) or ?view=list for URL-shareable view state"
  - "Kanban column layout: flex-shrink-0 w-72 with max-h viewport constraint and overflow-y-auto for card scrolling"
  - "Status counts string: filter non-zero, map to lowercase labels, join with commas"

requirements-completed: [DEPT-03, PROJ-04]

# Metrics
duration: 3min
completed: 2026-02-20
---

# Phase 2 Plan 02: Edition Board Summary

**Kanban board at /editions/[id] with department columns showing PM names and status counts, plus collapsible list view toggle via URL query parameter**

## Performance

- **Duration:** 3 min
- **Started:** 2026-02-19T23:17:07Z
- **Completed:** 2026-02-19T23:20:13Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments
- Edition board page fetches all data in a single Prisma query with nested includes (avoids N+1)
- Kanban board renders departments as fixed-width columns with horizontal scrolling and vertical card scrolling
- Each column header shows department name, PM name (or "No PM assigned"), and non-zero status counts
- List view provides collapsible department sections with compact project rows (title, status badge, owner, action hint)
- View toggle switches between Board and List via URL query parameters without page reload
- Empty states for editions with zero departments and departments with zero projects
- Published editions show a subtle banner: "Published edition -- corrections allowed"

## Task Commits

Each task was committed atomically:

1. **Task 1: Create edition board page with data fetching, header, and view toggle** - `11675ae` (feat)
2. **Task 2: Build EditionBoard, DepartmentColumn, and EditionListView components** - `77efcb8` (feat)

## Files Created/Modified
- `src/app/(app)/editions/[id]/page.tsx` - Edition board page with Prisma query, header, status badge, view toggle, empty state
- `src/components/EditionBoard.tsx` - Kanban board layout mapping departments to DepartmentColumn components
- `src/components/DepartmentColumn.tsx` - Single kanban column with PM header, status counts, and ProjectCard list
- `src/components/EditionListView.tsx` - Client component with collapsible sections, project rows, chevron toggle

## Decisions Made
- Exported `DepartmentWithProjects` type from the page component for reuse across all three child components, keeping the type definition close to its data source
- EditionBoard and DepartmentColumn are server components (no interactivity needed); EditionListView is a client component (needs useState for collapse toggle)
- Status counts computed once server-side and passed down, rather than recomputed in each component
- List view project rows use inline layout (not ProjectCard) for a more compact row-based presentation per plan spec

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Edition board is fully functional with both kanban and list views
- PM dashboard at /dashboard (Plan 03) is the remaining piece to complete Phase 2
- DepartmentWithProjects type is available for any future components that need enriched department data

## Self-Check: PASSED

All 4 files verified present on disk. Both task commits (11675ae, 77efcb8) verified in git log.

---
*Phase: 02-edition-department-navigation*
*Completed: 2026-02-20*
