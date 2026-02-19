# Phase 1: Data Model Foundation - Research

**Researched:** 2026-02-19
**Domain:** Prisma schema design, model migration, SQLite/PostgreSQL dual-provider compatibility
**Confidence:** HIGH

## Summary

This phase restructures the database from a flat Post-centric model into a hierarchical Edition > Department > Project structure, renames existing models (Post -> Project, PostSection -> ProjectSection), scaffolds future-phase models (ApprovalStep, InlineComment, InlineCommentReply), and introduces newsletter-specific status labels. The existing codebase has 8 Prisma models (User, Post, PostSection, Comment, ReviewAssignment, ActivityEvent, Revision, Template) with 43 direct Prisma client calls across 8 files, 47 `/posts` URL references across 15 files, and 16 PostStatus type references across 5 files. All of this must be updated consistently.

The primary technical constraint is dual-database compatibility: SQLite (dev) and PostgreSQL (prod). Prisma 5.22 does not support a dynamic provider array -- the `provider` field in `datasource` is a single string, not configurable from env. The current schema uses `provider = "sqlite"` and will need to be changed to `provider = "postgresql"` for production. However, the feature overlap between SQLite and PostgreSQL in Prisma is large enough that a single schema works if you avoid PostgreSQL-only features: native enums (at the database level), scalar arrays (`Int[]`, `String[]`), and multi-schema (`@@schema`). The existing codebase already follows this pattern -- using String for role and status fields, not Prisma enums. This project uses `prisma db push` (not `prisma migrate`) for schema synchronization, which simplifies the rename strategy: push the new schema, re-seed, and the dev database is ready.

**Primary recommendation:** Use `prisma db push --force-reset` with an updated seed script for the development workflow. Keep all status fields as Strings (consistent with Phase 0's role field decision). Use `@@map` on renamed models to preserve database table names while updating Prisma Client API names, OR rename tables fully and accept the `db push --force-reset` on dev. For production migration (PostgreSQL), generate a proper migration with `prisma migrate dev --create-only` and manually edit the SQL to use ALTER TABLE RENAME instead of DROP/CREATE.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Status lifecycle
- **Edition statuses:** draft -> in_progress -> review -> published (four stages with a review gate before publishing)
- **Project statuses:** Linear-style kanban flow: draft -> waiting_for_info -> pm_review -> editor_review -> approved -> published
- **Transitions:** Free movement -- anyone can set any status. Statuses are informational labels, not enforced gates. Phase 5 will layer approval enforcement on top.

#### Project content shape
- Freeform content stored separately (possibly as a "notes" field or similar) -- not shoehorned into sections
- **Section types for newsletter:** title, short_summary_intro, whats_new, impact, team_member_quotes, team_members -- these may change in the future, so design for flexibility
- **No content length limits** -- the editor controls length editorially, not technically
- **No limits on content** -- sections can be as long as needed

#### Department-user assignment
- **One PM per department** per edition -- clean ownership model
- **Collaboration is informal** -- colleagues help by just logging in, no formal collaborator role tracked in data model
- **One department per PM** -- a PM is assigned to exactly one department in an edition
- **Editor creates departments** -- only editors set up the edition structure and assign PMs

#### Future-proof models
- **Full fields now** for ApprovalStep, InlineComment, InlineCommentReply -- define all known fields (content, anchorText, resolved, stepType, etc.) so later phases just wire up logic
- **Migrate existing models** -- rename Post -> Project, PostSection -> ProjectSection, etc. and adapt all references in this phase. Don't keep parallel model sets.

### Claude's Discretion

#### Content
- How to model freeform content (notes field, single "body" section, or separate field) -- pick what integrates cleanest with the section system
- Whether to include revision history for projects in Phase 1 -- decide based on schema complexity vs. rework cost
- How approval status interacts with the status field -- design so Phase 5 can programmatically drive status without breaking manual setting

#### Technical
- String vs Prisma enum for status fields -- pick whatever is most deployable and workable (consider SQLite compatibility, consistency with Phase 0 String-based role field)
- Activity tracking for Project mutations -- decide based on coupling; if it's easy to wire up now, do it; if it requires UI work, defer
- Exact field definitions for ApprovalStep, InlineComment, InlineCommentReply -- based on Phase 4-5 requirements

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| EDIT-01 | Editor can create a newsletter edition (e.g., "Q1 2026 Capabilities") | Edition model with name, status, description, createdAt/updatedAt fields. See Architecture Patterns: Edition Model. |
| EDIT-02 | Editor can view all editions with progress summary | Edition model with Department and Project relations enables aggregate queries. Progress computed from project statuses. |
| EDIT-03 | Edition has a status lifecycle (draft -> in progress -> published) | Edition.status String field with four locked values: draft, in_progress, review, published. See Discretion Recommendations: Status Fields. |
| DEPT-01 | Editor can create departments within an edition | Department model with editionId FK, name, sortOrder. See Architecture Patterns: Department Model. |
| DEPT-02 | PMs are assigned to departments and see only their department's projects | Department.pmId FK to User. One PM per department per edition enforced by application logic. See Architecture Patterns: Department-User Assignment. |
| DEPT-03 | Editor can view all departments and their project status at a glance | Department -> Project relation with status aggregation. Existing query patterns in codebase support this. |
| PROJ-01 | Editor or PM can create a project within a department | Project model with departmentId FK. createProject server action. See Architecture Patterns: Project Model. |
| PROJ-02 | Project can start as a freeform rough summary before being structured | Project.roughNotes String field for freeform content, separate from structured sections. See Discretion Recommendations: Freeform Content. |
| PROJ-05 | Project content can be progressively structured into sections when ready | ProjectSection model (renamed from PostSection) with flexible sectionType String field. See Architecture Patterns: Section Type Flexibility. |
| PROJ-06 | Newsletter-specific status labels replace generic ones | Project.status String field with locked values: draft, waiting_for_info, pm_review, editor_review, approved, published. Constants updated. See Discretion Recommendations: Status Fields. |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Prisma | ^5.22.0 | ORM, schema definition, migrations | Already in use; all data model changes go through schema.prisma |
| @prisma/client | ^5.22.0 | Runtime database client | Already in use; all server actions and pages use it |
| Next.js | ^14.2.0 | App framework with server actions | Already in use; server actions will be updated for new models |
| TypeScript | ^5.5.0 | Type safety for model types | Already in use; new model types auto-generated by Prisma |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| tsx | ^4.16.0 | TypeScript executor for seed scripts | Already in use; seed script will be rewritten for new hierarchy |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| prisma db push | prisma migrate | Migrate generates SQL files for version control but requires more careful handling of renames; db push is simpler for dev reset-and-reseed workflow |
| String status fields | Prisma enum | Prisma enforces enums at ORM level even for SQLite, but Strings are more flexible for future changes and consistent with Phase 0 role field decision |
| @@map (rename API, keep table names) | Full table rename via db push | @@map avoids data loss in production; full rename is cleaner but requires db push --force-reset or manual migration SQL |

**Installation:**
No new dependencies required. All changes are schema and application code.

## Architecture Patterns

### Current Model Structure (Before)
```
User
  |-- Post (ownerId)
        |-- PostSection (postId)
        |-- Comment (postId, sectionId?)
        |-- ReviewAssignment (postId, reviewerId)
        |-- ActivityEvent (postId, userId)
        |-- Revision (postId)
Template (standalone)
```

### Target Model Structure (After)
```
User
  |
Edition
  |-- Department (editionId, pmId -> User)
        |-- Project (departmentId, ownerId -> User)  [renamed from Post]
              |-- ProjectSection (projectId)  [renamed from PostSection]
              |-- Comment (projectId, sectionId?)  [adapted]
              |-- ReviewAssignment (projectId, reviewerId)  [adapted]
              |-- ActivityEvent (projectId, userId)  [adapted]
              |-- Revision (projectId)  [adapted]
              |-- ApprovalStep (projectId, userId)  [NEW - scaffolded]
              |-- InlineComment (projectId, authorId)  [NEW - scaffolded]
                    |-- InlineCommentReply (inlineCommentId, authorId)  [NEW - scaffolded]
Template (standalone)
```

### Pattern 1: Edition Model
**What:** Top-level container representing a newsletter edition (e.g., "Q1 2026 Capabilities")
**When to use:** Creating the hierarchy root
**Schema:**
```prisma
model Edition {
  id          String   @id @default(cuid())
  name        String                           // "Q1 2026 Capabilities"
  description String   @default("")
  status      String   @default("draft")       // draft | in_progress | review | published
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  departments Department[]
}
```

### Pattern 2: Department Model
**What:** A department within an edition, owned by one PM
**When to use:** Grouping projects by team
**Schema:**
```prisma
model Department {
  id        String   @id @default(cuid())
  name      String                             // "Platform Engineering"
  sortOrder Int      @default(0)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  editionId String
  edition   Edition @relation(fields: [editionId], references: [id], onDelete: Cascade)

  pmId String?
  pm   User?   @relation(fields: [pmId], references: [id])

  projects Project[]
}
```
**Note:** pmId is nullable to allow creating departments before assigning PMs. The @@unique constraint on (editionId, pmId) is NOT used because a PM should simply be assigned to one department per edition via application logic -- a unique constraint would break if PM is null (multiple unassigned departments). Enforcement is at the application level.

### Pattern 3: Project Model (renamed from Post)
**What:** A project within a department with newsletter-specific status labels and freeform + structured content
**When to use:** The core content entity
**Schema:**
```prisma
model Project {
  id               String    @id @default(cuid())
  title            String
  roughNotes       String    @default("")       // Freeform content (PROJ-02)
  summary          String    @default("")
  status           String    @default("draft")  // draft | waiting_for_info | pm_review | editor_review | approved | published
  targetPublishDate DateTime?
  createdAt        DateTime  @default(now())
  updatedAt        DateTime  @updatedAt

  departmentId String
  department   Department @relation(fields: [departmentId], references: [id], onDelete: Cascade)

  ownerId String
  owner   User   @relation(fields: [ownerId], references: [id])

  sections          ProjectSection[]
  comments          Comment[]
  reviewAssignments ReviewAssignment[]
  activityEvents    ActivityEvent[]
  revisions         Revision[]
  approvalSteps     ApprovalStep[]
  inlineComments    InlineComment[]
}
```
**Key changes from Post:**
- Removed `category` and `tags` fields (these are Post-era concepts; departments replace categories)
- Removed `templateId` (templates may be reworked for newsletter sections in a later phase)
- Added `roughNotes` for freeform content (see Discretion Recommendations)
- Added `departmentId` FK
- Status values changed to newsletter-specific labels
- Added relations to new scaffolded models (ApprovalStep, InlineComment)

### Pattern 4: ProjectSection Model (renamed from PostSection)
**What:** Structured content sections with flexible type system
**When to use:** Newsletter-structured content
**Schema:**
```prisma
model ProjectSection {
  id          String @id @default(cuid())
  projectId   String
  sectionType String @default("custom")        // title | short_summary_intro | whats_new | impact | team_member_quotes | team_members | custom
  heading     String
  content     String @default("")
  sortOrder   Int    @default(0)

  project  Project   @relation(fields: [projectId], references: [id], onDelete: Cascade)
  comments Comment[] @relation("SectionComments")
}
```
**Key addition:** `sectionType` as a String field (not enum) for flexibility. The known types (title, short_summary_intro, whats_new, impact, team_member_quotes, team_members) are defined as constants in TypeScript, not enforced at the database level, so they can evolve without migrations.

### Pattern 5: Department-User Assignment
**What:** One PM per department per edition
**How it works:**
- Department.pmId references User.id
- Application logic (in server actions) validates that a PM is not already assigned to another department in the same edition before assigning
- The User model gets a `departments` relation back to Department
- No formal "collaborator" role -- any logged-in PM can view and edit within their assigned department

### Pattern 6: Section Type Flexibility
**What:** Section types as String constants, not database enums
**Why:** User explicitly noted "sections might change in the future." String field + TypeScript constants give:
- No migration needed to add/remove/rename types
- SQLite and PostgreSQL compatibility
- Consistent with the Phase 0 decision to use Strings for role
**Constants pattern:**
```typescript
export const SECTION_TYPES = [
  'title',
  'short_summary_intro',
  'whats_new',
  'impact',
  'team_member_quotes',
  'team_members',
  'custom',
] as const;

export type SectionType = (typeof SECTION_TYPES)[number];
```

### Anti-Patterns to Avoid
- **Prisma enum for status/type fields:** SQLite has limited native enum support (Prisma enforces at ORM level, but it complicates migration). String fields with TypeScript type safety is the established pattern.
- **Composite unique on (editionId, pmId) for departments:** Breaks with nullable pmId (SQLite treats NULLs differently in unique constraints).
- **PostgreSQL-only features in schema:** No `String[]`, no `@db.Array`, no native `enum` keyword. These break SQLite dev workflow.
- **Using prisma migrate for initial dev:** The project uses `db push` for development. Switching to `migrate` mid-stream requires careful state management. Keep using `db push` for dev; use `migrate` only for production deployment.

## Discretion Recommendations

### Freeform Content: Use a `roughNotes` field on Project
**Recommendation:** Add a `roughNotes` String field directly on the Project model.
**Reasoning:**
- User decision: "Freeform content stored separately, not shoehorned into sections"
- A single text field on Project is the cleanest approach -- no extra table, no awkward "body section" that behaves differently from other sections
- Maps naturally to PROJ-02: "Project can start as a freeform rough summary (couple of sentences)"
- The field coexists with structured sections: a project starts with roughNotes filled in and sections empty, then sections are populated progressively (PROJ-05)
- Alternatives considered: (a) a special "notes" ProjectSection with sectionType="notes" -- rejected because user said "not shoehorned into sections"; (b) a separate ProjectNotes table -- over-engineered for a single text field
**Confidence:** HIGH

### Status Fields: Use String (not Prisma enum)
**Recommendation:** Use String fields for all status types (Edition.status, Project.status).
**Reasoning:**
- Phase 0 established the precedent: User.role is String, not enum
- SQLite compatibility: Prisma enforces enums at ORM level for SQLite (not native), but having actual Prisma `enum` declarations in the schema has caused issues in some SQLite + PostgreSQL dual-provider setups
- Flexibility: Status values can change without schema migration
- TypeScript safety: Use `as const` arrays and union types (same pattern as existing PostStatus)
- The locked Project statuses (draft, waiting_for_info, pm_review, editor_review, approved, published) and Edition statuses (draft, in_progress, review, published) are defined in `src/lib/constants.ts`
**Confidence:** HIGH

### Revision History: Keep for Projects, adapt from Post
**Recommendation:** Keep the Revision model, rename its FK from postId to projectId. Include it in Phase 1.
**Reasoning:**
- The Revision model already exists and works (JSON snapshot pattern)
- Removing it creates rework cost in Phase 4 when the enhanced editor needs version tracking
- The schema change is trivial: rename FK, update relation
- The existing `savePost` server action already creates revisions; this becomes `saveProject`
- Cost: near-zero. Benefit: revision infrastructure is ready for Phase 4
**Confidence:** HIGH

### Approval Status + Status Field Interaction
**Recommendation:** Keep them as orthogonal concepts. Project.status is an informational label (user can set freely). ApprovalStep records are formal workflow state (Phase 5 adds enforcement).
**Reasoning:**
- User decision: "Statuses are informational labels, not enforced gates. Phase 5 will layer approval enforcement on top."
- Design: Phase 5 can programmatically set Project.status when an ApprovalStep is completed (e.g., PM confirms -> status moves to "pm_review" -> editor approves -> status moves to "approved") without breaking manual setting
- The ApprovalStep model is separate from status -- it tracks who approved, when, and what type of step. Status is a denormalized label that reflects the current workflow position
- No conflict: both can coexist because the status field is not a constraint -- it's a label
**Confidence:** HIGH

### Activity Tracking: Wire up in Phase 1
**Recommendation:** Keep ActivityEvent, rename postId to projectId, and wire it into the new server actions (createProject, updateProject, etc.).
**Reasoning:**
- ActivityEvent already exists and is deeply integrated (every server action creates events, ActivityWidget displays them, activity feed page queries them)
- Removing it breaks existing patterns; keeping it is consistent with the codebase
- The rename is mechanical (postId -> projectId)
- New actions for Edition and Department can also create activity events if desired (low effort)
- The Activity page and ActivityWidget component will need updating but this is within scope of the model migration
**Confidence:** HIGH

## Scaffolded Models (Phase 4-5 Schema)

### ApprovalStep Model
**Purpose:** Tracks the two-step approval workflow (Phase 5: APPR-01 through APPR-04)
**Schema:**
```prisma
model ApprovalStep {
  id        String   @id @default(cuid())
  stepType  String                           // "pm_accuracy" | "editor_final"
  status    String   @default("pending")     // "pending" | "approved" | "rejected"
  comment   String?                          // Optional reviewer comment
  createdAt DateTime @default(now())
  decidedAt DateTime?

  projectId String
  project   Project @relation(fields: [projectId], references: [id], onDelete: Cascade)

  userId String
  user   User @relation(fields: [userId], references: [id])
}
```
**Field rationale:**
- `stepType`: Distinguishes PM accuracy confirmation from editor final approval (APPR-01, APPR-02)
- `status`: pending/approved/rejected tracks decision state
- `comment`: Optional text explaining the decision
- `decidedAt`: Timestamp when approval/rejection occurred (null while pending)
- Relations: belongs to Project and User (who performed the step)

### InlineComment Model
**Purpose:** Text-anchored comments in the Tiptap rich text editor (Phase 4: CMNT-01 through CMNT-03)
**Schema:**
```prisma
model InlineComment {
  id         String   @id @default(cuid())
  content    String                          // Comment text
  anchorText String   @default("")           // The highlighted text this comment was anchored to
  resolved   Boolean  @default(false)        // CMNT-03: comments can be resolved
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  projectId String
  project   Project @relation(fields: [projectId], references: [id], onDelete: Cascade)

  sectionId String?
  section   ProjectSection? @relation(fields: [sectionId], references: [id], onDelete: SetNull)

  authorId String
  author   User @relation(fields: [authorId], references: [id])

  replies InlineCommentReply[]
}
```
**Field rationale:**
- `content`: The comment text
- `anchorText`: Stores the highlighted text at comment creation time. This serves as a fallback when the document changes and the positional anchor drifts. Exact positional anchoring (character offsets, ProseMirror positions) will be handled by the Tiptap editor in Phase 4 -- the database stores the text for display/search purposes.
- `resolved`: Boolean for CMNT-03 (resolve/dismiss to prevent stale feedback)
- `sectionId`: Optional link to a specific ProjectSection, or null for document-level comments
- `authorId`: Who wrote the comment
- `replies`: Thread support (CMNT-02)

### InlineCommentReply Model
**Purpose:** Threaded replies on inline comments (Phase 4: CMNT-02)
**Schema:**
```prisma
model InlineCommentReply {
  id        String   @id @default(cuid())
  content   String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  inlineCommentId String
  inlineComment   InlineComment @relation(fields: [inlineCommentId], references: [id], onDelete: Cascade)

  authorId String
  author   User @relation(fields: [authorId], references: [id])
}
```
**Field rationale:**
- Simple threaded reply: content, author, timestamp
- Cascades on parent InlineComment deletion
- No deep nesting -- replies are flat within a thread (matching standard comment UX)

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Schema synchronization | Manual SQL ALTER TABLE scripts for dev | `prisma db push --force-reset` + seed script | Prisma handles table creation, index generation, FK constraints automatically; manual SQL is error-prone |
| Type safety for status values | Runtime string validation in every server action | TypeScript `as const` arrays + union types in constants.ts | Compile-time safety; no runtime overhead; consistent with existing pattern |
| Database client singleton | Custom connection pooling | `src/lib/prisma.ts` globalThis pattern | Already works; Prisma handles connection pooling internally |
| ID generation | UUID v4, nanoid, or custom schemes | `@default(cuid())` in Prisma schema | Already the project standard; cuid is collision-resistant and sortable |

**Key insight:** The existing codebase patterns (String fields for enums, cuid for IDs, globalThis singleton for Prisma client, constants.ts for type definitions) are well-established. Phase 1 extends these patterns to new models, it does not introduce new paradigms.

## Common Pitfalls

### Pitfall 1: Data Loss on Model Rename with db push
**What goes wrong:** Running `prisma db push` after renaming `Post` to `Project` in the schema causes Prisma to DROP the old table and CREATE a new one, destroying all existing data.
**Why it happens:** `db push` compares the schema to the database and generates destructive changes when it sees a new model name and a missing old one.
**How to avoid:**
- For development: Use `prisma db push --force-reset` followed by `npm run db:seed` to start fresh with new seed data. Development data is throwaway.
- For production (PostgreSQL): Use `prisma migrate dev --create-only` to generate the migration SQL, then manually edit it to use `ALTER TABLE "Post" RENAME TO "Project"` instead of DROP/CREATE. Apply with `prisma migrate deploy`.
- Alternative: Use `@@map("Post")` on the Project model to keep the old table name in the database while using the new name in Prisma Client. This avoids any data loss but leaves the old table name in the database.
**Warning signs:** Prisma prompts "We need to reset the database" or "The following migration(s) will be applied" with DROP TABLE statements.

### Pitfall 2: Forgetting to Update All Post References
**What goes wrong:** Renaming the model in the schema but missing references in server actions, page components, constants, or URL paths, causing runtime errors or broken routes.
**Why it happens:** "Post" appears in 43+ Prisma calls, 47 URL references, 16 type references, 10 component files, and 3 server action files. A partial rename leaves the codebase in an inconsistent state.
**How to avoid:**
- Use TypeScript compiler errors as a guide: after updating the Prisma schema and running `prisma generate`, every `prisma.post.*` call will produce a type error
- Grep for `post`, `Post`, `postId`, `PostSection`, `PostStatus`, `/posts` across the codebase
- Update in order: schema -> generate -> constants.ts -> server actions -> page components -> routes (if renaming URLs)
- Decision needed: Whether to rename the URL from `/posts/[id]` to `/projects/[id]` in Phase 1 or keep `/posts` for now and rename in Phase 3 when the edition workspace UI is built
**Warning signs:** TypeScript compilation errors after `prisma generate`; 404 errors on pages; "Cannot read property of undefined" at runtime.

### Pitfall 3: SQLite-PostgreSQL Feature Divergence
**What goes wrong:** Using a PostgreSQL-only feature in the schema (native enum, array field, @@schema) that breaks the SQLite dev environment.
**Why it happens:** Developers test locally with SQLite, deploy to PostgreSQL, and assume feature parity.
**How to avoid:**
- Never use Prisma `enum` keyword in the schema (use String fields + TypeScript types)
- Never use `String[]` or other array types (use JSON strings or separate tables)
- Never use `@@schema` (single schema only)
- Never use `@db.` type annotations specific to one database
- Test: `prisma db push` must succeed against SQLite without warnings
**Warning signs:** `prisma db push` fails with "Error: ... is not supported for the SQLite connector."

### Pitfall 4: Circular or Ambiguous Relations
**What goes wrong:** Adding multiple relations between the same two models (e.g., User -> Department as PM, User -> Project as owner, User -> ApprovalStep, User -> InlineComment, User -> InlineCommentReply) without explicit relation names causes Prisma to fail generation.
**Why it happens:** Prisma requires unique relation names when two models have multiple relations.
**How to avoid:**
- Use explicit relation names: `@relation("DepartmentPM")`, `@relation("ProjectOwner")`, etc.
- Or use distinct field names on User: `departments`, `ownedProjects`, `approvalSteps`, `inlineComments`, `inlineCommentReplies`
- The User model will need multiple back-relation fields added
**Warning signs:** `prisma generate` fails with "Error: Ambiguous relation detected."

### Pitfall 5: Seed Script Breaking After Schema Change
**What goes wrong:** The seed script references old model names (prisma.post.create, prisma.postSection.create) and fails after schema update.
**Why it happens:** Seed script is updated last but is needed immediately to populate test data.
**How to avoid:**
- Update seed script as part of the schema change task, not as a separate task
- New seed script should create: Edition -> Department -> Project hierarchy with sample data
- Assign seed PMs to departments, create sample projects with sections
- Run `npm run db:reset` (which does push + seed) to verify the full flow
**Warning signs:** `npm run db:seed` crashes with "prisma.post is not a function" or similar.

## Code Examples

### New Constants Pattern (src/lib/constants.ts)
```typescript
// Edition statuses (locked decision)
export const EDITION_STATUSES = [
  'draft',
  'in_progress',
  'review',
  'published',
] as const;

export type EditionStatus = (typeof EDITION_STATUSES)[number];

export const EDITION_STATUS_LABELS: Record<EditionStatus, string> = {
  draft: 'Draft',
  in_progress: 'In Progress',
  review: 'Review',
  published: 'Published',
};

// Project statuses (locked decision - Linear-style kanban)
export const PROJECT_STATUSES = [
  'draft',
  'waiting_for_info',
  'pm_review',
  'editor_review',
  'approved',
  'published',
] as const;

export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  draft: 'Draft',
  waiting_for_info: 'Waiting for Info',
  pm_review: 'PM Review',
  editor_review: 'Editor Review',
  approved: 'Approved',
  published: 'Published',
};

// Section types (flexible - may change in the future)
export const SECTION_TYPES = [
  'title',
  'short_summary_intro',
  'whats_new',
  'impact',
  'team_member_quotes',
  'team_members',
  'custom',
] as const;

export type SectionType = (typeof SECTION_TYPES)[number];
```

### Updated Server Action Pattern
```typescript
// src/lib/actions/projects.ts (renamed from posts.ts)
'use server';

import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { requireOwnershipOrEditor } from '@/lib/authorization';
import { revalidatePath } from 'next/cache';

export async function createProject(departmentId: string, title: string) {
  const user = await requireAuth();

  // Verify department exists and user has access
  const department = await prisma.department.findUnique({
    where: { id: departmentId },
    include: { edition: true },
  });
  if (!department) throw new Error('Department not found');

  const project = await prisma.project.create({
    data: {
      title: title || 'Untitled Project',
      departmentId,
      ownerId: user.id,
      activityEvents: {
        create: {
          action: 'created',
          details: 'Project created',
          userId: user.id,
        },
      },
    },
  });

  revalidatePath(`/projects/${project.id}`);
  return project;
}
```

### Seed Script Pattern
```typescript
// prisma/seed.ts (updated for new hierarchy)
const edition = await prisma.edition.create({
  data: {
    name: 'Q1 2026 Capabilities',
    status: 'in_progress',
    departments: {
      create: [
        {
          name: 'Platform Engineering',
          pmId: bob.id,
          sortOrder: 0,
          projects: {
            create: [
              {
                title: 'New CI/CD Pipeline',
                roughNotes: 'Migrated all platform services to GitHub Actions with 40% faster builds.',
                status: 'pm_review',
                ownerId: bob.id,
                sections: {
                  create: [
                    { sectionType: 'whats_new', heading: "What's New", content: '...', sortOrder: 0 },
                    { sectionType: 'impact', heading: 'Impact', content: '...', sortOrder: 1 },
                  ],
                },
              },
            ],
          },
        },
      ],
    },
  },
});
```

## Migration Scope

### Files That Must Change

**Schema & Database:**
1. `prisma/schema.prisma` -- All model definitions (8 modified, 3 new)
2. `prisma/seed.ts` -- Complete rewrite for Edition > Department > Project hierarchy

**Constants & Types:**
3. `src/lib/constants.ts` -- Replace PostStatus with ProjectStatus and EditionStatus; add SectionType

**Server Actions (3 files):**
4. `src/lib/actions/posts.ts` -- Rename to `projects.ts`; update all prisma.post -> prisma.project; update revalidatePath
5. `src/lib/actions/comments.ts` -- Update prisma.post -> prisma.project references
6. `src/lib/actions/reviews.ts` -- Update prisma.post -> prisma.project references

**New Server Actions:**
7. `src/lib/actions/editions.ts` -- NEW: createEdition, updateEdition, changeEditionStatus
8. `src/lib/actions/departments.ts` -- NEW: createDepartment, assignPM, removePM

**Pages (6 files):**
9. `src/app/(app)/page.tsx` -- Dashboard: update prisma.post queries to prisma.project
10. `src/app/(app)/posts/page.tsx` -- Rename route or update queries
11. `src/app/(app)/posts/[id]/page.tsx` -- Update to project detail
12. `src/app/(app)/posts/[id]/revisions/page.tsx` -- Update to project revisions
13. `src/app/(app)/posts/new/page.tsx` -- Update to project creation within department
14. `src/app/(app)/activity/page.tsx` -- Update activityEvent.post -> activityEvent.project

**Components (7 files):**
15. `src/components/PostEditor.tsx` -- Rename to ProjectEditor; update props and action calls
16. `src/components/PostActions.tsx` -- Rename to ProjectActions; update
17. `src/components/StatusWidget.tsx` -- Update status labels, transitions, types
18. `src/components/ReviewWidget.tsx` -- Update postId -> projectId in action calls
19. `src/components/CommentSection.tsx` -- Update postId -> projectId in action calls
20. `src/components/MetadataWidget.tsx` -- Update for Project fields (remove category/tags or adapt)
21. `src/components/ActivityWidget.tsx` -- Update action labels for new context

**Support Files:**
22. `src/lib/slack.ts` -- Update notification messages (post -> project)
23. `src/lib/auth.ts` -- No changes needed (user-centric, not model-specific)
24. `src/lib/authorization.ts` -- No changes needed (role/ownership-centric)
25. `src/components/Sidebar.tsx` -- Update navigation links if route names change

**Total: ~25 files need modification or creation.**

### URL Route Decision
The existing routes are `/posts/*`. Options:
1. **Rename to `/projects/*` in Phase 1** -- Clean but requires more changes (all links, bookmarks, Slack notification URLs break)
2. **Keep `/posts/*` for now, rename in Phase 3** -- Less disruption; Phase 3 builds the full edition workspace UI anyway

**Recommendation:** Rename to `/projects/*` in Phase 1. The app is not yet in production (no real bookmarks to break), and keeping stale route names creates confusion. Slack notification URLs are constructed from `APP_URL` + path, and would be updated in the same pass.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Prisma enum for status fields | String fields + TypeScript types | Phase 0 (2026-02) | SQLite compatibility; easier evolution |
| prisma migrate for dev | prisma db push for dev | Project start | Faster iteration; no migration files for dev |
| Flat Post model | Hierarchical Edition > Department > Project | Phase 1 (this phase) | All downstream features depend on this hierarchy |

**Deprecated/outdated:**
- Post/PostSection/Comment model names: Replaced by Project/ProjectSection hierarchy
- PostStatus type and constants: Replaced by ProjectStatus and EditionStatus
- `/posts` route namespace: Replaced by `/projects` (recommended)

## Open Questions

1. **URL Route Timing**
   - What we know: Routes will eventually be `/editions/[id]/departments/[id]/projects/[id]` or similar
   - What's unclear: Whether Phase 1 should create the full nested route structure or use flat `/projects/[id]` for now
   - Recommendation: Use flat `/projects/[id]` in Phase 1; build nested routes in Phase 3 when the edition workspace UI is implemented

2. **Template Model Fate**
   - What we know: The Template model exists for creating Posts from predefined section structures
   - What's unclear: Whether templates should be updated for Project/newsletter sections now or deferred
   - Recommendation: Keep Template model as-is in Phase 1; it's independent of the hierarchy. Update it when Phase 4 introduces the Tiptap editor with newsletter section types.

3. **ActivityEvent Scope Expansion**
   - What we know: ActivityEvent currently tracks Post mutations. It should track Project mutations.
   - What's unclear: Should it also track Edition and Department mutations (create, assign PM, status change)?
   - Recommendation: Yes, add an optional `editionId` and `departmentId` to ActivityEvent for broader tracking. Keep `projectId` as the primary FK. This is low effort and useful for the activity feed.

## Sources

### Primary (HIGH confidence)
- Prisma Schema Reference: https://www.prisma.io/docs/orm/reference/prisma-schema-reference -- enum support (SQLite enforced at ORM level), @@map/@map attributes, provider field (single string, not array)
- Prisma SQLite Connector: https://www.prisma.io/docs/orm/overview/databases/sqlite -- feature limitations vs PostgreSQL
- Existing codebase analysis: `prisma/schema.prisma`, `src/lib/constants.ts`, `src/lib/actions/posts.ts` -- current patterns and conventions

### Secondary (MEDIUM confidence)
- Prisma Discussion #3642 (SQLite/PostgreSQL switching): https://github.com/prisma/prisma/discussions/3642 -- confirmed single provider per schema
- Prisma Discussion #8557 (renaming tables): https://github.com/prisma/prisma/discussions/8557 -- confirmed @@map + manual SQL for renames
- Prisma db push docs: https://www.prisma.io/docs/orm/prisma-migrate/workflows/prototyping-your-schema -- db push workflow for prototyping
- Tiptap Comments Overview: https://tiptap.dev/docs/comments/getting-started/overview -- threads, resolution, anchoring concepts

### Tertiary (LOW confidence)
- InlineComment anchor field design: Based on general ProseMirror/Tiptap patterns (mark-based anchor with text fallback). Exact anchor mechanism depends on Phase 4 Tiptap implementation. The `anchorText` field is a safe minimum; additional position fields may be added in Phase 4.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- no new libraries; using existing Prisma 5.22 + Next.js 14
- Architecture: HIGH -- straightforward hierarchy addition to existing schema; patterns well understood from codebase analysis
- Migration scope: HIGH -- complete file inventory with 25 files identified; TypeScript compiler catches missed references
- Scaffolded models: MEDIUM -- ApprovalStep is well-defined by Phase 5 requirements; InlineComment anchoring details depend on Phase 4 Tiptap implementation
- Pitfalls: HIGH -- identified from Prisma documentation and codebase analysis; all are preventable with documented strategies

**Research date:** 2026-02-19
**Valid until:** 2026-03-19 (stable domain; Prisma 5.x unlikely to change patterns)
