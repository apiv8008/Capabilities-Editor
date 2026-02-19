# Architecture Patterns

**Domain:** Editorial/newsletter production workspace
**Project:** Capabilities Newsletter Editor (milestone extension)
**Researched:** 2026-02-19
**Confidence:** HIGH — based on direct codebase analysis of the existing Next.js 14 app

---

## Existing Architecture Baseline

The app currently runs a clean five-layer Next.js 14 App Router stack:

```
Browser
  └── Presentation Layer       src/components/, src/app/**/*.tsx
        └── Server Actions      src/lib/actions/{posts,reviews,comments}.ts
              └── Prisma ORM    src/lib/prisma.ts → SQLite/PostgreSQL
                    └── External Integrations   src/lib/slack.ts
                          └── Auth Layer        src/lib/auth.ts, middleware.ts
```

**What works and must be preserved:**
- Server actions as the sole mutation path (no REST API for business logic)
- `revalidatePath()` as the cache invalidation mechanism
- `prisma.$transaction()` for atomic multi-model mutations
- ActivityEvent as the immutable audit trail
- Middleware-based auth enforcement on the `(app)` route group
- Graceful degradation on external services (Slack failure doesn't block mutations)

---

## Target Architecture: Newsletter Production Workspace

### Recommended Architecture

The target system adds three structural concerns on top of the existing base:

1. **Hierarchy layer** — Edition → Department → Project (replaces flat Post list)
2. **SSO auth layer** — replaces cookie/password gate with OAuth middleware
3. **External integration layer** — Jira API joins Slack as an outbound integration

The fundamental layering does NOT change. New components slot into existing layers.

```
Browser
  └── Presentation Layer
  │     ├── EditionWorkspace    (new) edition-scoped navigation shell
  │     ├── DepartmentBoard     (new) project cards with status indicators
  │     ├── ProjectEditor       (evolved from PostEditor) section editor + inline comments
  │     ├── CommentOverlay      (new) Google Docs-style anchor comment panel
  │     ├── ApprovalPanel       (evolved from ReviewWidget) two-step PM → Editor flow
  │     ├── StatusIndicator     (new) action-required badges on project cards
  │     └── ExportPanel         (new) structured JSON/markdown export trigger
  │
  └── Server Actions
  │     ├── actions/editions.ts  (new)
  │     ├── actions/departments.ts (new)
  │     ├── actions/projects.ts  (evolved from posts.ts)
  │     ├── actions/approvals.ts (evolved from reviews.ts — two-step logic)
  │     ├── actions/comments.ts  (evolved — anchor + threading)
  │     ├── actions/export.ts    (new)
  │     └── actions/jira.ts      (new)
  │
  └── Prisma ORM (schema extended)
  │     ├── Edition              (new model)
  │     ├── Department           (new model)
  │     ├── Project              (renamed/evolved Post)
  │     ├── ProjectSection       (renamed/evolved PostSection)
  │     ├── InlineComment        (new model — anchor comments)
  │     ├── ApprovalStep         (new model — PM + Editor approval)
  │     ├── ActivityEvent        (existing — extended action types)
  │     ├── Revision             (existing)
  │     ├── User                 (existing — role extended for SSO identity)
  │     └── Template             (existing)
  │
  └── External Integrations
  │     ├── lib/slack.ts         (existing — extended event types)
  │     ├── lib/jira.ts          (new — Jira REST API client)
  │     └── lib/export.ts        (new — structured content serializer)
  │
  └── Auth Layer
        ├── lib/auth.ts          (evolved — SSO token validation)
        ├── lib/sso.ts           (new — Azure AD / Okta OAuth flow)
        └── middleware.ts        (evolved — validates SSO session token)
```

---

## Component Boundaries

| Component | Responsibility | Communicates With | Does NOT Touch |
|-----------|---------------|-------------------|----------------|
| `EditionWorkspace` (page shell) | Navigation between editions, top-level layout | `DepartmentBoard`, sidebar nav | Direct DB, server actions |
| `DepartmentBoard` | Project card grid, at-a-glance status indicators | `ProjectEditor` (link), `StatusIndicator` | `CommentOverlay`, `ApprovalPanel` |
| `ProjectEditor` | Section-by-section content editing with autosave | `actions/projects.ts`, `CommentOverlay`, `ApprovalPanel` | Edition/department structure |
| `CommentOverlay` | Highlight-anchor comment panel, threaded replies | `actions/comments.ts` | `ApprovalPanel`, export |
| `ApprovalPanel` | Two-step approval: PM accuracy → Editor final | `actions/approvals.ts` | Comment threads, Jira |
| `StatusIndicator` | Action-required badge on project card | Read-only derived from project status + approval state | Mutations |
| `ExportPanel` | Trigger structured export, show export preview | `actions/export.ts` | Comment state, approval state |
| `actions/editions.ts` | CRUD for Editions | Prisma, ActivityEvent | External services |
| `actions/departments.ts` | CRUD for Departments within editions | Prisma, ActivityEvent | External services |
| `actions/projects.ts` | CRUD for Projects (content, status transitions) | Prisma, Slack, ActivityEvent | Jira, export |
| `actions/approvals.ts` | Two-step approval state machine | Prisma, Slack, ActivityEvent | Jira, export |
| `actions/comments.ts` | Inline anchor + thread comment mutations | Prisma, Slack (review-mode only) | Jira, export |
| `actions/jira.ts` | Fetch Jira epic data, return structured fields | `lib/jira.ts` client, Prisma (write imported fields) | Slack, approvals |
| `actions/export.ts` | Serialize approved projects into JSON/markdown | Prisma (read-only queries) | All mutation actions |
| `lib/jira.ts` | Jira REST API client | Jira Cloud API | Prisma directly |
| `lib/sso.ts` | OAuth 2.0 PKCE flow, token exchange | Azure AD / Okta endpoints | Prisma directly |
| `middleware.ts` | Request-level auth enforcement | `lib/auth.ts` session validator | Business logic |

**Isolation rule:** UI components never call Prisma directly. Server actions never render JSX. External service clients (`lib/jira.ts`, `lib/sso.ts`) contain only API communication — no business logic.

---

## Data Model Extensions

### New Models

```prisma
model Edition {
  id          String       @id @default(cuid())
  name        String       // "Q1 2026 Capabilities Newsletter"
  slug        String       @unique
  status      String       @default("draft") // draft | in_progress | finalized
  publishDate DateTime?
  departments Department[]
  createdAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt
}

model Department {
  id        String    @id @default(cuid())
  name      String    // "Engineering", "Product", "Design"
  slug      String
  editionId String
  edition   Edition   @relation(fields: [editionId], references: [id], onDelete: Cascade)
  projects  Project[] // renamed from Post
  sortOrder Int       @default(0)
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt

  @@unique([editionId, slug])
}

// Post → Project rename with additions
model Project {
  id           String    @id @default(cuid())
  departmentId String
  department   Department @relation(fields: [departmentId], references: [id])
  // ... existing Post fields preserved ...
  jiraEpicKey  String?   // linked Jira epic identifier
  jiraImportedAt DateTime? // when Jira data was last imported
  approvalSteps ApprovalStep[]
  inlineComments InlineComment[]
  // existing relations: sections, comments, activity, revisions, template
}

model ApprovalStep {
  id          String    @id @default(cuid())
  projectId   String
  project     Project   @relation(fields: [projectId], references: [id], onDelete: Cascade)
  role        String    // "pm_accuracy" | "editor_final"
  status      String    @default("pending") // pending | approved | changes_requested
  approverId  String?
  approver    User?     @relation(fields: [approverId], references: [id])
  comment     String?
  decidedAt   DateTime?
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  @@unique([projectId, role])
}

model InlineComment {
  id          String    @id @default(cuid())
  projectId   String
  project     Project   @relation(fields: [projectId], references: [id], onDelete: Cascade)
  sectionId   String?   // null = project-level, set = section-level
  anchorStart Int       // character offset in section content
  anchorEnd   Int       // character offset end
  anchorText  String    // snapshotted text at time of comment
  authorId    String
  author      User      @relation(fields: [authorId], references: [id])
  content     String
  resolved    Boolean   @default(false)
  resolvedBy  String?
  resolvedAt  DateTime?
  replies     InlineCommentReply[]
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
}

model InlineCommentReply {
  id        String        @id @default(cuid())
  commentId String
  comment   InlineComment @relation(fields: [commentId], references: [id], onDelete: Cascade)
  authorId  String
  author    User          @relation(fields: [authorId], references: [id])
  content   String
  createdAt DateTime      @default(now())
}
```

### SSO User Extension

The existing `User` model gains an `ssoId` field (the Azure AD / Okta subject identifier) and `ssoProvider` string. The existing `role` field is preserved and populated from SSO group claims.

```prisma
// Additions to existing User model
ssoId       String?  @unique  // external identity provider subject ID
ssoProvider String?           // "azure_ad" | "okta"
```

---

## Data Flow

### Edition → Department → Project Hierarchy Flow

```
Editor creates Edition
  → editions.ts: createEdition() → Edition record
  → Editor adds Departments to Edition
      → departments.ts: createDepartment() → Department record (editionId FK)
  → PM or Editor creates Project under Department
      → projects.ts: createProject(departmentId) → Project record (departmentId FK)
  → DepartmentBoard queries: prisma.department.findMany({ where: { editionId }, include: { projects: { include: { approvalSteps, inlineComments } } } })
```

### Google Docs-Style Inline Comment Flow

```
User selects text in ProjectEditor
  → Client captures selection (anchorStart, anchorEnd, anchorText, sectionId)
  → CommentOverlay receives selection event (React state passed via prop/context)
  → User types comment → submits
  → comments.ts: createInlineComment(projectId, sectionId, anchorStart, anchorEnd, anchorText, content)
      → InlineComment record created
      → ActivityEvent("inline_comment_added") created
      → If project in review: Slack notification
      → revalidatePath(/editions/[id]/projects/[id])
  → ProjectEditor re-renders: highlights anchored text ranges
  → CommentOverlay panel shows thread anchored to that range
```

**Key constraint:** Character offsets are recorded at creation time using `anchorText` snapshot. If section content changes significantly, comments are marked "possibly stale" (anchorText no longer found in content). Offsets are NOT re-computed on every edit — that path leads to real-time co-editing complexity which is out of scope.

### Two-Step Approval Flow

```
Project moves to "in_review" status
  → approvals.ts: initializeApprovalSteps(projectId)
      → Creates ApprovalStep(role="pm_accuracy", status="pending")
      → Creates ApprovalStep(role="editor_final", status="pending")
      → ActivityEvent("review_initiated")
      → Slack notification to assigned PM

PM reviews content
  → approvals.ts: submitApprovalStep(projectId, role="pm_accuracy", decision, comment)
      → ApprovalStep(pm_accuracy).status = "approved" | "changes_requested"
      → If changes_requested: project.status → "draft" (resets editor step too)
      → If approved: editor step unlocked
      → ActivityEvent("pm_approved" | "pm_requested_changes")
      → Slack to Editor

Editor does final approval
  → approvals.ts: submitApprovalStep(projectId, role="editor_final", decision, comment)
      → ApprovalStep(editor_final).status = "approved"
      → Project.status → "approved"
      → ActivityEvent("editor_approved")
      → Slack notification
```

**State machine constraint:** Editor step is only actionable when PM step = "approved". This is enforced server-side in `submitApprovalStep()` — not just in the UI.

### SSO Authentication Flow

```
User visits /app route (any protected page)
  → middleware.ts checks sso_session cookie
  → If missing/expired → redirect to /login?redirect={url}
  → /login → lib/sso.ts: initiateOAuthFlow()
      → Redirect to Azure AD / Okta authorization URL (PKCE)
  → User authenticates with SSO provider
  → Provider redirects to /api/auth/callback?code=...&state=...
  → api/auth/callback/route.ts:
      → lib/sso.ts: exchangeCodeForToken(code)
      → lib/sso.ts: fetchUserProfile(accessToken)
      → Find or create User record by ssoId (upsert)
      → Populate role from SSO group claims
      → Set signed session cookie (sso_session)
      → Redirect to original URL
  → middleware.ts validates session on subsequent requests
```

**Migration note:** During SSO rollout, existing cookie auth (`cap_auth`, `cap_user_id`) can coexist with SSO sessions behind a feature flag. Middleware checks either. Remove old auth path once all users migrated.

### Jira Integration Flow (Link-Based Import)

```
PM pastes Jira epic URL into ProjectEditor
  → Client extracts epic key from URL (regex: /([A-Z]+-\d+)/)
  → actions/jira.ts: importJiraEpic(projectId, epicKey)
      → lib/jira.ts: fetchEpic(epicKey) → Jira REST API (JIRA_API_URL, JIRA_API_TOKEN)
      → lib/jira.ts: fetchLinkedTasks(epicKey)
      → Map Jira fields → Project fields (title, summary, target dates, linked tasks)
      → prisma.project.update({ jiraEpicKey, jiraImportedAt, + field updates })
      → ActivityEvent("jira_imported")
      → revalidatePath()
  → ProjectEditor shows imported fields (pre-filled, editable)
```

**Isolation:** `lib/jira.ts` contains only HTTP communication with Jira. Field mapping logic lives in `actions/jira.ts`. No Jira types leak into components.

### Structured Export Flow

```
Editor triggers export on finalized Edition
  → ExportPanel → actions/export.ts: exportEdition(editionId)
  → Query: Edition + Departments + approved Projects + Sections
  → lib/export.ts: serializeEdition(editionData)
      → Build structured JSON: { edition, departments: [{ name, projects: [{ title, sections, metadata }] }] }
      → Build markdown: department headers → project sections
  → Return serialized content to ExportPanel
  → ExportPanel: display preview, offer download (JSON blob, markdown blob)
```

**Read-only:** Export actions only read, never write. No revalidation needed.

---

## Status + Action Indicator System

The `StatusIndicator` on project cards derives its state from a combination of fields — it is a computed property, not a stored field:

```typescript
type ActionRequired =
  | 'pm_action'       // PM step pending + project in_review
  | 'editor_action'   // Editor step pending + PM approved
  | 'awaiting_info'   // Editor has requested info from PM (comment thread open)
  | 'ready_to_export' // Editor approved, not yet exported
  | 'none'

function deriveActionIndicator(project: ProjectWithApprovals): ActionRequired {
  if (project.status === 'in_review') {
    const pmStep = project.approvalSteps.find(s => s.role === 'pm_accuracy');
    const editorStep = project.approvalSteps.find(s => s.role === 'editor_final');
    if (pmStep?.status === 'pending') return 'pm_action';
    if (pmStep?.status === 'approved' && editorStep?.status === 'pending') return 'editor_action';
  }
  if (project.status === 'approved' && !project.exportedAt) return 'ready_to_export';
  const openInfoRequests = project.inlineComments.filter(c => !c.resolved && c.isInfoRequest);
  if (openInfoRequests.length > 0) return 'awaiting_info';
  return 'none';
}
```

This computation happens in the server component that renders `DepartmentBoard`, so no client-side derive logic is needed. The server fetches the project with includes and passes the computed indicator to the card component as a prop.

---

## Patterns to Follow

### Pattern 1: Hierarchy-Scoped Server Actions

All new server actions accept the top-level scope identifier to enable authorization checks. For edition-scoped actions, always verify the current user has access to that edition.

```typescript
// actions/projects.ts
export async function createProject(departmentId: string, data: ProjectData) {
  const userId = await getCurrentUserId();
  if (!userId) throw new Error('Not authenticated');

  // Verify department belongs to an edition the user can access
  const department = await prisma.department.findUnique({
    where: { id: departmentId },
    include: { edition: true }
  });
  if (!department) throw new Error('Department not found');
  // Role check: only Editor role creates projects, or PM for their department
  // (Role enforcement to be implemented per authorization design)

  const project = await prisma.$transaction([
    prisma.project.create({ data: { ...data, departmentId, ownerId: userId } }),
    prisma.activityEvent.create({ data: { action: 'created', userId, /* projectId after create */ } })
  ]);

  revalidatePath(`/editions/${department.edition.id}`);
}
```

### Pattern 2: Inline Comment Anchor Resolution

When rendering sections, the client component resolves anchor positions against current content and applies highlight spans. Unresolvable anchors (content changed) render with a "stale" indicator.

```typescript
// Client component — ProjectEditor.tsx
function resolveAnchors(content: string, comments: InlineComment[]) {
  return comments.map(comment => {
    const found = content.indexOf(comment.anchorText);
    return {
      ...comment,
      resolved: comment.resolved,
      currentStart: found >= 0 ? found : null,
      isStale: found < 0,
    };
  });
}
```

### Pattern 3: Two-Step Approval Gate

The editor approval step is gated server-side, not just in the UI. Always validate the prerequisite step before allowing the next step to proceed.

```typescript
// actions/approvals.ts
export async function submitApprovalStep(
  projectId: string,
  role: 'pm_accuracy' | 'editor_final',
  decision: 'approved' | 'changes_requested',
  comment?: string
) {
  const userId = await getCurrentUserId();
  if (!userId) throw new Error('Not authenticated');

  if (role === 'editor_final') {
    const pmStep = await prisma.approvalStep.findUnique({
      where: { projectId_role: { projectId, role: 'pm_accuracy' } }
    });
    if (pmStep?.status !== 'approved') {
      throw new Error('PM accuracy approval must be completed first');
    }
  }

  await prisma.$transaction([
    prisma.approvalStep.update({
      where: { projectId_role: { projectId, role } },
      data: { status: decision, approverId: userId, decidedAt: new Date(), comment }
    }),
    prisma.activityEvent.create({
      data: { projectId, userId, action: `${role}_${decision}`, details: comment }
    }),
    // If changes requested, reset project to draft
    ...(decision === 'changes_requested' ? [
      prisma.project.update({ where: { id: projectId }, data: { status: 'draft' } })
    ] : [])
  ]);
}
```

### Pattern 4: SSO Middleware Extension

The existing `middleware.ts` pattern is preserved. The cookie name and validation logic change, but the structural pattern (check cookie → redirect if missing) stays identical.

```typescript
// middleware.ts (evolved)
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPublicPath = pathname.startsWith('/login') ||
    pathname.startsWith('/api/auth') ||
    pathname.startsWith('/_next');

  if (!isPublicPath) {
    const sessionToken = request.cookies.get('sso_session')?.value;
    const isValid = sessionToken ? await validateSSOSession(sessionToken) : false;
    if (!isValid) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }
  return NextResponse.next();
}
```

---

## Anti-Patterns to Avoid

### Anti-Pattern 1: Hierarchical Cascade Queries in Components

**What:** Loading Edition → Department → Projects → Sections all in one massive include chain inside a page component.

**Why bad:** Creates a single enormous query that blocks the page render. Slow for editors managing many projects. Sections rarely needed at the board view.

**Instead:** Two-level fetching. Board view: editions + departments + project summaries (no sections). Project detail: single project with sections + comments.

```typescript
// Board view - no sections included
const departments = await prisma.department.findMany({
  where: { editionId },
  include: {
    projects: {
      include: { approvalSteps: true, inlineComments: { where: { resolved: false } } }
    }
  }
});

// Project detail - full content
const project = await prisma.project.findUnique({
  where: { id: projectId },
  include: { sections: true, inlineComments: { include: { replies: true, author: true } } }
});
```

### Anti-Pattern 2: Storing Computed Approval State on Project

**What:** Adding a `approvalState` or `currentApprover` field to the Project model that mirrors the ApprovalStep state.

**Why bad:** Creates two sources of truth. They inevitably drift. The ApprovalStep table already IS the approval state.

**Instead:** Always derive approval state from `ApprovalStep` records. Compute the action indicator in the server component.

### Anti-Pattern 3: Inline Comment Drift via Live Offset Tracking

**What:** Recalculating character offsets on every keystroke in the editor to keep comment anchors live as content changes.

**Why bad:** This is the hard part of Google Docs — requires operational transformation or CRDT. Out of scope. Would require real-time infrastructure.

**Instead:** Snapshot `anchorText` at creation time. On render, search for `anchorText` in current content. If found, re-anchor at new position. If not found, mark stale. This covers 90% of cases (most comments are written when content is fairly stable) without the complexity.

### Anti-Pattern 4: Jira Polling in Server Actions

**What:** Having a server action that polls Jira on every page load to check for updates.

**Why bad:** Jira API has rate limits. Makes page load dependent on external latency. Silent failures degrade UX.

**Instead:** Jira import is explicit (user-triggered) and cached. Store `jiraImportedAt` on the project. Show "last imported: X" in UI. Provide a "re-import" button. The bot scanner (future) runs as a background job, not in-request.

### Anti-Pattern 5: SSO in Middleware Without Token Validation Cache

**What:** Calling the SSO provider's token introspection endpoint on every request in middleware.

**Why bad:** Middleware runs on every request. SSO introspection adds 100-300ms latency. Degrades every page.

**Instead:** Validate the session token locally (if using signed JWTs from the SSO provider) or maintain a short-lived server-side session cache. Most SSO tokens are self-contained JWTs that can be validated with the provider's public key without a network call.

---

## Suggested Build Order (Phase Dependencies)

The architecture has clear dependency chains that dictate build order:

```
Phase 1: Data Model Foundation
  Edition + Department + Project hierarchy models
  ↓ (everything else depends on the hierarchy)

Phase 2: SSO Authentication
  lib/sso.ts + evolved middleware + api/auth/callback
  ↓ (all user-facing features need real user identities for role checks)

Phase 3: Edition/Department UI + Project Board
  EditionWorkspace + DepartmentBoard + StatusIndicator
  ↓ (navigation shell before editing features)

Phase 4: Enhanced Project Editor + Inline Comments
  CommentOverlay + InlineComment model + evolved actions/comments.ts
  ↓ (editor foundation before approval workflow that depends on it)

Phase 5: Two-Step Approval Workflow
  ApprovalStep model + actions/approvals.ts + ApprovalPanel
  ↓ (approval needs stable editor + comments)

Phase 6: Jira Integration
  lib/jira.ts + actions/jira.ts + import UI in ProjectEditor
  ↓ (depends on stable project model; can be parallelized after Phase 4)

Phase 7: Structured Export
  lib/export.ts + actions/export.ts + ExportPanel
  (depends on stable approved project structure; last because it reads all prior data)
```

**Parallelization opportunity:** Jira integration (Phase 6) and Export (Phase 7) have no dependency on each other and can be developed simultaneously after Phase 5 stabilizes the project model.

---

## Scalability Considerations

| Concern | At current scale (3-5 depts, 5-10 projects/edition) | At 10x scale (50 projects/edition) | Mitigation |
|---------|------------------------------------------------------|-------------------------------------|------------|
| DepartmentBoard query | Fine — single query with includes | Slow — too much data per request | Paginate projects per department |
| InlineComment anchoring | Fine — few comments per section | Slow — many highlights on render | Virtualize comment list, lazy load resolved |
| ActivityEvent feed | Fine — take: 20 limit in place | Fine — limit already enforced | Ensure index on (projectId, createdAt) |
| Jira API calls | Fine — user-triggered | Rate limit risk | Cache results with TTL, debounce re-imports |
| SSO token validation | Fine — JWT local validation | Fine — scales with CPU | Avoid network calls in middleware |
| Revision table growth | Already unbounded | Worse | Add retention policy (keep last 20 per project) |

---

## Route Structure (New Pages)

```
/editions                           → Edition list (Editor view)
/editions/new                       → Create edition
/editions/[editionId]               → DepartmentBoard (main workspace)
/editions/[editionId]/departments/[deptId]  → Department detail (filtered project list)
/editions/[editionId]/projects/[projectId] → ProjectEditor (evolved from /posts/[id])
/editions/[editionId]/projects/[projectId]/revisions → Revision history
/editions/[editionId]/export        → Export panel
/api/auth/callback                  → SSO OAuth callback handler (new)
/api/jira/import                    → Jira import trigger (or via server action)
```

**Migration:** Existing `/posts/[id]` routes can redirect to new `/editions/.../projects/[id]` during transition. Projects that existed before editions are assigned to a "Legacy" edition during migration.

---

## Cross-Cutting Concerns (Evolved)

**Authorization Model:**
- Current: Any authenticated user can mutate any post (known gap in CONCERNS.md)
- Target: Role-based + department-scoped. Editors access all. PMs access their department's projects only. Server actions verify scope before mutating.
- Implementation: `getProjectWithAuth(projectId, userId)` helper that fetches project, checks user's department membership or Editor role. Used at top of every project mutation action.

**Notification Strategy:**
- Slack remains the notification channel, extended with new event types: `inline_comment_added`, `pm_approved`, `editor_approved`, `pm_requested_changes`, `jira_imported`
- Future: Email notifications for SSO users (pull email from SSO token, use SendGrid/similar) — but this is outside current scope

**Session and Identity:**
- SSO token stored as signed session cookie (short-lived, 8 hours)
- User role synced from SSO group claims on each login (not cached in DB indefinitely)
- `getCurrentUser()` and `getCurrentUserId()` helpers evolve to read from new session format but keep the same interface so server actions don't need changes

---

## Sources

- Direct codebase analysis: `.planning/codebase/ARCHITECTURE.md` (HIGH confidence — current system)
- Direct codebase analysis: `.planning/codebase/STRUCTURE.md` (HIGH confidence — file layout)
- Direct codebase analysis: `.planning/codebase/INTEGRATIONS.md` (HIGH confidence — integrations + schema)
- Direct codebase analysis: `.planning/codebase/CONCERNS.md` (HIGH confidence — known gaps)
- Direct codebase analysis: `.planning/PROJECT.md` (HIGH confidence — target requirements)
- Next.js 14 App Router patterns: established from existing codebase conventions (HIGH confidence)
- SSO OAuth PKCE flow: standard OAuth 2.0 pattern for public clients (HIGH confidence)
- Inline comment anchor strategy: derived from constraint that real-time co-editing is out of scope (MEDIUM confidence — implementation details need validation in phase research)

---

*Architecture research: 2026-02-19*
