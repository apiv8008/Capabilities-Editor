---
phase: 01-data-model-foundation
plan: 03
subsystem: ui-pages
tags: [next.js, react, pages, components, routing, prisma, project-editor]

# Dependency graph
requires:
  - phase: 01-data-model-foundation
    plan: 01
    provides: "Edition, Department, Project Prisma models; ProjectStatus, EditionStatus types; DEFAULT_SECTIONS"
  - phase: 01-data-model-foundation
    plan: 02
    provides: "createProject, updateProject, saveProject, changeProjectStatus server actions; comments/reviews migrated to projectId"
  - phase: 00-authorization-hardening
    provides: "getCurrentUser, requireAuth, requireOwnershipOrEditor authorization guards"
provides:
  - "All page routes migrated from /posts/* to /projects/*"
  - "ProjectEditor component with roughNotes editing and debounced autosave"
  - "ProjectActions component (duplicate, archive, delete)"
  - "StatusWidget using ProjectStatus labels, colors, and transitions"
  - "Sidebar with /projects navigation links"
  - "MetadataWidget showing department and edition context"
  - "PM department scoping on project list and dashboard"
  - "/api/departments endpoint for client-side department selection"
affects: [phase-2-sso, phase-3-navigation, phase-4-editor, phase-5-approval]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "PM department scoping via prisma.department.findMany({ where: { pmId } }) then filtering projects by departmentId"
    - "Department PM canEdit: owner OR editor OR department PM"
    - "Client-side department selector fetching from /api/departments route"
    - "roughNotes autosave with debounced updateProject call"
    - "Nullable project on ActivityEvent allows safe rendering of system events"

key-files:
  created:
    - "src/app/(app)/projects/page.tsx"
    - "src/app/(app)/projects/new/page.tsx"
    - "src/app/(app)/projects/[id]/page.tsx"
    - "src/app/(app)/projects/[id]/revisions/page.tsx"
    - "src/components/ProjectEditor.tsx"
    - "src/components/ProjectActions.tsx"
    - "src/app/api/departments/route.ts"
  modified:
    - "src/app/(app)/page.tsx"
    - "src/app/(app)/activity/page.tsx"
    - "src/components/StatusWidget.tsx"
    - "src/components/ReviewWidget.tsx"
    - "src/components/CommentSection.tsx"
    - "src/components/MetadataWidget.tsx"
    - "src/components/ActivityWidget.tsx"
    - "src/components/Sidebar.tsx"
    - "src/app/(app)/templates/page.tsx"

key-decisions:
  - "New project page uses client-side department fetch via /api/departments instead of server action for progressive enhancement"
  - "MetadataWidget simplified: removed category and tags editing (fields no longer exist on Project), added department and edition display"
  - "canEdit logic expanded: owner, editor, OR department PM can edit a project"

patterns-established:
  - "PM sees projects scoped to their departments via department.pmId filter"
  - "Department PM has edit access to all projects in their department"
  - "API route pattern for client-component data fetching (/api/departments)"

requirements-completed: [EDIT-02, DEPT-03, PROJ-01, PROJ-05]

# Metrics
duration: 9min
completed: 2026-02-19
---

# Phase 1 Plan 03: Pages and Components Migration Summary

**Full /posts to /projects route migration with 6 pages, 8 components, department-scoped PM views, roughNotes editor, and ProjectStatus UI**

## Performance

- **Duration:** 9 min
- **Started:** 2026-02-19T21:30:44Z
- **Completed:** 2026-02-19T21:40:18Z
- **Tasks:** 2
- **Files modified:** 16

## Accomplishments
- All page routes migrated from /posts/* to /projects/* with correct Prisma queries (prisma.project, prisma.projectSection)
- ProjectEditor component created with roughNotes textarea, debounced autosave for both sections and roughNotes
- PM users see only projects in their assigned departments (via departmentId filter), editors see all projects
- StatusWidget uses newsletter-specific ProjectStatus labels (Draft, Waiting for Info, PM Review, Editor Review, Approved, Published)
- Department and edition context displayed in project detail page and metadata widget
- New project creation page with department selector (auto-scoped for PMs, full list for editors)
- Sidebar, dashboard, activity feed, and templates page all updated to project terminology and /projects/ routes
- TypeScript compilation and Next.js build both pass cleanly

## Task Commits

Each task was committed atomically:

1. **Task 1: Migrate page routes from /posts/* to /projects/* and update all page queries** - `a259741` (feat)
2. **Task 2: Rename and update all components from Post-centric to Project-centric** - `155340a` (feat)

## Files Created/Modified
- `src/app/(app)/projects/page.tsx` - Projects list with PM department scoping, ProjectStatus filters
- `src/app/(app)/projects/new/page.tsx` - New project form with department selector
- `src/app/(app)/projects/[id]/page.tsx` - Project detail page with department context, PM edit access
- `src/app/(app)/projects/[id]/revisions/page.tsx` - Revision history for projects
- `src/app/(app)/page.tsx` - Dashboard with recent projects, PM scoping, edition count
- `src/app/(app)/activity/page.tsx` - Activity feed with project references, handles nullable project
- `src/app/api/departments/route.ts` - API route for client-side department fetching (PM-scoped)
- `src/components/ProjectEditor.tsx` - Main editor with roughNotes, debounced autosave, markdown preview
- `src/components/ProjectActions.tsx` - Duplicate, archive, delete project actions
- `src/components/StatusWidget.tsx` - ProjectStatus labels, colors, transitions from constants
- `src/components/ReviewWidget.tsx` - Review management with projectId and pm_review/editor_review status
- `src/components/CommentSection.tsx` - Comments with projectId
- `src/components/MetadataWidget.tsx` - Owner, edition, department, target date (removed category/tags)
- `src/components/ActivityWidget.tsx` - Project activity labels
- `src/components/Sidebar.tsx` - Navigation with /projects links
- `src/app/(app)/templates/page.tsx` - Fixed stale /posts/ reference

## Decisions Made
- **Client-side department fetching:** New project page is a client component that fetches departments from /api/departments, rather than using server-side data passing. This allows progressive form behavior and simpler department selection UX.
- **MetadataWidget simplified:** Removed category and tags editing since those fields no longer exist on the Project model. Added department and edition context display instead.
- **canEdit expanded for department PM:** The project detail page grants edit access to the department's PM (not just the project owner or editors), matching the DEPT-02 requirement that PMs manage all projects in their department.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed stale /posts/ reference in templates page**
- **Found during:** Task 2 (component migration verification)
- **Issue:** Templates page still linked to `/posts/new?template=` instead of `/projects/new?template=`
- **Fix:** Updated href to `/projects/new?template=` and text from "post" to "project"
- **Files modified:** src/app/(app)/templates/page.tsx
- **Verification:** Grep for `/posts/` across src/ returns zero matches
- **Committed in:** 155340a (Task 2 commit)

**2. [Rule 3 - Blocking] Created /api/departments route for client-side department fetching**
- **Found during:** Task 1 (new project page creation)
- **Issue:** New project page converted to client component for form interactivity, but needed to fetch department list. No API route existed for departments.
- **Fix:** Created `src/app/api/departments/route.ts` with PM-scoped department query
- **Files modified:** src/app/api/departments/route.ts
- **Verification:** Build passes, route included in Next.js output
- **Committed in:** a259741 (Task 1 commit)

**3. [Rule 1 - Bug] Handled nullable project on ActivityEvent in dashboard and activity page**
- **Found during:** Task 1 (dashboard page update)
- **Issue:** ActivityEvent.projectId was made nullable in Plan 01, so `event.project` can be null. Old code accessed `event.post.title` directly which would crash on edition-level events.
- **Fix:** Added null-safe access: `event.project?.title || 'System event'` in dashboard and conditional rendering in activity page
- **Files modified:** src/app/(app)/page.tsx, src/app/(app)/activity/page.tsx
- **Verification:** TypeScript compilation passes, no null pointer risk
- **Committed in:** a259741 (Task 1 commit)

---

**Total deviations:** 3 auto-fixed (2 bugs, 1 blocking)
**Impact on plan:** All auto-fixes necessary for correctness. Stale template link would have broken navigation, missing API route blocked new project creation, nullable project access would have caused runtime crashes. No scope creep.

## Issues Encountered
- Stale `.next/types` cache from previous build referenced deleted `/posts/` routes, causing TypeScript errors. Resolved by cleaning `.next` directory before re-running `tsc --noEmit`.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Phase 1 complete: full Edition > Department > Project hierarchy with schema, constants, server actions, pages, and components
- Application compiles, builds, and serves all routes correctly
- PM department scoping works throughout the application
- Ready for Phase 2 (SSO) or Phase 3 (navigation/UI enhancements)
- Templates page links to /projects/new but template logic not yet implemented (deferred to Phase 4)

## Self-Check: PASSED

- All 16 created/modified files exist on disk
- Commit a259741 (Task 1) verified in git log
- Commit 155340a (Task 2) verified in git log
- PostEditor.tsx and PostActions.tsx confirmed deleted
- src/app/(app)/posts/ directory confirmed deleted

---
*Phase: 01-data-model-foundation*
*Completed: 2026-02-19*
