---
phase: 02-edition-department-navigation
plan: 01
subsystem: ui
tags: [react, next.js, tailwind, navigation, editions, project-cards]

# Dependency graph
requires:
  - phase: 01-data-model-foundation
    provides: Edition/Department/Project Prisma models, constants (PROJECT_STATUS_COLORS/LABELS), server actions (createEdition)
provides:
  - ACTION_HINTS constant mapping ProjectStatus to colored dot + action text
  - GET /api/editions endpoint for edition switcher
  - ProjectCard server component with status badge and action hints
  - EditionSwitcher client dropdown in sidebar for editors
  - CreateEditionForm client component for inline edition creation
  - Role-based landing redirect (editor -> latest edition, PM -> /dashboard)
affects: [02-edition-department-navigation, 03-enhanced-editor-unified-comments, 04-two-step-approval-workflow]

# Tech tracking
tech-stack:
  added: []
  patterns: [role-conditional sidebar rendering, URL-extracted context (editionId from pathname), API-driven dropdown with outside-click dismiss]

key-files:
  created:
    - src/app/api/editions/route.ts
    - src/components/ProjectCard.tsx
    - src/components/EditionSwitcher.tsx
    - src/components/CreateEditionForm.tsx
  modified:
    - src/lib/constants.ts
    - src/components/Sidebar.tsx
    - src/app/(app)/page.tsx

key-decisions:
  - "ACTION_HINTS uses dotColor (bg-*) + color (text-*) + text for maximum rendering flexibility in ProjectCard"
  - "EditionSwitcher extracts currentEditionId from URL pathname via regex, not from server context"
  - "Root page uses CreateEditionForm inline (not modal) when no editions exist, per user decision"
  - "Sidebar nav label changes from 'Dashboard' to 'Editions' for editor role"

patterns-established:
  - "Role-conditional rendering: check user.role in client components for conditional UI sections"
  - "Edition context from URL: extract edition ID from pathname /editions/[id] using regex match"
  - "API-driven dropdowns: fetch from API on mount, use ref-based outside-click handler for dismiss"

requirements-completed: [PROJ-03]

# Metrics
duration: 4min
completed: 2026-02-20
---

# Phase 2 Plan 01: Shared Foundation Summary

**ACTION_HINTS constant, ProjectCard with status-based action hints, EditionSwitcher dropdown, CreateEditionForm, and role-based landing redirect (editor -> edition, PM -> dashboard)**

## Performance

- **Duration:** 4 min
- **Started:** 2026-02-19T23:10:27Z
- **Completed:** 2026-02-19T23:14:20Z
- **Tasks:** 2
- **Files modified:** 7

## Accomplishments
- ACTION_HINTS maps all 6 ProjectStatus values to colored dot + action text for at-a-glance project card guidance
- ProjectCard server component renders title, status badge, owner name, and action hint in a medium-density card
- EditionSwitcher dropdown in sidebar fetches editions from /api/editions, shows status badges and department counts
- Root page redirects editors to their most recent active edition and PMs to /dashboard; shows CreateEditionForm when no editions exist

## Task Commits

Each task was committed atomically:

1. **Task 1: Add ACTION_HINTS to constants, create /api/editions route, and build ProjectCard component** - `cb10b70` (feat)
2. **Task 2: Build EditionSwitcher, CreateEditionForm, update Sidebar, and set up role-based landing redirect** - `b62f4f5` (feat)

## Files Created/Modified
- `src/lib/constants.ts` - Added ACTION_HINTS mapping from ProjectStatus to dot color and action text
- `src/app/api/editions/route.ts` - GET endpoint returning editions with id, name, status, department count
- `src/components/ProjectCard.tsx` - Server component: title, status badge, owner, action hint with colored dot
- `src/components/EditionSwitcher.tsx` - Client dropdown for switching between editions, with outside-click dismiss
- `src/components/CreateEditionForm.tsx` - Client form calling createEdition server action with loading/error states
- `src/components/Sidebar.tsx` - Updated to render EditionSwitcher for editors, dynamic nav labels by role
- `src/app/(app)/page.tsx` - Rewritten with role-based redirect logic

## Decisions Made
- ACTION_HINTS uses separate `dotColor` (bg-class) and `color` (text-class) fields so the dot and text can be styled independently in ProjectCard
- EditionSwitcher derives current edition from URL pathname rather than receiving it from server context -- keeps it as a client component with no server dependency beyond the API fetch
- Sidebar nav first item label is "Editions" for editors and "Dashboard" for PMs to reflect the role-specific landing experience
- Root page shows CreateEditionForm inline (not in a modal) when no editions exist, matching the user's preference for simple inline forms

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
- Next.js build OOM during static page generation with default Node memory limit (8MB zone allocation). Resolved by using NODE_OPTIONS="--max-old-space-size=4096". This is a pre-existing environment constraint, not related to our changes. Build passes cleanly with adequate memory.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- ProjectCard and ACTION_HINTS are ready for use in the edition board (Plan 02) and PM dashboard (Plan 03)
- EditionSwitcher is integrated into the sidebar and functional for edition navigation
- The /editions/[id] route does not exist yet -- will be created in Plan 02 (edition board page)
- The /dashboard route does not exist yet -- will be created in Plan 03 (PM dashboard)

## Self-Check: PASSED

All 7 files verified present on disk. Both task commits (cb10b70, b62f4f5) verified in git log.

---
*Phase: 02-edition-department-navigation*
*Completed: 2026-02-20*
