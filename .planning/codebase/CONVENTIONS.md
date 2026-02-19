# Coding Conventions

**Analysis Date:** 2026-02-19

## Naming Patterns

**Files:**
- React components: PascalCase, one component per file (e.g., `PostEditor.tsx`, `StatusWidget.tsx`)
- Utilities and libraries: camelCase (e.g., `auth.ts`, `slack.ts`, `constants.ts`)
- API routes: Lowercase with hyphens in directory structure (e.g., `/api/auth/login/route.ts`)
- Pages: Lowercase directories with `page.tsx` (e.g., `/posts/page.tsx`, `/posts/[id]/page.tsx`)
- Actions: Descriptive camelCase in `actions/` subdirectory (e.g., `posts.ts`, `comments.ts`)

**Functions:**
- Server actions: camelCase, prefixed with action name (e.g., `createPost`, `updateSection`, `addComment`)
- Client component functions: camelCase event handlers prefixed with `handle` (e.g., `handleSectionChange`, `handleStatusChange`)
- Helper functions: camelCase (e.g., `sendSlackNotification`, `getCurrentUserId`)
- Type guard/predicate functions: camelCase (e.g., `isAuthenticated`)

**Variables:**
- Constants: UPPER_SNAKE_CASE (e.g., `AUTH_COOKIE`, `DEFAULT_SECTIONS`, `WEBHOOK_URL`)
- Local variables: camelCase (e.g., `postId`, `userId`, `sectionId`)
- React state: camelCase (e.g., `const [title, setTitle]`, `const [loading, setLoading]`)
- Booleans: camelCase starting with `is`, `can`, `show`, or `has` (e.g., `isAuthenticated`, `canEdit`, `showAddReviewer`)

**Types:**
- Interfaces: PascalCase ending with `Props` for component props (e.g., `PostEditorProps`, `StatusWidgetProps`)
- Type aliases: PascalCase (e.g., `PostStatus`)
- Enum-like constants: UPPER_SNAKE_CASE (e.g., `POST_STATUSES`, `CATEGORIES`)

## Code Style

**Formatting:**
- No explicit formatter configured; relies on TypeScript/Next.js defaults
- Indentation: 2 spaces (observed throughout codebase)
- Line length: No hard limit observed, but components keep lines reasonable
- Semicolons: Used consistently at statement ends

**Linting:**
- ESLint via Next.js: `npm run lint` (runs `next lint`)
- No custom .eslintrc found; uses Next.js built-in ESLint config
- Default Next.js rules appear enforced (e.g., unused imports, etc.)

## Import Organization

**Order:**
1. External dependencies (React, Next.js, third-party libraries)
2. Internal utilities and helpers (`@/lib/`)
3. Components (`@/components/`)
4. Types imported via `type` keyword
5. Server actions from `@/lib/actions/`

**Example from `src/components/PostEditor.tsx`:**
```typescript
'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { updatePost, updateSection, savePost } from '@/lib/actions/posts';
import { MarkdownPreview } from './MarkdownPreview';
```

**Path Aliases:**
- Single alias: `@/*` → `./src/*` (configured in `tsconfig.json`)
- All imports use absolute paths with `@/` prefix
- Examples: `@/lib/auth`, `@/lib/actions/posts`, `@/components/StatusWidget`

## Error Handling

**Patterns:**
- Server actions throw `Error` directly with descriptive messages (e.g., `throw new Error('Not authenticated')`)
- API routes return `NextResponse.json()` with appropriate status codes (404, 400, 500)
- Client components catch errors from server actions using try-catch or error state
- Error messages stored in component state (e.g., `const [error, setError] = useState('')`)
- Error display: Conditional rendering of error messages in UI (e.g., in `StatusWidget.tsx`)

**Pattern example from `src/components/StatusWidget.tsx`:**
```typescript
async function handleStatusChange(newStatus: PostStatus) {
  setError('');
  setLoading(true);
  try {
    await changeStatus(postId, newStatus);
  } catch (err: unknown) {
    setError(err instanceof Error ? err.message : 'Failed to change status');
  } finally {
    setLoading(false);
  }
}
```

## Logging

**Framework:** `console` (no logging library)

**Patterns:**
- `console.log()` for informational messages (e.g., Slack webhook failures in `slack.ts`)
- `console.error()` for error conditions
- Messages include context brackets: `[Slack]`, `[Auth]` for traceability
- Example from `src/lib/slack.ts`:
  ```typescript
  console.log('[Slack] No webhook configured. Message:', message.text);
  console.error('[Slack] Failed to send notification:', err);
  ```

## Comments

**When to Comment:**
- JSDoc comments for exported functions and interfaces
- Inline comments for non-obvious logic (e.g., autosave debounce explanation)
- Section comments dividing major blocks (e.g., `/* Header */`, `/* Sections */`)
- No comment clutter; code is generally self-documenting

**JSDoc/TSDoc:**
- Not extensively used in components, but interfaces are exported without JSDoc
- Type annotations are preferred over comments for documenting parameters
- Example with minimal JSDoc from `src/lib/slack.ts`:
  ```typescript
  interface SlackMessage {
    text: string;
    blocks?: unknown[];
  }
  ```

## Function Design

**Size:**
- Functions range from 8 lines (logout route) to 233 lines (posts.ts bulk operations)
- Server actions typically 10-50 lines, focused on single domain operation
- Component handlers typically 5-15 lines
- Larger files consolidate related operations (e.g., all post mutations in `posts.ts`)

**Parameters:**
- Explicit parameters for small functions (e.g., `addComment(postId, content, sectionId)`)
- Form parameters passed as `FormData` in some server actions (e.g., `createPost`)
- Configuration objects for metadata (e.g., update data in `updatePost`)
- Props extracted via destructuring in components

**Return Values:**
- Server actions return `void` (use `revalidatePath` or `redirect` instead)
- Utility functions return data or Promises as needed
- Client handlers rarely return values; side effects managed via state
- Type-safe returns with proper Promise<T> annotations

## Module Design

**Exports:**
- Named exports for components: `export function ComponentName() {}`
- Named exports for functions: `export async function functionName() {}`
- Single default export avoided; all exports are named
- Type exports use `export type` or `export interface`

**Barrel Files:**
- Not used; components imported directly from their files
- Example: `import { PostEditor } from '@/components/PostEditor'` (not from index.ts)

## Server vs Client Boundary

**Server Actions:**
- Marked with `'use server'` directive at top of file
- Located in `src/lib/actions/` directory
- Handle database mutations and external service calls
- Can throw errors directly; errors bubble to client

**Client Components:**
- Marked with `'use client'` directive at top of file
- Located in `src/components/` or page directories
- Manage local state and UI interactions
- Call server actions via async functions

**API Routes:**
- Located in `src/app/api/` with method names (`POST`, `GET`, etc.)
- Export function matching HTTP method
- Return `NextResponse` for consistency
- Type request parameter as `Request`

## Middleware

**Pattern from `middleware.ts`:**
- Matches all routes except static assets
- Checks auth cookie for protected pages
- Redirects unauthenticated users to login with redirect query param
- Uses `NextRequest` and `NextResponse` from Next.js
- Simple synchronous logic in middleware

## TypeScript Strictness

**Config from `tsconfig.json`:**
- `"strict": true` - Full strict mode enabled
- `"noEmit": true` - Type checking only, no build output
- `"isolatedModules": true` - Each file treated independently
- Type imports use explicit `import type` where appropriate (e.g., `import type { PostStatus }`)

---

*Convention analysis: 2026-02-19*
