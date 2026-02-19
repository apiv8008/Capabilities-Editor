---
phase: 01-data-model-foundation
plan: 02
subsystem: server-actions
tags: [prisma, server-actions, edition, department, project, slack, next.js]

# Dependency graph
requires:
  - phase: 01-data-model-foundation
    plan: 01
    provides: "Edition, Department, Project Prisma models; ProjectStatus, EditionStatus types; DEFAULT_SECTIONS"
  - phase: 00-authorization-hardening
    provides: "requireAuth, requireEditorRole, requireOwnershipOrEditor authorization guards"
provides:
  - "createProject, updateProject, saveProject, changeProjectStatus, duplicateProject, archiveProject, deleteProject server actions"
  - "createEdition, updateEdition, changeEditionStatus server actions (editor-only)"
  - "createDepartment, updateDepartment, assignPM, removePM server actions (editor-only with PM uniqueness validation)"
  - "Comments and reviews migrated to projectId references"
  - "Slack notifications with /projects/ URLs and project terminology"
affects: [01-03, phase-3-navigation, phase-4-editor, phase-5-approval]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Server actions use explicit parameters instead of FormData for type safety"
    - "Editor-only actions use requireEditorRole guard at top of function"
    - "Department PM uniqueness validated at application level (query before update)"
    - "Free-movement status transitions: no enforced gates in changeProjectStatus"

key-files:
  created:
    - "src/lib/actions/projects.ts"
    - "src/lib/actions/editions.ts"
    - "src/lib/actions/departments.ts"
  modified:
    - "src/lib/actions/comments.ts"
    - "src/lib/actions/reviews.ts"
    - "src/lib/slack.ts"

key-decisions:
  - "createProject uses explicit parameters (departmentId, title, roughNotes) instead of FormData for better type safety"
  - "Template logic removed from createProject (will be reworked in Phase 4)"
  - "PM uniqueness per edition validated at application level with descriptive error message"

patterns-established:
  - "Server action parameter style: explicit typed parameters, not FormData"
  - "Authorization pattern: requireAuth() then requireEditorRole(user.role) for editor-only actions"
  - "Department access pattern: PM must be the department's PM or user is editor"

requirements-completed: [EDIT-01, EDIT-02, EDIT-03, DEPT-01, DEPT-02, DEPT-03, PROJ-01, PROJ-02, PROJ-06]

# Metrics
duration: 3min
completed: 2026-02-19
---

# Phase 1 Plan 02: Server Actions Migration Summary

**8 project CRUD actions, 3 edition actions, 4 department actions with PM uniqueness validation, and full Post-to-Project migration across comments, reviews, and Slack**

## Performance

- **Duration:** 3 min
- **Started:** 2026-02-19T21:25:52Z
- **Completed:** 2026-02-19T21:28:32Z
- **Tasks:** 2
- **Files modified:** 7

## Accomplishments
- Created projects.ts with 8 server actions replacing all post-centric functions (createProject, updateProject, updateSection, saveProject, changeProjectStatus, duplicateProject, archiveProject, deleteProject)
- Created editions.ts with 3 editor-only server actions (createEdition, updateEdition, changeEditionStatus) using requireEditorRole guard
- Created departments.ts with 4 editor-only server actions (createDepartment, updateDepartment, assignPM, removePM) including application-level PM uniqueness validation per edition
- Migrated comments.ts and reviews.ts from postId to projectId with updated Prisma queries and compound unique keys
- Migrated slack.ts from post terminology and /posts/ URLs to project terminology and /projects/ URLs
- Deleted old posts.ts file

## Task Commits

Each task was committed atomically:

1. **Task 1: Rename posts.ts to projects.ts and migrate all Post references to Project** - `2a4e596` (feat)
2. **Task 2: Create editions.ts, departments.ts, and update comments.ts, reviews.ts, slack.ts** - `73b3bec` (feat)

## Files Created/Modified
- `src/lib/actions/projects.ts` - 8 project CRUD server actions using prisma.project and prisma.projectSection
- `src/lib/actions/editions.ts` - 3 edition server actions (createEdition, updateEdition, changeEditionStatus) with editor-only authorization
- `src/lib/actions/departments.ts` - 4 department server actions (createDepartment, updateDepartment, assignPM, removePM) with PM uniqueness validation
- `src/lib/actions/comments.ts` - Migrated from postId to projectId, review status check uses pm_review/editor_review
- `src/lib/actions/reviews.ts` - Migrated from postId to projectId, compound unique uses projectId_reviewerId
- `src/lib/slack.ts` - Renamed functions (postCreated -> projectCreated, postApproved -> projectApproved), /projects/ URLs, "project" terminology
- `src/lib/actions/posts.ts` - Deleted (replaced by projects.ts)

## Decisions Made
- **Explicit parameters over FormData:** createProject takes (departmentId, title, roughNotes?) instead of FormData for better type safety and clarity. This is a deliberate improvement over the old createPost pattern.
- **Template logic removed:** createProject does not support template selection. Templates will be reworked in Phase 4 to fit the new section type system.
- **PM uniqueness validation:** assignPM queries for existing PM assignments in the same edition before updating, providing a descriptive error message if the PM is already assigned elsewhere.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All server actions are ready for Plan 03 (pages and components migration: /posts -> /projects routes)
- Edition and department actions are ready for Phase 3 UI development
- Slack notifications will work correctly once pages use /projects/ routes
- TypeScript will surface remaining stale imports in page components (e.g., imports from posts.ts)

## Self-Check: PASSED

- All 7 files exist on disk (6 created/modified + 1 SUMMARY.md)
- Commit 2a4e596 (Task 1) verified in git log
- Commit 73b3bec (Task 2) verified in git log
- posts.ts confirmed deleted
- Zero stale post/postId/prisma.post references across all action and slack files

---
*Phase: 01-data-model-foundation*
*Completed: 2026-02-19*
