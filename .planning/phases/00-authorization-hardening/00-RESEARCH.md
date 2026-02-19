# Phase 0: Authorization Hardening - Research

**Researched:** 2026-02-19
**Domain:** Server-side authorization in Next.js 14 server actions with Prisma ORM
**Confidence:** HIGH

## Summary

This phase hardens the existing codebase so that every server action mutation enforces two things: (1) the calling user's **role** permits the operation, and (2) for PM-scoped resources, the calling user **owns** the resource. The existing codebase has authentication checks (`getCurrentUserId` returns null when not logged in, and every action throws "Not authenticated"), but has zero authorization checks -- any authenticated user can mutate any post, delete any comment, assign any reviewer, and archive any content. The role field exists on the User model (`author | reviewer | admin`) but is never read in any server action.

The codebase has 3 server action files containing 12 exported functions that need hardening. The role vocabulary needs remapping from the current `author | reviewer | admin` to `pm | editor` to match the newsletter domain. The architecture pattern is straightforward: create a centralized authorization layer (a small set of pure functions) that server actions call after authentication and before mutation. No new libraries are strictly required -- the existing stack (Next.js 14 server actions + Prisma + cookies-based auth) supports this pattern natively. However, adding `next-safe-action` with Zod would formalize input validation and auth middleware, making authorization impossible to forget.

**Primary recommendation:** Build a thin authorization module (`src/lib/authorization.ts`) with role-check and ownership-check helpers, then retrofit every server action to call these helpers before mutating. Optionally adopt `next-safe-action` for a middleware-based approach that makes missing auth checks a structural impossibility.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| AUTH-01 | Server actions enforce ownership checks before mutating data | Ownership check pattern via `requirePostOwnership()` helper applied to all post-mutation actions (update, delete, archive, status change, section update). See Architecture Patterns and Code Examples sections. |
| AUTH-02 | Role-based access control scopes visibility (PMs see their department, editors see all) | Role remapping from `author/reviewer/admin` to `pm/editor`, centralized role-check helpers (`requireRole()`, `requireEditorRole()`), and role-aware query filtering in data access. See Architecture Patterns and Code Examples sections. |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js | ^14.2.0 | App framework with server actions | Already in use; server actions are the mutation layer being hardened |
| @prisma/client | ^5.22.0 | Database ORM | Already in use; User.role field and Post.ownerId are the authorization data sources |
| TypeScript | ^5.5.0 | Type safety | Already in use; role types should be narrowed with union types |

### Supporting (Recommended Addition)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| zod | ^3.23 | Runtime input validation for server actions | Every server action that accepts user input -- prevents type coercion attacks |
| next-safe-action | ^8.0 | Type-safe server action wrapper with middleware pipeline | Optional but recommended -- makes auth/authz middleware composable and structural |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| next-safe-action | Manual auth checks in each action | Simpler (no new dep), but easier to forget a check; current codebase already has this problem |
| zod | Manual type checks | Works, but verbose and error-prone; zod is near-zero cost |
| CASL/casbin | next-safe-action + custom helpers | CASL/casbin are for complex permission systems; this app has 2 roles and simple ownership -- overkill |

**Installation (if adopting recommended additions):**
```bash
npm install zod next-safe-action
```

**Installation (minimal -- no new dependencies):**
No installation needed. Authorization helpers use only existing packages.

## Architecture Patterns

### Current Codebase State (Problems to Fix)

```
src/lib/
  auth.ts              # Authentication only: getCurrentUserId(), getCurrentUser()
  actions/
    posts.ts           # 8 server actions - NONE check role or ownership
    comments.ts        # 2 server actions - NONE check role or ownership
    reviews.ts         # 3 server actions - NONE check role or ownership
```

**Current role values in schema:** `author | reviewer | admin` (from seed data)
**Required role values:** `pm | editor` (matching newsletter domain from PROJECT.md)

### Recommended Project Structure After Hardening
```
src/lib/
  auth.ts              # Authentication (unchanged)
  authorization.ts     # NEW: Role checks, ownership checks, error types
  actions/
    posts.ts           # Retrofitted with authorization checks
    comments.ts        # Retrofitted with authorization checks
    reviews.ts         # Retrofitted with authorization checks
```

### Pattern 1: Centralized Authorization Module
**What:** A single file that exports pure authorization functions -- no Prisma calls, just logic.
**When to use:** Every server action imports from here before mutating.
**Why:** Centralizes authorization logic so it is auditable, testable, and consistent.

```typescript
// src/lib/authorization.ts

export type UserRole = 'pm' | 'editor';

export class AuthorizationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthorizationError';
  }
}

/** Throws if user role is not in the allowed set */
export function requireRole(userRole: string, allowed: UserRole[]): void {
  if (!allowed.includes(userRole as UserRole)) {
    throw new AuthorizationError(
      `Role '${userRole}' is not authorized for this action. Required: ${allowed.join(' or ')}`
    );
  }
}

/** Throws if user role is not 'editor' */
export function requireEditorRole(userRole: string): void {
  requireRole(userRole, ['editor']);
}

/** Throws if user is not the owner AND not an editor */
export function requireOwnershipOrEditor(
  userId: string,
  ownerId: string,
  userRole: string
): void {
  if (userRole === 'editor') return; // editors can act on anything
  if (userId !== ownerId) {
    throw new AuthorizationError(
      'You can only modify your own resources'
    );
  }
}
```

### Pattern 2: Auth + Authz Helper for Server Actions
**What:** A helper that combines authentication and authorization into a single call.
**When to use:** At the top of every server action, replacing the current `getCurrentUserId()` + null check.

```typescript
// src/lib/auth.ts (extended)

import { prisma } from './prisma';
import { cookies } from 'next/headers';
import { AuthorizationError, type UserRole } from './authorization';

export interface AuthenticatedUser {
  id: string;
  role: UserRole;
  name: string;
}

/** Returns the authenticated user with role, or throws */
export async function requireAuth(): Promise<AuthenticatedUser> {
  const cookieStore = cookies();
  const userId = cookieStore.get('cap_user_id')?.value;
  if (!userId) throw new Error('Not authenticated');

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, name: true },
  });
  if (!user) throw new Error('User not found');

  return user as AuthenticatedUser;
}
```

### Pattern 3: Retrofitting an Existing Server Action
**What:** Before-and-after pattern for adding authorization to an existing action.
**When to use:** For each of the 12 existing server actions.

**Before (current code -- NO authorization):**
```typescript
export async function updatePost(postId: string, data: { title?: string }) {
  const userId = await getCurrentUserId();
  if (!userId) throw new Error('Not authenticated');
  // Immediately mutates -- any user can update any post
  await prisma.post.update({ where: { id: postId }, data: { ... } });
}
```

**After (with authorization):**
```typescript
export async function updatePost(postId: string, data: { title?: string }) {
  const user = await requireAuth();

  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { ownerId: true },
  });
  if (!post) throw new Error('Post not found');

  requireOwnershipOrEditor(user.id, post.ownerId, user.role);

  await prisma.post.update({ where: { id: postId }, data: { ... } });
}
```

### Anti-Patterns to Avoid
- **UI-only authorization:** The current `canEdit = isOwner || isAdmin` in `posts/[id]/page.tsx` only hides buttons. The server action must independently verify. Never trust client-derived `canEdit` flags.
- **Scattered role strings:** Do not use `if (user.role === 'editor')` throughout action files. Use the centralized `requireRole()` / `requireOwnershipOrEditor()` helpers.
- **Checking auth in middleware only:** The existing `middleware.ts` only checks authentication (is logged in). Server actions bypass middleware. Each action must independently verify authorization.
- **Silently returning null on unauthorized:** Throw an error with a clear message, not `return null`. The client needs to know the action was denied, not that it silently did nothing.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Input validation | Manual type checks with `as string` | Zod schemas | Runtime type safety; the codebase already uses `as string` coercion which skips validation |
| Permission matrix | if/else chains per action | Centralized authorization module | Single source of truth; auditable; prevents forgotten checks |
| Action middleware | Copy-paste auth boilerplate | next-safe-action (optional) or `requireAuth()` wrapper | Structural guarantee that auth runs before business logic |

**Key insight:** The authorization logic for this app is simple (2 roles, ownership-based scoping). The risk is not complexity but **forgetting to add checks**. The architecture should make missing checks structurally obvious or impossible.

## Common Pitfalls

### Pitfall 1: UI Gates Without Server Enforcement
**What goes wrong:** Hiding a "Delete" button from non-owners feels secure but any user can call `deletePost(id)` directly via form action or fetch.
**Why it happens:** The current codebase computes `canEdit` in the page component and passes it to client components, but the server actions accept any caller.
**How to avoid:** Every server action independently checks authorization. UI gates are UX convenience only.
**Warning signs:** `canEdit` prop on components without matching server-side check in the action.

### Pitfall 2: Forgetting to Check Ownership on "Read-Then-Write" Actions
**What goes wrong:** Actions like `updateSection(sectionId, content)` currently update any section without verifying the caller owns the parent post.
**Why it happens:** The action receives a `sectionId`, not a `postId`, so the ownership chain (section -> post -> owner) requires an extra lookup.
**How to avoid:** Always resolve the ownership chain. For `updateSection`, load the section's parent post and verify ownership.
**Warning signs:** Any action that takes a child entity ID (sectionId, commentId) without tracing back to the parent resource owner.

### Pitfall 3: Role Migration Breaking Existing Data
**What goes wrong:** Changing role values from `author | reviewer | admin` to `pm | editor` without migrating existing database records leaves users with stale roles that pass no authorization check.
**Why it happens:** The Prisma schema uses a String field for role, so there is no enum constraint at the DB level.
**How to avoid:** Create a migration script or seed update that maps `author` -> `pm`, `reviewer` -> `pm`, `admin` -> `editor`. Run this before deploying authorization checks.
**Warning signs:** Users locked out after deploying authorization because their role string does not match any valid value.

### Pitfall 4: The `deletePost` Action Has No Auth Check At All
**What goes wrong:** `deletePost` currently does not even check authentication -- any request can delete any post.
**Why it happens:** It was likely an oversight during initial development.
**How to avoid:** Audit every server action. `deletePost` needs both auth AND authorization (owner or editor only).
**Warning signs:** Server actions that do not call `getCurrentUserId()` or `requireAuth()` at all.

### Pitfall 5: Comment Deletion Without Author Check
**What goes wrong:** `deleteComment` can delete any comment by any user. A PM could delete an editor's feedback.
**Why it happens:** The action loads the comment only to get `postId` for `revalidatePath`, not for authorization.
**How to avoid:** Check that the caller is the comment author OR has editor role.
**Warning signs:** Delete actions that load the entity only for path revalidation.

### Pitfall 6: `removeReviewer` Has No Auth Check
**What goes wrong:** Any authenticated user can remove any reviewer from any post.
**Why it happens:** The action takes `postId` and `reviewerId` and directly deletes with no ownership or role check.
**How to avoid:** Only post owner or editor should be able to manage reviewers.
**Warning signs:** Actions that go straight to `prisma.xxx.delete()` with no intermediate checks.

## Code Examples

Verified patterns from official sources and codebase analysis:

### Full Server Action Audit (What Needs Hardening)

| File | Action | Current Auth | Current Authz | Required Authz |
|------|--------|-------------|---------------|----------------|
| posts.ts | `createPost` | userId check | None | Any authenticated user (pm or editor) |
| posts.ts | `updatePost` | userId check | None | Owner or editor |
| posts.ts | `updateSection` | None! | None | Owner or editor (via parent post) |
| posts.ts | `savePost` | userId check | None | Owner or editor |
| posts.ts | `changeStatus` | userId check | None | Owner or editor (some transitions editor-only) |
| posts.ts | `duplicatePost` | userId check | None | Any authenticated (sets new owner) |
| posts.ts | `archivePost` | userId check | None | Owner or editor |
| posts.ts | `deletePost` | **None!** | None | Owner or editor |
| comments.ts | `addComment` | userId check | None | Any authenticated user |
| comments.ts | `deleteComment` | None (loads comment for path) | None | Comment author or editor |
| reviews.ts | `assignReviewer` | userId check | None | Post owner or editor |
| reviews.ts | `removeReviewer` | **None!** | None | Post owner or editor |
| reviews.ts | `submitReview` | userId check | Checks assignment exists | Keep existing + add role check |

### Role Remapping Strategy

```typescript
// Migration: update existing users in database
// Old roles -> New roles mapping:
//   author   -> pm
//   reviewer -> pm
//   admin    -> editor

// In seed.ts, update role values:
// alice: 'admin' -> 'editor'
// bob: 'reviewer' -> 'pm'
// carol: 'author' -> 'pm'
// dave: 'reviewer' -> 'pm'

// In schema.prisma, update the comment:
// role String @default("pm") // pm | editor
```

### Authorization Check in updateSection (Ownership Chain)

```typescript
// Source: Codebase analysis -- updateSection currently has NO auth
export async function updateSection(sectionId: string, content: string) {
  const user = await requireAuth();

  // Resolve ownership chain: section -> post -> owner
  const section = await prisma.postSection.findUnique({
    where: { id: sectionId },
    select: { postId: true, post: { select: { ownerId: true } } },
  });
  if (!section) throw new Error('Section not found');

  requireOwnershipOrEditor(user.id, section.post.ownerId, user.role);

  await prisma.postSection.update({
    where: { id: sectionId },
    data: { content },
  });

  revalidatePath(`/posts/${section.postId}`);
}
```

### Data Access Layer Pattern (from Next.js Official Docs)

```typescript
// Source: https://nextjs.org/docs/app/guides/authentication
// Pattern: Centralized session verification with React cache
import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';

export const verifySession = cache(async () => {
  const cookieStore = cookies();
  const userId = cookieStore.get('cap_user_id')?.value;
  const authToken = cookieStore.get('cap_auth')?.value;

  if (authToken !== 'authenticated' || !userId) {
    redirect('/login');
  }

  return { userId };
});
```

### Visibility Scoping for AUTH-02

```typescript
// For posts list page -- PMs see only their posts, editors see all
export async function getVisiblePosts(user: AuthenticatedUser) {
  const where: Record<string, unknown> = {};

  if (user.role === 'pm') {
    // PMs only see posts they own
    // (In Phase 1+, this becomes department-scoped)
    where.ownerId = user.id;
  }
  // Editors: no filter (see all)

  return prisma.post.findMany({
    where,
    orderBy: { updatedAt: 'desc' },
    include: { owner: true },
  });
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Middleware-only auth checks | Server action + DAL authorization checks | Next.js 13+ (2023) | Middleware is for optimistic/route-level checks; real authorization must be in server actions and data access layer |
| Manual auth boilerplate in each action | next-safe-action middleware pipeline | next-safe-action v7+ (2024) | Composable, structural auth -- impossible to forget |
| String role checks scattered in code | Centralized authorization module | Industry best practice | Auditable, testable, single source of truth |
| Client-side role gating | Server-side enforcement + client UX hints | Always been the standard | UI is convenience, server is security |

**Deprecated/outdated:**
- Relying solely on Next.js middleware for authorization: The official Next.js docs explicitly state middleware should not be the sole line of defense. Server actions bypass middleware protections.

## Open Questions

1. **Should we adopt next-safe-action now or keep it simple?**
   - What we know: next-safe-action v8 is compatible with Next.js 14, adds ~15KB, provides structural auth guarantees via middleware pipeline
   - What's unclear: Whether the team prefers minimal dependencies or structural safety
   - Recommendation: Start with manual `requireAuth()` + `requireOwnershipOrEditor()` helpers (zero new deps). This can be migrated to next-safe-action later if the pattern grows unwieldy. The 12 actions in this codebase are manageable manually.

2. **Should role migration happen in this phase or Phase 1?**
   - What we know: The current roles (`author | reviewer | admin`) do not match the domain (`pm | editor`). Authorization checks depend on correct role values.
   - What's unclear: Whether role migration is considered a "data model" concern (Phase 1) or an authorization prerequisite (Phase 0).
   - Recommendation: Do role migration in Phase 0. Authorization checks cannot work without correct role values. The migration is small (update 4 seed users, update schema comment, add a data migration step).

3. **How should authorization errors surface to the client?**
   - What we know: Current actions throw plain `Error` with messages. The UI catches errors in try/catch.
   - What's unclear: Whether to use HTTP-style status codes, custom error types, or structured return objects.
   - Recommendation: Use a custom `AuthorizationError` class. Server actions can throw it, and the client can distinguish auth errors from other errors by checking `error.name === 'AuthorizationError'`. This is simpler than restructuring all return types.

## Sources

### Primary (HIGH confidence)
- **Codebase analysis** -- Direct reading of all 12 server actions, auth.ts, schema.prisma, middleware.ts, seed.ts, and page components. This is the authoritative source for current state.
- **[Next.js Official Authentication Guide](https://nextjs.org/docs/app/guides/authentication)** -- DAL pattern, server action authorization, middleware limitations. Updated 2026-02-16.

### Secondary (MEDIUM confidence)
- **[MakerKit: 5 Server Action Vulnerabilities](https://makerkit.dev/blog/tutorials/secure-nextjs-server-actions)** -- Ownership checks, input validation, closure security patterns. Verified against Next.js official docs.
- **[next-safe-action Documentation](https://next-safe-action.dev/docs/define-actions/middleware)** -- Middleware pipeline pattern for composable auth. v8 confirmed compatible with Next.js >= 14.
- **[next-safe-action npm](https://www.npmjs.com/package/next-safe-action)** -- Version 8.0.11, requires Next.js >= 14.

### Tertiary (LOW confidence)
- **[Medium: RBAC in Next.js](https://medium.com/@muhebollah.diu/building-a-scalable-role-based-access-control-rbac-system-in-next-js-b67b9ecfe5fa)** -- General RBAC patterns. Used for cross-verification only.
- **[Clerk: RBAC in Next.js 15](https://clerk.com/blog/nextjs-role-based-access-control)** -- Role-based patterns. Clerk-specific but concepts are transferable.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- the existing stack is directly inspected, no new core libraries needed
- Architecture: HIGH -- the authorization patterns are well-established (DAL, centralized authz, server-side enforcement) and verified against Next.js official docs
- Pitfalls: HIGH -- derived from direct codebase audit showing exact lines missing authorization, not theoretical risks

**Research date:** 2026-02-19
**Valid until:** 2026-03-19 (30 days -- stable domain, no fast-moving dependencies)
