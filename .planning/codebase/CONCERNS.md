# Codebase Concerns

**Analysis Date:** 2026-02-19

## Security Concerns

**Inadequate Authorization Checks:**
- Issue: Multiple server actions lack ownership/role verification before mutations
- Files: `src/lib/actions/posts.ts`, `src/lib/actions/reviews.ts`, `src/lib/actions/comments.ts`
- Examples:
  - `updatePost()` and `updateSection()` only check `getCurrentUserId()` without verifying the user owns the post or is an admin
  - `deletePost()` has no authorization check at all — any authenticated user can delete any post
  - `archivePost()` only checks authentication, not ownership
  - `removeReviewer()` has no access control — any user can remove reviewers from any post
- Impact: A reviewer user can modify, delete, or archive other users' posts. Critical for a controlled publishing system.
- Fix approach:
  - Add ownership/role verification to all post mutations: check `isOwner || isAdmin` before allowing edits
  - In `updatePost()`, add: `const post = await prisma.post.findUnique({where: {id: postId}}, include: {owner: true}); if(post.ownerId !== userId && currentUser.role !== 'admin') throw new Error('Unauthorized')`
  - Similar pattern for `updateSection()`, `deletePost()`, `archivePost()`, `removeReviewer()`

**Plain-Text Password Authentication:**
- Issue: Authentication uses a single plain-text password stored in `.env` with no rate limiting or audit trail
- Files: `src/app/api/auth/verify/route.ts`, `src/lib/auth.ts`
- Current flow: Any user with the password can select any user account to sign in as
- Impact: No accountability for who uses which account. Password compromise exposes all user identities. No protection against brute force.
- Mitigation in place: `httpOnly` and `secure` flags on cookies are correctly set
- Fix approach:
  - Add rate limiting to `/api/auth/verify` endpoint
  - Log all authentication attempts with user selection to audit trail
  - Consider multi-factor or OAuth for production

**Cookie-Based Session Security:**
- Issue: Session validation only checks cookie value equals string `'authenticated'` — not cryptographically signed
- Files: `src/lib/auth.ts`, `middleware.ts`
- Problem: Cookies can be forged/manipulated if not signed with a secret
- Current risk: Medium (httpOnly flag prevents client-side access, but value is predictable)
- Fix approach: Use signed/encrypted session tokens. Consider Next.js Session library or JWT with secret signing.

**No Rate Limiting on Slack Notifications:**
- Issue: Slack webhook is called directly without any rate limiting
- Files: `src/lib/slack.ts`
- Problem: Multiple rapid post updates/reviews could spam Slack or trigger rate limiting
- Impact: Low (Slack has its own rate limits), but feedback is silent on failure
- Fix approach: Add queue or debounce for webhook calls, with retry logic

## Authorization & Access Control Gaps

**Reviewer Cannot Revert Changes After Requesting Changes:**
- Issue: When a reviewer requests changes via `submitReview()`, the post reverts to draft. No UI or permission check for who can move it back to in_review.
- Files: `src/lib/actions/reviews.ts` (lines 77-92), `src/components/StatusWidget.tsx`
- Impact: Owner must manually move back to in_review. Workflow is not self-evident.
- Fix approach: Document status transition permissions clearly. Consider adding a "request review again" action for draft posts when changes are pending.

**Admin Can Edit Any Post, But No Audit Trail Distinction:**
- Issue: Admin edits are recorded in activity log as if the admin is the author
- Files: `src/lib/actions/posts.ts`, `src/lib/actions/reviews.ts`
- Impact: Audit trail doesn't distinguish between owner edits and admin overrides
- Fix approach: Add `adminOverride` flag to activity event details when admin edits non-owned posts

## Data Integrity Issues

**JSON Stored in Database Without Schema Validation:**
- Issue: Template sections and Revision snapshots are stored as JSON strings without validation
- Files: `prisma/schema.prisma` (Template.sections, Revision.snapshot), `src/lib/actions/posts.ts` (lines 23, 97-107)
- Problem: `JSON.parse()` called without try/catch. Malformed JSON crashes the page. No schema enforcement.
- Examples:
  - `savePost()` stores arbitrary snapshot but no validation that it matches post schema
  - `createPost()` calls `JSON.parse(template.sections)` without error handling
- Impact: Database corruption or bad seed data can crash the app
- Fix approach:
  - Use Zod or similar schema library to validate JSON before storing/parsing
  - Add error handling around `JSON.parse()` calls
  - Example: `const parsed = sectionsSchema.parse(JSON.parse(template.sections))`

**No Validation of Status Transitions:**
- Issue: Status transitions are defined in constants but not enforced in backend
- Files: `src/lib/constants.ts` (STATUS_TRANSITIONS), `src/lib/actions/posts.ts` (changeStatus function)
- Problem: Only the frontend checks valid transitions. Backend accepts any status change via API.
- Impact: If a malicious client or API call bypasses UI, invalid transitions (e.g., archived → published) are allowed
- Fix approach: Add validation in `changeStatus()`:
  ```typescript
  const validTransitions = STATUS_TRANSITIONS[post.status];
  if (!validTransitions.includes(newStatus)) {
    throw new Error('Invalid status transition');
  }
  ```

## Performance & Scalability

**N+1 Query Risk on Dashboard:**
- Issue: Dashboard page queries activity events and then for each event would need to populate user/post data
- Files: `src/app/(app)/page.tsx` (lines 29-33)
- Current code includes related data, so this is mitigated, but future additions could introduce N+1
- Risk: Low currently, but watch for future queries that iterate over results

**Large Revisions Table with Unbounded History:**
- Issue: Every `savePost()` creates a new Revision. No cleanup or archival policy for old revisions.
- Files: `src/lib/actions/posts.ts` (lines 110-112), `prisma/schema.prisma`
- Problem: Over time, Revision table grows unbounded. Each post can have hundreds of snapshots.
- Impact: Database size grows, queries slow down, backup/restore times increase
- Fix approach:
  - Set a retention policy: keep last 50 revisions per post, or delete after 90 days
  - Add cleanup job: `DELETE FROM Revision WHERE createdAt < NOW() - INTERVAL '3 months' AND postId IN (...)`
  - Consider archiving old revisions to separate storage

**Full Activity Log Without Pagination:**
- Issue: Dashboard and post pages query full activity log without limit
- Files: `src/app/(app)/page.tsx` (line 29: `take: 10`), `src/app/(app)/posts/[id]/page.tsx` (line 29: `take: 20`)
- This is actually mitigated with `take`, but other pages may load all activity
- Recommendation: Always paginate activity queries. Current code is correct.

## Missing Features / Gaps

**No Soft Delete for Posts:**
- Issue: `deletePost()` is a hard delete with no recovery option
- Files: `src/lib/actions/posts.ts` (lines 229-233)
- Problem: Once deleted, post and all related data (comments, revisions, reviews) are gone
- Impact: User accidentally deletes important post → unrecoverable
- Fix approach:
  - Change delete to mark `deletedAt` timestamp instead of hard delete
  - Filter deleted posts from queries by default
  - Add admin-only restore function

**No Bulk Actions:**
- Issue: Users must archive/delete posts one at a time
- Files: `src/app/(app)/posts/page.tsx`
- Impact: Low urgency, but scaling concern if users have hundreds of posts

**Revision Comparison Missing:**
- Issue: Revisions are stored but no UI to view or compare differences between versions
- Files: `src/app/(app)/posts/[id]/revisions/page.tsx`
- Impact: Audit trail is incomplete — you can see revisions exist but not what changed
- Fix approach: Implement revision comparison/diff view using a library like `diff-match-patch`

## Testing & Quality

**No End-to-End Tests:**
- Issue: No test files found in codebase
- Files: Missing `__tests__/`, `*.test.ts`, `*.spec.ts`
- Impact: Critical workflows (login, post creation, review approval) have no automated coverage
- Priority: High — add tests for:
  - Authentication flow and session handling
  - Authorization checks (owner vs admin vs reviewer)
  - Status transitions
  - Reviewer approval workflow

**No Error Boundary Components:**
- Issue: React error boundaries missing from component tree
- Files: All pages under `src/app`
- Problem: Component runtime errors crash entire page with generic error message
- Fix approach: Wrap pages in error boundary, provide user-friendly error UI

**Console Errors on Production:**
- Issue: Slack integration logs to console on missing webhook
- Files: `src/lib/slack.ts` (line 11)
- Problem: `console.log()` reaches production logs, noise in observability
- Fix approach: Use structured logging library, only log failures at warning/error level

## Fragile Areas

**Slack Integration is Silent on Failure:**
- Issue: `sendSlackNotification()` returns false on error but callers don't check return value
- Files: `src/lib/slack.ts`, `src/lib/actions/posts.ts`, `src/lib/actions/reviews.ts`
- Examples: `postCreatedMessage()`, `statusChangedMessage()` don't handle failed sends
- Impact: Post created but Slack notification fails silently — team misses event
- Fix approach:
  - Log webhook failures to observability platform
  - Return errors to UI, show warning if notification fails
  - Add retry logic with exponential backoff

**No Input Validation on Comments:**
- Issue: Comments accept any string length, including empty or whitespace-only
- Files: `src/lib/actions/comments.ts`, `src/components/CommentSection.tsx`
- Current check at component level (`content.trim()`), but no backend validation
- Impact: Empty comments can be created if UI bypassed
- Fix approach: Add server-side validation: `if(!content.trim()) throw new Error('Comment cannot be empty')`

**Template Sections Assume Index Order:**
- Issue: Templates use JSON array serialization, but if sections are reordered without updating indices, posts break
- Files: `prisma/schema.prisma` (Template.sections), `prisma/seed.ts`
- Risk: Low for seed templates, but custom templates could be corrupted
- Fix approach: Use explicit IDs for sections instead of relying on array index

**No Timezone Handling:**
- Issue: Dates use system timezone for timestamps, but UI displays relative time
- Files: `src/app/(app)/page.tsx`, components using `date-fns`
- Problem: If database and server are in different timezones, timestamps are inconsistent
- Fix approach: Store all dates in UTC, convert to user timezone in UI

## Deployment & Configuration

**Database Migrations Not Tracked:**
- Issue: Prisma schema is source-of-truth, but `prisma db push` is destructive in development
- Files: `prisma/schema.prisma`, `package.json` scripts
- Problem: `npm run db:reset` does `--force-reset`, which loses data. Not suitable for production.
- Fix approach:
  - Use `prisma migrate dev` and tracked migration files for production
  - Document environment-specific commands (dev vs prod migration approach)

**Hard-Coded Default Values:**
- Issue: Auth cookie names, Slack APP_URL, default password are hard-coded
- Files: `src/lib/auth.ts` (lines 4-5), `src/lib/slack.ts` (line 2), `.env.example` (line 6)
- Problem: Changing these requires code changes, not config
- Fix approach: Move all configurable strings to `.env` with clear documentation

**Missing Environment Validation:**
- Issue: Server starts even if critical env vars are missing
- Files: `src/app/api/auth/verify/route.ts` (line 6), `src/lib/slack.ts` (line 1)
- Example: If `APP_PASSWORD` is missing, defaults to `'demo'` silently
- Fix approach: Add `.env.example` validation on app startup using `z.enum()` or similar

---

*Concerns audit: 2026-02-19*
