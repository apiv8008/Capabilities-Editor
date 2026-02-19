---
phase: 00-authorization-hardening
plan: 01
subsystem: auth
tags: [prisma, authorization, roles, typescript]

# Dependency graph
requires: []
provides:
  - "UserRole type ('pm' | 'editor') — canonical role definition"
  - "AuthorizationError class for authorization failures"
  - "requireRole, requireEditorRole, requireOwnershipOrEditor guard functions"
  - "requireAuth() returning AuthenticatedUser with id, role, name"
  - "Schema and seed data with pm/editor role values"
affects: [00-02-PLAN, all-server-actions, middleware]

# Tech tracking
tech-stack:
  added: []
  patterns: [pure-function-guards, authentication-vs-authorization-error-split]

key-files:
  created:
    - src/lib/authorization.ts
  modified:
    - src/lib/auth.ts
    - prisma/schema.prisma
    - prisma/seed.ts

key-decisions:
  - "Authentication errors (not logged in, user not found) use plain Error; authorization errors (wrong role, not owner) use AuthorizationError — distinct error classes for different client handling"
  - "Authorization guards are pure synchronous functions with no Prisma dependency — keeps them testable and composable"
  - "Role field stays as String (not Prisma enum) for SQLite compatibility"

patterns-established:
  - "Guard pattern: requireX() functions that throw on failure, return void on success"
  - "Error split: AuthorizationError for role/ownership violations vs plain Error for authentication"
  - "requireAuth() as the single entry point for server action authentication"

requirements-completed: [AUTH-01, AUTH-02]

# Metrics
duration: 4min
completed: 2026-02-19
---

# Phase 00 Plan 01: Authorization Foundation Summary

**Role remapping to pm/editor with centralized authorization guards (requireRole, requireEditorRole, requireOwnershipOrEditor) and requireAuth() returning typed AuthenticatedUser**

## Performance

- **Duration:** 4 min
- **Started:** 2026-02-19T18:55:33Z
- **Completed:** 2026-02-19T18:59:09Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments
- Remapped all roles from author/reviewer/admin to pm/editor across schema, seed, and database
- Created authorization.ts module with 5 exports: UserRole, AuthorizationError, requireRole, requireEditorRole, requireOwnershipOrEditor
- Extended auth.ts with requireAuth() returning AuthenticatedUser and AuthenticatedUser interface
- TypeScript compiles cleanly with all new types and imports

## Task Commits

Each task was committed atomically:

1. **Task 1: Role remapping -- update schema, seed, and constants** - `b1d8dd3` (feat)
2. **Task 2: Create authorization module and extend auth.ts with requireAuth** - `77ef9d1` (feat)

## Files Created/Modified
- `prisma/schema.prisma` - Updated User.role default from "author" to "pm", comment updated to "pm | editor"
- `prisma/seed.ts` - Remapped alice=editor, bob/carol/dave=pm (was admin/reviewer/author)
- `src/lib/authorization.ts` - New module: UserRole type, AuthorizationError class, requireRole, requireEditorRole, requireOwnershipOrEditor
- `src/lib/auth.ts` - Added AuthenticatedUser interface and requireAuth() function, imports UserRole from authorization

## Decisions Made
- Authentication errors (not logged in, user not found) use plain `Error`; authorization errors (wrong role, not owner) use `AuthorizationError` -- this distinction enables different client-side handling
- Authorization guard functions are pure and synchronous (no Prisma, no async) -- keeps them testable and composable without database mocking
- Role field stays as `String` in Prisma schema (not enum) to maintain SQLite compatibility

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
- `npx prisma db seed` failed because package.json lacked a `prisma.seed` configuration key. Resolved by running `npx tsx prisma/seed.ts` directly, which matches the existing `db:seed` npm script.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Authorization foundation complete: all guard functions and requireAuth() ready for Plan 02 server action retrofits
- requireOwnershipOrEditor enables post-level authorization (owner can edit own posts, editor can edit all)
- requireEditorRole enables editor-only operations (status management, etc.)

## Self-Check: PASSED

All files verified present. All commits verified in git log.

---
*Phase: 00-authorization-hardening*
*Completed: 2026-02-19*
