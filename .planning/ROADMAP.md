# Roadmap: Capabilities Newsletter Editor

## Overview

This roadmap evolves an existing Next.js 14 content editor into a multi-user newsletter production workspace. The existing foundation is solid — section-based editing, comments, review workflow, activity tracking, Slack notifications, and revision history are all built. Eight phases build the collaborative infrastructure on top: authorization hardening, data model foundation, edition and department navigation, an enhanced editor with unified commenting, a two-step approval workflow, SSO authentication (deferred until core features are built), Jira import, and structured export. Feature phases are prioritized first; SSO slots in before real user onboarding.

## Phases

**Phase Numbering:**
- Integer phases (0, 1, 2, ...): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

- [x] **Phase 0: Authorization Hardening** - Enforce ownership and role checks in all server actions before real users arrive (completed 2026-02-19)
- [x] **Phase 1: Data Model Foundation** - Build the Edition > Department > Project schema that every feature depends on (completed 2026-02-19)
- [x] **Phase 2: Edition and Department Navigation** - Edition workspace, department board, project cards, newsletter-specific status labels (completed 2026-02-19)
- [x] **Phase 3: Enhanced Editor and Unified Comments** - Tiptap rich text, inline (Google Docs-style) comments, comment resolution, freeform draft start (completed 2026-02-20)
- [ ] **Phase 4: Two-Step Approval Workflow** - PM accuracy confirmation, editor final approval, info requests, edit lock
- [ ] **Phase 5: SSO Authentication** - Replace password gate with Azure AD / Okta; auto-provision users by email (deferred — not needed until real user onboarding)
- [ ] **Phase 6: Jira Integration** - Paste Jira epic link to auto-populate project fields (point-in-time import)
- [ ] **Phase 7: Structured Export** - Export finalized editions as structured JSON/markdown for downstream Claude webpage generation

## Phase Details

### Phase 0: Authorization Hardening
**Goal**: All server-side mutations enforce ownership and role before any real users are onboarded via SSO
**Depends on**: Nothing (existing codebase)
**Requirements**: AUTH-01, AUTH-02
**Success Criteria** (what must be TRUE):
  1. A PM cannot delete or edit another PM's project — the server action rejects the request with an authorization error
  2. An editor can perform mutations on any project regardless of who created it
  3. PMs cannot access editor-only actions (e.g., final approval, edition management) — server enforces this, not just UI gates
  4. Role field on User is read and enforced in every mutation server action
**Plans**: 2 plans

Plans:
- [ ] 00-01-PLAN.md — Role remapping (pm/editor) and authorization module foundation
- [ ] 00-02-PLAN.md — Retrofit all 13 server actions and update page visibility scoping

### Phase 1: Data Model Foundation
**Goal**: The Edition > Department > Project hierarchy exists in the database and all downstream UI and logic can be built on it
**Depends on**: Phase 0
**Requirements**: EDIT-01, EDIT-02, EDIT-03, DEPT-01, DEPT-02, DEPT-03, PROJ-01, PROJ-02, PROJ-05, PROJ-06
**Success Criteria** (what must be TRUE):
  1. An Edition record can be created, queried by status (draft/in_progress/published), and has its own lifecycle independent of individual projects
  2. A Department record belongs to an Edition and can hold multiple projects; querying a department returns only its projects
  3. A Project record belongs to a Department, carries newsletter-specific status labels (Waiting for Info, PM Review, Editor Approved, etc.), and can hold freeform text or structured sections
  4. ApprovalStep, InlineComment, and InlineCommentReply models exist in the schema with correct relations for use in later phases
  5. All Prisma migrations apply cleanly against both SQLite (dev) and PostgreSQL (prod) schemas
**Plans**: 3 plans

Plans:
- [ ] 01-01-PLAN.md — Prisma schema (Edition, Department, Project hierarchy + scaffolded models), constants, and seed data
- [ ] 01-02-PLAN.md — Server actions migration (Post->Project rename) + new Edition/Department actions + Slack updates
- [ ] 01-03-PLAN.md — Pages (/posts -> /projects routes) and components (PostEditor -> ProjectEditor) migration

### Phase 2: Edition and Department Navigation
**Goal**: The app is organized around newsletter editions; editors see all departments and projects at a glance; PMs land on their department with clear action items
**Depends on**: Phase 1
**Requirements**: DEPT-02, DEPT-03, PROJ-03, PROJ-04
**Success Criteria** (what must be TRUE):
  1. An editor can create a newsletter edition (e.g., "Q1 2026 Capabilities"), see all editions with progress summaries, and navigate into any department
  2. A PM who logs in sees only their assigned department — not other departments' projects
  3. Each project card shows a status indicator communicating who needs to act next (e.g., "Waiting for PM", "Needs editor review", "Approved") without any manual status-setting
  4. The board view for an edition gives an at-a-glance picture of every project across all departments — which are blocked, which are ready, which are done
**Plans**: 3 plans

Plans:
- [ ] 02-01-PLAN.md — Shared foundation: ACTION_HINTS constant, /api/editions route, ProjectCard, EditionSwitcher, CreateEditionForm, role-based landing redirect
- [ ] 02-02-PLAN.md — Edition board page with kanban view (department columns) and grouped list view toggle
- [ ] 02-03-PLAN.md — PM dashboard with action items section and department-grouped project list

### Phase 3: Enhanced Editor and Unified Comments
**Goal**: The editor uses Tiptap rich text; inline (Google Docs-style) text-anchored comments work alongside existing section comments; comments can be resolved; projects can start as freeform drafts
**Depends on**: Phase 2
**Requirements**: CMNT-01, CMNT-02, CMNT-03, CMNT-04, PROJ-02, PROJ-05
**Success Criteria** (what must be TRUE):
  1. A user can highlight any text in a project and leave a comment anchored to that exact passage — the comment appears in a sidebar panel next to the highlighted text
  2. Comments support threaded replies — a PM can respond to an editor's question within the same comment thread
  3. An editor can mark a comment as resolved — it disappears from the active comment panel and no longer clutters the view
  4. Existing section-scoped comments continue to appear and function alongside new inline comments — no existing comment data is lost
  5. A PM can create a project with just a couple of sentences (freeform) and later promote it to structured sections when ready
**Plans**: 3 plans

Plans:
- [ ] 03-01-PLAN.md — Tiptap v3 installation, custom comment mark extension, TiptapEditor component, EditorToolbar, content migration utility
- [ ] 03-02-PLAN.md — Inline comment server actions (create, resolve, reopen, reply) and project page data fetching
- [ ] 03-03-PLAN.md — ProjectEditor refactor to Tiptap, CommentBubbleMenu, UnifiedCommentPanel, and project page wiring

### Phase 4: Two-Step Approval Workflow
**Goal**: Projects follow a tracked PM-then-editor approval chain; info requests surface specific PM action items; approved content is locked from accidental edits
**Depends on**: Phase 3
**Requirements**: APPR-01, APPR-02, APPR-03, APPR-04, INFO-01, INFO-02, INFO-03, INFO-04
**Success Criteria** (what must be TRUE):
  1. A PM can confirm a project's accuracy (first approval step) — this action is visible to the editor and advances the project status
  2. An editor can give final approval only after PM confirmation has occurred — the server rejects final approval attempts that skip the PM step
  3. Once a project reaches PM-approved or editor-approved status, its content is locked — edits are rejected at the server action level until approval is explicitly revoked
  4. An editor can create an info request on a project ("Need project outcomes", "Clarify team size") — the PM sees this as a clear action item, not a comment buried in a thread
  5. The PM receives a Slack notification when an info request is created; the info request is closeable once answered
**Plans**: TBD

Plans:
- (none yet — derived during plan-phase)

### Phase 5: SSO Authentication
**Goal**: Users authenticate via company SSO (Azure AD or Okta); legacy password gate is removed; existing user records are preserved by email match
**Depends on**: Phase 1 (independent of feature phases — slot before real user onboarding)
**Requirements**: SSO-01, SSO-02, SSO-03
**Success Criteria** (what must be TRUE):
  1. A user can click "Sign in with [company provider]" and complete authentication through the company's identity provider without creating a separate password
  2. A new employee authenticating for the first time is auto-provisioned with the correct role (PM by default, or editor if pre-assigned)
  3. Existing user accounts are matched by email on first SSO login — their previous activity history and assignments are preserved
  4. The legacy `APP_PASSWORD` authentication path is gone — attempting direct password login returns an error or is not offered
**Plans**: TBD

Plans:
- (none yet — derived during plan-phase)

### Phase 6: Jira Integration
**Goal**: A PM or editor can paste a Jira epic URL into a project and auto-populate project fields from the epic and linked tasks
**Depends on**: Phase 4
**Requirements**: (none in v1 — JIRA-01, JIRA-02, JIRA-03 are v2)
**Note**: This phase implements the link-based import capability that was deferred to v2 in REQUIREMENTS.md. It is included in this roadmap because PROJECT.md explicitly scopes it as a v1 feature ("Jira integration: link-based import"). Phase research is required before implementation — coordinate with Jira integration expert to validate custom field mapping against a live Jira instance.
**Success Criteria** (what must be TRUE):
  1. A user can paste a Jira epic URL into a project field and trigger an import — the project title, description, and available structured fields are populated from the Jira epic
  2. The import is a one-time snapshot with a visible timestamp ("Last imported from Jira: Feb 19, 2026") — it does not auto-sync or overwrite subsequent manual edits without explicit re-import
  3. If the Jira epic cannot be fetched (wrong URL, auth failure, no permission), the user sees this as a clear error message — the project is not corrupted
**Plans**: TBD

Plans:
- (none yet — derived during plan-phase)

### Phase 7: Structured Export
**Goal**: An editor can export a finalized edition as structured JSON and/or markdown, formatted for downstream Claude webpage generation
**Depends on**: Phase 4 (Phase 6 parallel-eligible after Phase 4)
**Requirements**: EXPT-01, EXPT-02, EXPT-03
**Success Criteria** (what must be TRUE):
  1. An editor can trigger an export of a finalized edition and download a JSON file that contains the full hierarchy: edition metadata, all departments, all projects with their sections and structured fields
  2. The exported JSON follows a versioned schema (`{ "version": "1.0", "edition": {...}, "departments": [...] }`) — the schema does not change silently between exports
  3. Markdown export produces human-readable output that can be pasted directly into the downstream Claude webpage generation prompt without reformatting
**Plans**: TBD

Plans:
- (none yet — derived during plan-phase)

## Progress

**Execution Order:**
Phases execute in numeric order: 0 -> 1 -> 2 -> 3 -> 4 -> 5 -> 6 -> 7
SSO (Phase 5) is independent of feature phases and can run anytime before user onboarding.
Phases 6 and 7 are parallelizable after Phase 4 completes.

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 0. Authorization Hardening | 0/2 | Complete    | 2026-02-19 |
| 1. Data Model Foundation | 0/3 | Complete    | 2026-02-19 |
| 2. Edition and Department Navigation | 0/3 | Complete    | 2026-02-19 |
| 3. Enhanced Editor and Unified Comments | 3/3 | Complete | 2026-02-20 |
| 4. Two-Step Approval Workflow | 0/? | Not started | - |
| 5. SSO Authentication | 0/? | Not started | - |
| 6. Jira Integration | 0/? | Not started | - |
| 7. Structured Export | 0/? | Not started | - |
