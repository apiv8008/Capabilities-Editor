# Testing Patterns

**Analysis Date:** 2026-02-19

## Test Framework

**Runner:**
- Not detected - No test runner configured (Jest, Vitest, etc. not present)
- No test files exist in codebase (no `*.test.*` or `*.spec.*` files)
- `package.json` contains no testing script (only `lint` script defined)

**Assertion Library:**
- Not applicable - No testing framework installed

**Run Commands:**
```bash
npm run lint              # Run ESLint (only testing-related command available)
npm run dev              # Start development server (for manual testing)
npm run build            # Verify build works
```

## Test File Organization

**Current State:**
- Zero test files in `src/` directory
- Testing capability not implemented
- Code is structured to enable testing if added, but no tests exist yet

**Recommended Pattern:**
- Co-locate tests with source files using `.test.tsx` or `.spec.tsx` suffix
- Place test files in same directory as source file:
  ```
  src/components/PostEditor.tsx
  src/components/PostEditor.test.tsx

  src/lib/actions/posts.ts
  src/lib/actions/posts.test.ts

  src/lib/auth.ts
  src/lib/auth.test.ts
  ```

## Test Structure

**No existing tests to analyze.**

### Recommended Structure (if tests were added):

For a server action like `createPost` in `src/lib/actions/posts.ts`:

```typescript
import { createPost } from '@/lib/actions/posts';
import { prisma } from '@/lib/prisma';
import * as auth from '@/lib/auth';

describe('Posts Actions', () => {
  beforeEach(() => {
    // Setup: reset mocks, database state
  });

  describe('createPost', () => {
    it('should create post with default sections when no template provided', async () => {
      // Test implementation
    });

    it('should throw error if not authenticated', async () => {
      // Test implementation
    });
  });
});
```

## Mocking

**Framework:** Not configured - No mocking library present

**What Would Need Mocking:**
- Prisma database calls (if using `jest.mock('@/lib/prisma')`)
- External services: Slack notifications (if using `jest.mock('@/lib/slack')`)
- Next.js functions: `revalidatePath`, `redirect`, `cookies()` (if using `jest.mock('next/cache')`)
- File system operations (if testing seed scripts)

**What Should NOT Mock:**
- Core business logic in server actions (test actual logic)
- Data validation (test real validation)
- Auth flow conditions (test actual auth checks, not bypassing them)
- Component rendering (test real component behavior when possible)

## Fixtures and Factories

**Not implemented.**

**Recommended location:** `src/lib/test-utils/` or `prisma/test/fixtures/`

**Pattern for test data:**
```typescript
// src/lib/test-utils/fixtures.ts
export const createMockUser = (overrides = {}) => ({
  id: 'test-user-1',
  name: 'Test User',
  email: 'test@example.com',
  ...overrides,
});

export const createMockPost = (overrides = {}) => ({
  id: 'test-post-1',
  title: 'Test Post',
  status: 'draft',
  ownerId: 'test-user-1',
  ...overrides,
});
```

## Coverage

**Requirements:** No coverage configuration or targets enforced

**Note:** With zero tests present, coverage is 0%. If testing is implemented, consider:
- Minimum 80% coverage for critical paths (auth, post mutations, reviews)
- Full coverage for business logic in `src/lib/actions/`
- Component coverage for user interactions (click handlers, form submissions)

## Test Types

**Unit Tests (recommended if implementing):**
- Scope: Individual functions (server actions, utilities, components)
- Approach: Mock external dependencies (Prisma, Slack, Next.js cache)
- Examples: `createPost()`, `isAuthenticated()`, `updateSection()`

**Integration Tests (recommended if implementing):**
- Scope: Multiple functions working together (e.g., post creation triggering Slack notification and activity logging)
- Approach: Use test database (Prisma in-memory or transaction rollback)
- Examples: Complete review workflow, activity tracking alongside mutations

**E2E Tests (recommended if implementing):**
- Framework: Not currently set up - Could use Playwright or Cypress
- Scope: Full user workflows (login, create post, submit review, view activity)
- Examples: User login → create post → assign reviewer → submit review → check Slack notification

## Testing Considerations

### Server Actions Testing

Server actions in `src/lib/actions/` would need:
1. Mock `getCurrentUserId()` to simulate authenticated user
2. Mock `prisma` for database calls
3. Mock Slack notifications
4. Mock `revalidatePath()` and `redirect()` (Next.js cache functions)

**Example pattern for testing `changeStatus` from `src/lib/actions/posts.ts`:**
```typescript
describe('changeStatus', () => {
  it('should throw error if all reviewers not approved for approved status', async () => {
    // Mock: post with reviewers having mixed statuses
    // Call: changeStatus(postId, 'approved')
    // Assert: Error thrown with message about reviewer approval
  });

  it('should create activity event and send Slack notification on status change', async () => {
    // Mock: post exists with approved status from all reviewers
    // Call: changeStatus(postId, 'approved')
    // Assert: prisma.activityEvent.create called
    // Assert: postApprovedMessage called
  });
});
```

### Component Testing

React components in `src/components/` would need:
1. Mock server actions they call
2. Mock Next.js functions (if any)
3. Test state changes and conditional rendering
4. Test event handlers

**Example pattern for testing `PostEditor` from `src/components/PostEditor.tsx`:**
```typescript
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { PostEditor } from '@/components/PostEditor';
import * as postsActions from '@/lib/actions/posts';

describe('PostEditor', () => {
  it('should call updateSection on autosave after 2 seconds', async () => {
    const mockUpdateSection = jest.spyOn(postsActions, 'updateSection');

    const { getByPlaceholderText } = render(
      <PostEditor
        post={{ id: 'p1', title: 'Test', summary: '', status: 'draft' }}
        sections={[{ id: 's1', heading: 'Intro', content: '', sortOrder: 0 }]}
        canEdit={true}
      />
    );

    const textarea = getByPlaceholderText(/Write markdown/);
    fireEvent.change(textarea, { target: { value: 'New content' } });

    await waitFor(() => {
      expect(mockUpdateSection).toHaveBeenCalledWith('s1', 'New content');
    }, { timeout: 3000 });
  });
});
```

### API Route Testing

API routes in `src/app/api/` would need:
1. Create mock Request objects
2. Mock Prisma queries
3. Verify response status and JSON body
4. Test cookie operations

**Example pattern for testing auth login route from `src/app/api/auth/login/route.ts`:**
```typescript
import { POST } from '@/app/api/auth/login/route';

describe('POST /api/auth/login', () => {
  it('should return 404 if user not found', async () => {
    const request = new Request('http://localhost/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ userId: 'nonexistent' }),
    });

    const response = await POST(request);

    expect(response.status).toBe(404);
    const json = await response.json();
    expect(json.error).toBe('User not found');
  });

  it('should set authentication cookies on successful login', async () => {
    const request = new Request('http://localhost/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ userId: 'valid-user-id' }),
    });

    const response = await POST(request);

    expect(response.status).toBe(200);
    expect(response.cookies.get('cap_auth')?.value).toBe('authenticated');
    expect(response.cookies.get('cap_user_id')?.value).toBe('valid-user-id');
  });
});
```

## Critical Areas for Testing (if implementing)

**High Priority (auth, mutations, workflows):**
- `src/lib/auth.ts` - All auth functions (`isAuthenticated`, `getCurrentUser`, `getCurrentUserId`)
- `src/lib/actions/posts.ts` - All mutations (`createPost`, `updatePost`, `changeStatus`, `deletePost`)
- `src/lib/actions/reviews.ts` - Review workflow (`assignReviewer`, `submitReview`)
- `src/lib/actions/comments.ts` - Comment operations
- `src/app/api/auth/login/route.ts` - Authentication endpoint

**Medium Priority (UI, interactions):**
- `src/components/PostEditor.tsx` - Autosave, section editing
- `src/components/CommentSection.tsx` - Comment form submission
- `src/components/ReviewWidget.tsx` - Review status changes
- `src/components/StatusWidget.tsx` - Status transitions

**Lower Priority (display, utilities):**
- `src/lib/slack.ts` - Notification formatting
- `src/components/MarkdownPreview.tsx` - Markdown rendering
- `src/lib/constants.ts` - Constants and mappings (mostly data)

---

*Testing analysis: 2026-02-19*
