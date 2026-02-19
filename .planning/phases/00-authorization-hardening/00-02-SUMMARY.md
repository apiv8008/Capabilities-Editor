---
phase: 00-authorization-hardening
plan: 02
subsystem: auth
tags: [server-actions, authorization, ownership, roles, typescript]

# Dependency graph
requires:
  - "00-01: requireAuth(), requireOwnershipOrEditor(), AuthorizationError, UserRole"
provides:
  - "All 13 server actions hardened with requireAuth() + ownership/role checks"
  - "Posts list page scoped by role (PMs see own posts, editors see all)"
  - "Post detail canEdit uses 'editor' role instead of 'admin'"
  - "4 previously unprotected actions (deletePost, updateSection, removeReviewer, deleteComment) now fully protected"
affects: [middleware, error-boundaries, all-server-actions]

# Tech tracking
tech-stack:
  added: []
  patterns: [requireAuth-before-mutation, ownership-check-before-write, role-based-visibility-scoping]

key-files:
  created: []
  modified:
    - src/lib/actions/posts.ts
    - src/lib/actions/comments.ts
    - src/lib/actions/reviews.ts
    - src/app/(app)/posts/[id]/page.tsx
    - src/app/(app)/posts/page.tsx

key-decisions:
  - "changeStatus no longer loads user separately -- user object from requireAuth() provides name for Slack notification"
  - "PM ownerId filter applied as base constraint before URL-param filters, ensuring PMs cannot escape scope via query params"
  - "Post detail page uses getCurrentUser (not requireAuth) since read-only pages should not throw on missing auth"

patterns-established:
  - "Server action pattern: const user = await requireAuth(); load resource; requireOwnershipOrEditor(user.id, resource.ownerId, user.role); mutate"
  - "Page visibility pattern: getCurrentUser() to get role, then conditionally scope Prisma where clause by ownerId"

requirements-completed: [AUTH-01, AUTH-02]

# Metrics
duration: 5min
completed: 2026-02-19
---

# Phase 00 Plan 02: Server Action Authorization Retrofit Summary

**All 13 server actions retrofitted with requireAuth/requireOwnershipOrEditor guards, posts list scoped by PM/editor role, and canEdit updated from 'admin' to 'editor'**

## Performance

- **Duration:** 5 min
- **Started:** 2026-02-19T19:02:30Z
- **Completed:** 2026-02-19T19:07:10Z
- **Tasks:** 2
- **Files modified:** 5

## Accomplishments
- Replaced getCurrentUserId + null check with requireAuth() in all 13 server action functions across 3 files
- Added requireOwnershipOrEditor authorization checks before all mutations on existing resources (8 of 13 actions)
- Fixed 4 previously unprotected actions: deletePost, updateSection, removeReviewer, deleteComment now have full auth + authz
- Posts list page now scopes visibility: PMs see only their own posts, editors see all posts
- Post detail page canEdit now uses 'editor' role check instead of 'admin'
- TypeScript compiles cleanly and Next.js production build succeeds

## Task Commits

Each task was committed atomically:

1. **Task 1: Retrofit all server actions with authorization checks** - `23f27d7` (feat)
2. **Task 2: Update page components for role-based visibility and canEdit** - `1853a3d` (feat)

## Files Created/Modified
- `src/lib/actions/posts.ts` - All 8 post actions use requireAuth() + ownership checks for updatePost, updateSection, savePost, changeStatus, archivePost, deletePost
- `src/lib/actions/comments.ts` - addComment uses requireAuth(); deleteComment adds auth + ownership check on comment.authorId
- `src/lib/actions/reviews.ts` - assignReviewer/removeReviewer check post ownership; submitReview uses requireAuth() with existing assignment check
- `src/app/(app)/posts/[id]/page.tsx` - getCurrentUser replaces getCurrentUserId; isEditor replaces isAdmin; canEdit uses 'editor' role
- `src/app/(app)/posts/page.tsx` - getCurrentUser for role; PM role gets base ownerId filter before URL-param filters

## Decisions Made
- changeStatus simplified: removed separate prisma.user.findUnique call since requireAuth() already returns the user with name -- eliminates redundant database query
- PM ownerId filter applied as base constraint (set before filter/status parsing), so even when a PM uses status=in_review, they still only see their own posts
- Post detail page uses getCurrentUser (returns null if not logged in) rather than requireAuth (throws) because this is a read-only page context, not a mutation

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- All server actions and page visibility are now authorization-hardened
- Phase 00 (Authorization Hardening) is complete -- both plans executed
- The application is ready for Phase 01 and beyond with a solid authorization foundation
- All guards (requireAuth, requireOwnershipOrEditor, requireEditorRole) are in active use

## Self-Check: PASSED

All files verified present. All commits verified in git log (23f27d7, 1853a3d).

---
*Phase: 00-authorization-hardening*
*Completed: 2026-02-19*
