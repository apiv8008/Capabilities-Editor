# Architecture

**Analysis Date:** 2026-02-19

## Pattern Overview

**Overall:** Next.js Server Components with Server Actions (App Router)

**Key Characteristics:**
- Hybrid server-client rendering: SSR (Server Components) for pages/layouts, client-side interactivity for widgets
- Server Actions for mutations: All state-changing operations are server-side with automatic revalidation
- Minimal API layer: Authentication endpoints only, all business logic flows through server actions
- Single source of truth: Prisma ORM manages all database operations with type safety
- Activity-driven audit trail: Every mutation creates ActivityEvent records automatically

## Layers

**Presentation Layer:**
- Purpose: Render UI and handle user interactions
- Location: `src/components/`, `src/app/**/*.tsx` (pages/layouts)
- Contains: React components (client and server), page components, layout wrappers
- Depends on: Server actions, constants, auth helpers, types from Prisma
- Used by: Browser clients (HTTP requests to Next.js routes)
- Pattern:
  - Client components (`'use client'`): PostEditor, StatusWidget, ReviewWidget, CommentSection, ActivityWidget, MarkdownPreview, Sidebar
  - Server components: Pages (page.tsx), layouts (layout.tsx), data fetching during SSR
  - No direct database access in UI layer (all goes through lib/actions)

**Business Logic Layer (Server Actions):**
- Purpose: Implement mutations and state transitions with validation and side effects
- Location: `src/lib/actions/` (posts.ts, reviews.ts, comments.ts)
- Contains: Server-side functions decorated with `'use server'`, authorization checks, transaction logic
- Depends on: Prisma client, auth helpers, constants, external services (Slack)
- Used by: Client components via form submissions and onClick handlers
- Pattern:
  - All actions check `getCurrentUserId()` before mutating
  - Complex operations use `prisma.$transaction()` for atomicity
  - ActivityEvent records created alongside mutations for audit trail
  - Automatic `revalidatePath()` for cache invalidation
  - Slack notifications triggered on state changes
  - Errors thrown as Error objects, handled by client with try/catch

**Data Access Layer (Prisma ORM):**
- Purpose: Handle all database queries and mutations
- Location: `src/lib/prisma.ts` (singleton client), `prisma/schema.prisma` (schema definitions)
- Contains: Prisma client instance, data models (User, Post, PostSection, Comment, ReviewAssignment, ActivityEvent, Revision, Template)
- Depends on: SQLite database (DATABASE_URL env var)
- Used by: Server actions, server components (data fetching), API routes
- Pattern:
  - Singleton pattern: globalThis caching in development/production
  - Relations: Post → User (owner), Post → PostSection (content), Post → Comment/ReviewAssignment (collaboration), Post → ActivityEvent (audit), Post → Revision (history)
  - Cascade delete on Post: sections, comments, review assignments, activity, revisions
  - Unique constraints: User.email, ReviewAssignment(postId, reviewerId)
  - Timestamps: createdAt, updatedAt on all entities

**Authentication & Authorization Layer:**
- Purpose: Session management and identity verification
- Location: `src/lib/auth.ts`, `middleware.ts`, `src/app/api/auth/`
- Contains: Cookie-based auth helpers, request middleware, login/logout endpoints
- Depends on: Next.js cookies API, Prisma for user lookups
- Used by: Middleware (request filtering), server actions (user context), API routes
- Pattern:
  - Cookies: cap_auth='authenticated', cap_user_id={userId} (httpOnly, 7-day maxAge)
  - Middleware: Blocks unauthenticated requests to /app routes, redirects to /login with redirect param
  - getCurrentUserId(): Returns cookie value or null
  - getCurrentUser(): Fetches full User from DB by ID
  - setAuthCookies/clearAuthCookies: Manage session
  - API login/logout: Handle form submissions, set/clear cookies

**External Integrations Layer:**
- Purpose: Send notifications to external systems
- Location: `src/lib/slack.ts`
- Contains: Slack webhook client, message formatters for key events
- Depends on: SLACK_WEBHOOK_URL env var, fetch API
- Used by: Server actions (postCreatedMessage, statusChangedMessage, reviewerAssignedMessage, postApprovedMessage, commentAddedMessage)
- Pattern:
  - Graceful degradation: Logs to console if webhook not configured, doesn't block mutations
  - Error handling: Catches fetch errors, returns boolean success
  - Block formatting: Rich Slack messages with links back to app

**Configuration & Constants Layer:**
- Purpose: Define domain logic and static configuration
- Location: `src/lib/constants.ts`
- Contains: POST_STATUSES enum, STATUS_LABELS/STATUS_COLORS maps, STATUS_TRANSITIONS state machine, CATEGORIES, DEFAULT_SECTIONS
- Depends on: Nothing
- Used by: All layers (type definitions, UI rendering, validation)
- Pattern:
  - Single source of truth for valid values and transitions
  - STATUS_TRANSITIONS: Defines allowed state changes (e.g., draft → [in_review, archived])
  - TypeScript `as const` for type safety

## Data Flow

**Create Post Flow:**

1. User clicks "New Post" → `src/app/(app)/posts/new/page.tsx`
2. Form submission → `createPost()` server action (`src/lib/actions/posts.ts`)
3. Server action:
   - Calls `getCurrentUserId()` for authorization
   - Creates Post with empty sections (or from template)
   - Creates PostSection records for each template section
   - Creates initial ActivityEvent("created")
   - Calls `postCreatedMessage()` to notify Slack
   - Redirects to `/posts/{postId}`
4. Browser navigates to post detail page
5. `src/app/(app)/posts/[id]/page.tsx` fetches full post with SSR
6. Renders PostEditor component with fetched data

**Edit Post Content Flow:**

1. User types in PostEditor → `handleSectionChange()`
2. Debounced (2s) call to `updateSection()` server action
3. Server action updates PostSection.content via Prisma
4. `revalidatePath(/posts/{postId})` invalidates cache
5. Client receives new data on next request (soft revalidation via Next.js cache)
6. User clicks explicit "Save" → calls `savePost()` server action
7. Server action:
   - Snapshots entire post + sections as JSON
   - Creates Revision record
   - Creates ActivityEvent("saved")
   - Triggers `revalidatePath()`

**Status Transition Flow:**

1. User selects status from StatusWidget dropdown
2. Calls `changeStatus(postId, newStatus)` server action
3. Server action:
   - Validates new status is allowed (uses STATUS_TRANSITIONS)
   - If moving to "approved", checks all reviewers.status === "approved"
   - Updates Post.status
   - Creates ActivityEvent with details
   - Calls `statusChangedMessage()` to notify Slack
   - Triggers `revalidatePath(/posts/{postId})`

**Review Workflow:**

1. Post owner uses ReviewWidget to assign reviewers
2. `assignReviewer(postId, reviewerId)` server action
3. Creates/resets ReviewAssignment(postId, reviewerId) with status="pending"
4. Calls `reviewerAssignedMessage()` to notify Slack
5. Reviewer receives notification, visits post detail
6. Reviewer sees ReviewWidget with approve/request-changes buttons
7. Calls `submitReview(postId, 'approved'|'changes_requested')`
8. Server action updates ReviewAssignment.status, creates ActivityEvent
9. If all reviewers approved: Calls `postApprovedMessage()`
10. If changes requested: Auto-transitions post back to "draft"

**Comment Flow:**

1. User types in CommentSection
2. Calls `addComment(postId, content, sectionId?)` server action
3. Server action:
   - Creates Comment record
   - Creates ActivityEvent("comment_added")
   - If post.status === "in_review": Calls `commentAddedMessage()` to Slack
   - Triggers `revalidatePath(/posts/{postId})`

**State Management:**

- **Server State:** Post, sections, comments, reviews, activity all in SQLite via Prisma
- **Client State:**
  - Transient UI state: StatusWidget.error/loading, PostEditor.activeSection, PostEditor.saving
  - No Redux/Zustand: state is localized to individual components
  - Form state: Managed in components (useState), persisted via server actions
- **Cache Invalidation:** Next.js automatic cache revalidation via `revalidatePath()` on mutations
- **Real-time Updates:** None (page refresh or automatic revalidation required)

## Key Abstractions

**Post Status State Machine:**

- Purpose: Enforce valid transitions between post states
- Examples: `src/lib/constants.ts` (STATUS_TRANSITIONS), `src/lib/actions/posts.ts` (changeStatus), `src/components/StatusWidget.tsx`
- Pattern:
  ```typescript
  export const STATUS_TRANSITIONS: Record<PostStatus, PostStatus[]> = {
    draft: ['in_review', 'archived'],
    in_review: ['draft', 'approved'],
    approved: ['scheduled', 'published', 'draft'],
    scheduled: ['published', 'approved'],
    published: ['archived'],
    archived: ['draft'],
  };
  ```
  - UI disables invalid transitions (StatusWidget only shows allowed targets)
  - Server validates before updating (changeStatus throws on invalid)

**Review Assignment Pattern:**

- Purpose: Track reviewer decisions on posts
- Files: `src/lib/actions/reviews.ts`, `prisma/schema.prisma` (ReviewAssignment model)
- Pattern:
  - `assignReviewer()`: Creates or resets assignment (status=pending)
  - `submitReview()`: Marks status=approved|changes_requested, sets decidedAt
  - Unique constraint: One reviewer per post per review cycle
  - Upsert semantics: Reassigning resets to pending

**Activity Audit Trail:**

- Purpose: Immutable record of all mutations
- Files: `src/lib/actions/*.ts` (create ActivityEvent), `src/components/ActivityWidget.tsx` (display)
- Pattern:
  ```typescript
  await prisma.activityEvent.create({
    data: { postId, userId, action: 'created|status_changed|comment_added|...', details: '...' }
  });
  ```
  - Every action type: created, status_changed, comment_added, reviewer_assigned, approved, changes_requested, saved
  - ActivityWidget displays timeline ordered by createdAt descending
  - No deletion: Provides forensic trail

**Revision Snapshots:**

- Purpose: Version control for post content
- Files: `src/lib/actions/posts.ts` (savePost), `src/app/(app)/posts/[id]/revisions/page.tsx`
- Pattern:
  - `savePost()` creates Revision record with JSON snapshot of entire post state
  - Snapshot includes: title, summary, category, tags, status, sections array
  - Can restore from revisions (not implemented in current code, but schema supports)

**Template System:**

- Purpose: Pre-filled section structures for new posts
- Files: `src/lib/actions/posts.ts` (createPost with templateId), `prisma/schema.prisma` (Template model), `src/app/(app)/templates/page.tsx`
- Pattern:
  - Template.sections stored as JSON array: [{ heading, placeholder }]
  - If templateId provided to createPost: Parse template.sections, create matching PostSections
  - DEFAULT_SECTIONS: Used if no template selected

## Entry Points

**Web UI:**
- Location: `src/app/layout.tsx` (root), `src/app/(app)/layout.tsx` (authenticated), `src/app/login/page.tsx` (public)
- Triggers: HTTP requests to Next.js routes
- Responsibilities:
  - `src/app/layout.tsx`: Root HTML, CSS imports, metadata
  - `src/app/(app)/layout.tsx`: Auth check (redirects to login if missing), renders Sidebar + children
  - `src/app/login/page.tsx`: Login form (two-step: password → user selection)

**Dashboard:**
- Location: `src/app/(app)/page.tsx`
- Triggers: `/` route after login
- Responsibilities: Show user greeting, recent posts, quick navigation

**Posts Management:**
- Location: `src/app/(app)/posts/page.tsx`
- Triggers: `/posts` route
- Responsibilities: List posts with filtering (status, category), redirect to detail on click

**Post Detail (Main Editor):**
- Location: `src/app/(app)/posts/[id]/page.tsx`
- Triggers: `/posts/{id}` route
- Responsibilities: Fetch post with all relations, render PostEditor + StatusWidget + ReviewWidget + CommentSection + ActivityWidget

**Post Creation:**
- Location: `src/app/(app)/posts/new/page.tsx`
- Triggers: `/posts/new` route
- Responsibilities: Template selection form, submit to `createPost()` action

**Revisions:**
- Location: `src/app/(app)/posts/[id]/revisions/page.tsx`
- Triggers: `/posts/{id}/revisions` route
- Responsibilities: Show revision history (Revision records), allow restore (not yet implemented)

**Activity Feed:**
- Location: `src/app/(app)/activity/page.tsx`
- Triggers: `/activity` route
- Responsibilities: Display ActivityEvent timeline for all posts

**Templates Browser:**
- Location: `src/app/(app)/templates/page.tsx`
- Triggers: `/templates` route
- Responsibilities: List available templates for post creation

**API Authentication:**
- Location: `src/app/api/auth/login/route.ts`, `src/app/api/auth/logout/route.ts`, `src/app/api/auth/verify/route.ts`
- Triggers: Form submissions from login page
- Responsibilities:
  - POST `/api/auth/login`: Accept userId, set auth cookies, return 200
  - POST `/api/auth/logout`: Clear cookies, return 200
  - POST `/api/auth/verify`: (stub, not fully used)

**Request Middleware:**
- Location: `middleware.ts`
- Triggers: Every request matching `/((?!_next/static|_next/image|favicon.ico).*)`
- Responsibilities: Check cap_auth cookie, redirect to /login if missing (except /login and /api/auth routes)

## Error Handling

**Strategy:** Server-side validation with client-side error display

**Patterns:**

1. **Server Actions - Authorization Checks:**
   ```typescript
   export async function createPost(formData: FormData) {
     const userId = await getCurrentUserId();
     if (!userId) throw new Error('Not authenticated');
     // ... proceed
   }
   ```
   - Every action first checks user ID
   - Throws Error if not authenticated
   - Client catches and displays message

2. **Database Validation:**
   ```typescript
   if (!post) throw new Error('Post not found');
   ```
   - Null checks on findUnique results
   - Throw if expected resource missing
   - 404 handled gracefully

3. **Business Rule Validation:**
   ```typescript
   if (newStatus === 'approved') {
     const allApproved = post.reviewAssignments.every(r => r.status === 'approved');
     if (!allApproved) throw new Error('All reviewers must approve before moving to Approved');
   }
   ```
   - Status transition validation (STATUS_TRANSITIONS)
   - Review completeness checks
   - Throw before mutation

4. **External Service Failures (Graceful Degradation):**
   ```typescript
   export async function sendSlackNotification(message: SlackMessage): Promise<boolean> {
     try {
       const res = await fetch(WEBHOOK_URL, ...);
       return res.ok;
     } catch (err) {
       console.error('[Slack] Failed:', err);
       return false;
     }
   }
   ```
   - Slack failures don't block post mutations
   - Logged to console for debugging
   - Post operations succeed even if Slack is down

5. **Client-Side Error Display:**
   ```typescript
   const [error, setError] = useState('');
   async function handleStatusChange(newStatus: PostStatus) {
     setError('');
     try {
       await changeStatus(postId, newStatus);
     } catch (err: unknown) {
       setError(err instanceof Error ? err.message : 'Failed to change status');
     }
   }
   ```
   - Components maintain error state
   - Display error message in UI
   - Clear on next attempt

6. **Transaction Atomicity:**
   ```typescript
   await prisma.$transaction([
     prisma.reviewAssignment.update(...),
     prisma.activityEvent.create(...),
   ]);
   ```
   - Critical operations grouped in transactions
   - Either all succeed or all rollback
   - Prevents partial state

7. **Unhandled Errors:**
   - Server actions that throw propagate to client as errors
   - No global error boundary visible in code (Next.js default handling)
   - Client must wrap in try/catch

## Cross-Cutting Concerns

**Logging:**

- **Approach:** console.log for Slack integration warnings
- **Files:** `src/lib/slack.ts` (console.log when webhook missing, console.error on fetch failures)
- **No dedicated logger:** Debug info via browser console and server logs
- **Activity Trail:** Replaces need for detailed logging (all mutations tracked in ActivityEvent)

**Validation:**

- **Form Input:** Minimal (NextRequest automatic parsing, FormData extraction)
- **Business Rules:** Enforced in server actions (auth, status transitions, reviewer checks)
- **Database Constraints:** Prisma schema enforces (unique email, unique post_id+reviewer_id)
- **No validation library:** Direct imperative checks with throw

**Authentication:**

- **Cookie-based sessions:** cap_auth and cap_user_id (httpOnly, 7-day)
- **Middleware enforcement:** Blocks unauthenticated access to /app routes
- **No JWT/OAuth:** Simple cookie flag (production: secure flag enabled)
- **Session duration:** 7 days from login
- **Authorization:** Role field in User model (author | reviewer | admin) but not actively used for access control

**Database Transactions:**

- **Pattern:** `prisma.$transaction([...])` for multi-operation atomicity
- **Use cases:**
  - Assign reviewer: upsert assignment + create activity
  - Submit review: update assignment + create activity (+ optionally reset post + notify)
  - Save post: create revision + create activity
  - Add comment: create comment + create activity
- **No distributed transactions:** Single SQLite database

**Cache Invalidation:**

- **Mechanism:** `revalidatePath()` after mutations
- **Scope:** Path-specific (e.g., `/posts/{postId}`, `/posts`)
- **On Mutations:** Every server action ends with revalidatePath
- **Client Refresh:** Next.js automatic cache refresh (soft revalidation)

**API Response Format:**

- **Pages:** HTML + embedded data via SSR
- **API routes:** JSON with NextResponse
- **Errors:** HTTP status codes (404 on not found, 200 on success)

---

*Architecture analysis: 2026-02-19*
