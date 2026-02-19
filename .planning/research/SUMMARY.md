# Project Research Summary

**Project:** Capabilities Newsletter Production Workspace (Milestone 2)
**Domain:** Editorial workflow / multi-user newsletter production tool
**Researched:** 2026-02-19
**Confidence:** HIGH

## Executive Summary

This is an evolution of an existing, functional Next.js 14 content editor into a multi-user collaborative newsletter production workspace. The existing foundation is solid — section-based editing, comment system, review workflow, activity audit trail, Slack notifications, and revision snapshots are all built. Milestone 2 adds the collaborative infrastructure that makes the tool usable at organizational scale: an Edition > Department > Project hierarchy, SSO authentication replacing the shared-password gate, Google Docs-style inline commenting, a two-step PM-then-editor approval workflow, Jira integration for project sourcing, and structured JSON/markdown export for downstream automation. The recommended approach preserves the existing five-layer Next.js App Router architecture (components → server actions → Prisma → external integrations → auth) and adds new capabilities as extensions within each layer rather than as rewrites.

The key risk is sequencing. Seven of the twelve identified pitfalls are sequencing failures — building features before the foundation they depend on is ready. The correct order is firm: authorization hardening must precede SSO (security gap), data model must precede UI (Edition as first-class model not a tag, Department with membership not a string field), and the approval workflow lock must ship with the approval UI not after it. Deviating from this order produces technical debt that is expensive to fix post-release. The Jira integration is a deliberate deferral — it depends on SSO, the stable project model, and coordination with a Jira integration expert, and should not block core collaboration features.

The additive library strategy is lean and well-justified: Tiptap v2 for rich text and inline comment anchoring, NextAuth.js v4 for SSO, direct Jira REST API fetch with Zod validation (no heavyweight SDK), Radix UI primitives for accessible unstyled components, and React Hook Form + Zod for form validation. The most operationally significant change is migrating `PostSection.content` from markdown strings to Tiptap JSON — this is the only schema change with data transformation risk and requires a migration script, but it unlocks inline comment anchoring which cannot be reliably built on plain markdown strings.

---

## Key Findings

### Recommended Stack

The existing core stack (Next.js 14, React 18, Prisma 5.22, Tailwind, TypeScript) is locked and not re-evaluated. All additions are net-new libraries slotting into this foundation. See `STACK.md` for full rationale and installation commands.

**Core new technologies:**
- **Tiptap v2** (`@tiptap/react` + extensions): Rich text editor replacing custom markdown approach — enables inline comment mark anchoring via custom ProseMirror marks, which is impossible with plain markdown strings
- **NextAuth.js v4** (`next-auth` + `@auth/prisma-adapter`): SSO session management for Azure AD and/or Okta — v4 chosen over beta v5 for production stability; replaces `APP_PASSWORD` cookie gate entirely
- **Radix UI primitives** (dialog, popover, tabs, select, tooltip, dropdown-menu): Accessible unstyled components for new UI surfaces — preferred over shadcn/ui to avoid visual inconsistency with existing custom Tailwind styling
- **Zod + React Hook Form + @hookform/resolvers**: Form validation across new project creation flows and Jira import — replaces imperative checks currently in the codebase
- **Direct Jira REST API v3 + Zod**: Thin fetch wrapper for Jira Cloud — no npm client needed; popular `jira-client` package is unmaintained and targets Jira Server v2 not Cloud v3

**Critical version note:** Tiptap packages must all be pinned to the same minor version (`^2.4.x`). Verify exact patch versions at install time — Tiptap releases frequently. Check whether NextAuth.js v5 has stabilized by implementation date (it was in beta as of August 2025).

**Schema migration risk:** `PostSection.content` changing from markdown String to Tiptap JSON String is the only migration with data transformation risk. Script this migration using `@tiptap/extension-markdown` to parse existing markdown into Tiptap JSON before merging.

### Expected Features

The existing app already covers: rich text editing, section-scoped comments, single-level review assignment, activity audit trail, revision snapshots, Slack notifications, password auth, templates, and user roles. Milestone 2 builds the organizational and collaborative layer on top. See `FEATURES.md` for the complete feature map and gap analysis against Google Docs.

**Must have (core workflow unlock for this milestone):**
- Edition management + department organization — without this, all content remains a flat list with no organizational context
- Project card board view with status indicators — the primary stated pain point (losing track of draft status)
- Two-step approval (PM accuracy confirmation + editor final) — the specific workflow this team uses
- Info request workflow — converts scattered Slack messages into tracked, closeable tasks inside the tool
- SSO authentication (Azure AD / Okta) — required for multi-PM rollout; shared password doesn't scale
- Comment resolution — comments currently have no resolved/dismissed state, creating stale feedback pile-up
- Newsletter-specific status labels — low effort, high clarity gain over generic draft/in_review/approved

**Should have (high value, medium effort):**
- Freeform draft start — reduces PM friction; mirrors real PM behavior of starting rough before going structured
- Structured JSON/markdown export — completes workflow end-to-end; enables downstream Claude webpage generation
- Inline (Google Docs-style) text-anchored commenting — directly addresses scattered feedback pain

**Defer (high complexity, external dependencies):**
- Jira link-based import — high value but requires external API access and coordination; design in parallel, ship separately
- Jira project scanner bot — depends on link import; later follow-on phase

**Explicitly never build (anti-features):**
- Real-time collaborative editing (concurrent cursors) — architecture complexity disproportionate to team size
- HTML/webpage generation inside this app — belongs in the downstream Claude-powered publisher
- AI writing assistance — would compromise PM authorship accountability model

### Architecture Approach

The target architecture extends the existing clean five-layer stack without changing its fundamental structure. Three new structural concerns are added: a hierarchy layer (Edition → Department → Project replacing the flat Post list), an SSO auth layer (replacing the cookie/password gate), and an external Jira integration layer (joining Slack as an outbound integration). New components slot directly into existing layers. The isolation rule is strict: UI components never touch Prisma directly, server actions never render JSX, and external service clients (`lib/jira.ts`, `lib/sso.ts`) contain only API communication with no business logic. See `ARCHITECTURE.md` for complete data models, data flow diagrams, and code patterns.

**Major components and their responsibilities:**
1. **EditionWorkspace** — Edition-scoped navigation shell; new top-level page container
2. **DepartmentBoard** — Project card grid with computed action-required status indicators per card
3. **ProjectEditor** — Evolved PostEditor with Tiptap rich text, inline comment anchoring, and Tiptap JSON storage
4. **CommentOverlay** — Google Docs-style anchor comment panel rendered against selected text ranges
5. **ApprovalPanel** — Two-step approval: PM accuracy confirmation (unlocks) → Editor final approval
6. **StatusIndicator** — Computed read-only badge derived from project + approval state (never stored, always derived)
7. **ExportPanel** — Structured JSON/markdown export trigger for finalized editions

**Key architectural decisions:**
- Action indicator state is always derived server-side from `ApprovalStep` records — never stored as a redundant field on `Project`
- Inline comment anchors use text snapshots (`anchorText` + `anchorOffset`) not live offset tracking — avoids real-time infrastructure complexity
- Jira import is explicit and point-in-time (user-triggered, timestamped), not a live sync
- SSO is a hard cutover, not an additive login method — legacy auth removed in the same release
- Edit lock enforced at server action level in `updateSection()` once project reaches `pm_approved` or `approved` status

### Critical Pitfalls

The full list of 12 pitfalls is in `PITFALLS.md`. The top 5 that would cause the most damage if hit:

1. **Authorization gap before SSO ships (P11)** — Server actions currently check authentication but not ownership or role. With SSO bringing 15+ real users, any PM can currently call `deletePost()` on another PM's project. Fix: implement `isOwner(project, user) || isAdmin(user)` pattern in every mutation action before SSO is deployed. This is Phase 0, not "fix later."

2. **Edition as a tag not a model (P8)** — Adding `editionId` as a nullable field on Post creates an Edition that cannot have its own status machine, cannot be exported atomically, and cannot gate edition-level workflows. Fix: model Edition as a first-class entity before building any department navigation, because department queries are scoped by edition.

3. **Two-step approval colliding with existing review system (P3)** — Bolting the PM step onto the existing `ReviewAssignment` model causes the existing "all reviewers approved" gate to treat PM and editor approvals identically. Fix: introduce an explicit `pm_approved` intermediate status in `STATUS_TRANSITIONS` before building any approval UI; use a dedicated `ApprovalStep` model, not reviewer role variants.

4. **Inline and section comments becoming two parallel systems (P6)** — Building inline comment UI without first unifying it with the existing `CommentSection` component creates two separate comment surfaces. Fix: extend the single `Comment` model with `anchorText` and `anchorOffset` columns; inline comments are comments with anchor metadata, not a new entity.

5. **SSO orphaning existing users (P2)** — SSO login creates new User records that don't match existing seeded users, splitting activity trails and review assignments. Fix: use `email` as the canonical match key; `upsert` by email on first SSO login; remove legacy auth in the same PR that ships SSO — not separately.

---

## Implications for Roadmap

Based on combined research, the architecture's dependency chains dictate a clear 7-phase structure. This is not arbitrary — each phase is blocked by the previous one.

### Phase 0: Authorization Hardening

**Rationale:** The existing CONCERNS.md already documents that server actions have no ownership/role checks. With SSO, this becomes a critical security gap. This must be fixed before SSO onboards real users. It is not a feature — it is a prerequisite. (Pitfall P11 is explicit: "Authorization hardening is Phase 0 relative to SSO. It blocks SSO onboarding.")
**Delivers:** Server actions that enforce `isOwner || isAdmin` on all mutations; role field on User is actually checked; tests for authorization rules
**Avoids:** P11 (auth gap at scale), enables safe SSO rollout
**Research flag:** Standard patterns — no phase research needed. Existing codebase patterns directly applicable.

### Phase 1: Data Model Foundation

**Rationale:** Every feature in this milestone depends on the Edition > Department > Project hierarchy. Building UI before the model exists produces navigation that must be rewritten. The architecture research is unambiguous: "Edition model is foundational. Build it before department organization." (Pitfall P8 reinforces: Edition must be first-class, not a tag.)
**Delivers:** Prisma schema with Edition, Department, Project (evolved from Post), ApprovalStep, InlineComment, InlineCommentReply models; NextAuth Prisma adapter tables; all migrations applied
**Addresses:** FEATURES.md structured content organization dependency chain
**Avoids:** P8 (edition as tag), P5 (role model too coarse — Department membership table built here), P3 (ApprovalStep model defined before approval UI)
**Research flag:** Standard patterns — schema design is well-understood from ARCHITECTURE.md. No phase research needed.

### Phase 2: SSO Authentication

**Rationale:** All user-facing features need real user identities for department-scoped role checks. SSO must precede any multi-user feature. It is a hard cutover, not an incremental addition — requires coordinated deployment of schema migration + provider config + legacy auth removal + user email mapping.
**Delivers:** NextAuth.js v4 with Azure AD / Okta provider; Prisma adapter storing sessions; middleware rewritten to use SSO sessions; legacy `APP_PASSWORD` auth removed; existing users mapped to SSO identities by email
**Uses:** `next-auth`, `@auth/prisma-adapter` from STACK.md
**Avoids:** P2 (SSO orphaning existing users), P7 (app session surviving SSO token expiry — NextAuth handles token lifecycle)
**Research flag:** Likely needs phase research — provider-specific configuration for Azure AD vs. Okta requires coordination with IT/Identity team to confirm which provider(s), tenant IDs, and session policy lengths.

### Phase 3: Edition and Department Navigation

**Rationale:** With data model and auth in place, the navigation shell and board view can be built. This is the primary visual reorganization — replacing the flat post list with the Edition > Department > Project hierarchy. Status indicators are derived server-side (no live state needed).
**Delivers:** EditionWorkspace page shell, DepartmentBoard with project cards, StatusIndicator component, PM-specific action queue ("You have N items awaiting your attention"), department-scoped visibility for PMs, newsletter-specific status labels
**Addresses:** Edition management, department organization, project cards, dashboard "my items" view, filtering/search from FEATURES.md
**Avoids:** P10 (PM action queue invisible — built in this phase as the landing experience), P5 (department membership enforced at query layer)
**Research flag:** Standard patterns — ARCHITECTURE.md provides complete route structure and component boundary guidance.

### Phase 4: Enhanced Editor + Unified Comment System

**Rationale:** ProjectEditor is the core work surface. Migrating to Tiptap and unifying the comment system must happen before the approval workflow, which depends on stable editor + commenting. The anchor-aware comment model must be retrofitted onto the existing CommentSection before any inline UI is built.
**Delivers:** Tiptap v2 editor replacing markdown editor (with content migration script for existing PostSection data), `PostSection.content` migrated to Tiptap JSON, CommentSection component extended with `anchorText` and `anchorOffset` support, CommentOverlay for inline text-anchored comments, comment resolution (resolved/dismissed state), freeform draft start
**Uses:** `@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`, and all Tiptap extensions from STACK.md; Radix UI dialog/popover for overlay UI
**Avoids:** P1 (comment anchors drifting — anchorText snapshot strategy), P6 (two parallel comment systems — single unified model)
**Research flag:** Likely needs phase research — Tiptap's custom mark implementation for comment anchoring and the content migration from markdown to Tiptap JSON both benefit from focused pre-implementation research.

### Phase 5: Two-Step Approval Workflow

**Rationale:** Approval depends on stable editor and comments (Phase 4). The two-step state machine must be implemented with the `STATUS_TRANSITIONS` update, `ApprovalStep` model activation, and the edit lock in `updateSection()` all shipping together.
**Delivers:** PM accuracy confirmation step, Editor final approval gate (gated server-side on PM step), info request workflow (editor creates visible PM action items), edit lock in `updateSection()` preventing post-approval content drift, ApprovalPanel UI, Slack notifications for new approval events
**Addresses:** Two-step approval, info request workflow from FEATURES.md
**Avoids:** P3 (approval colliding with existing review — ApprovalStep model pre-built in Phase 1), P12 (debounced save bypassing approval lock — edit lock ships with approval, not after)
**Research flag:** Standard patterns — ARCHITECTURE.md provides the complete `submitApprovalStep` state machine code and approval flow. No phase research needed.

### Phase 6: Jira Integration

**Rationale:** Jira depends on stable project model (Phase 1), authenticated users (Phase 2), and settled editor fields (Phases 3-4). Deliberately deferred to avoid blocking core collaboration. Treat as one-time snapshot import, not live sync. Requires coordination with Jira integration expert before any code is written.
**Delivers:** `lib/jira.ts` Jira REST API client with Zod validation, `actions/jira.ts` field mapping logic, Jira epic URL paste → auto-populate project fields, `jiraEpicKey` and `jiraImportedAt` stored on Project, "last imported: X" UI with re-import button
**Uses:** Native `fetch` + `zod` from STACK.md (no npm Jira client)
**Avoids:** P4 (Jira sync nightmare — explicit snapshot design with timestamp, no polling)
**Research flag:** Needs phase research — Jira custom field mapping varies per team/project. Requires working against a live Jira instance to validate field names and API response shapes. Coordinate with Jira integration expert.

### Phase 7: Structured Export

**Rationale:** Export is a read-only capability that consumes the fully stabilized data model from all prior phases. Design the export schema working backwards from what the downstream Claude webpage generator needs — not forward from what the database currently stores.
**Delivers:** `lib/export.ts` serializer, `actions/export.ts`, ExportPanel UI, versioned JSON export schema (`{ version: "1.0", edition: {...}, departments: [...], projects: [...] }`), markdown export, export tested against actual downstream Claude prompt
**Uses:** `@tiptap/extension-markdown` for Tiptap JSON → markdown conversion from STACK.md
**Avoids:** P9 (export losing downstream information — schema defined by downstream consumer needs, versioned)
**Research flag:** Likely needs phase research — the export schema must be co-designed with whoever owns the downstream Claude webpage generation step. The contract between this app and the downstream generator must be defined before implementation.

### Phase Ordering Rationale

- **Phase 0 before Phase 2:** Authorization gap is a security prerequisite for real users; cannot be treated as cleanup
- **Phase 1 before everything:** Every other phase has schema dependencies; Edition as first-class entity cannot be retrofitted
- **Phase 2 before Phase 3:** Department-scoped visibility requires real user identities from SSO
- **Phase 3 before Phase 4:** Navigation shell provides context for the editor; editors work within edition scope
- **Phase 4 before Phase 5:** Approval workflow depends on stable editor and unified comment system
- **Phase 6 after Phase 5:** Jira import needs the fully settled project model and authenticated users
- **Phase 7 last:** Export reads data from all prior phases; designed from downstream need, not from available data

**Parallelization opportunity:** Phases 6 and 7 have no dependency on each other. After Phase 5 stabilizes the project model, Jira integration and export development can proceed simultaneously.

### Research Flags

Phases needing deeper research before implementation:
- **Phase 2 (SSO):** Provider-specific Azure AD vs. Okta configuration requires IT team coordination; NextAuth v5 stability check needed at implementation time; session policy lengths must be confirmed
- **Phase 4 (Enhanced Editor):** Tiptap custom mark implementation for inline comment anchoring needs focused pre-implementation spike; PostSection content migration from markdown to Tiptap JSON needs careful scripting
- **Phase 6 (Jira):** Must work against live Jira instance to validate custom field mapping; coordination with Jira integration expert required before any code is written; scanner bot design is a separate follow-on
- **Phase 7 (Export):** Export schema must be co-designed with downstream Claude generation step owner before implementation

Phases with well-documented patterns (can skip research-phase):
- **Phase 0 (Auth hardening):** Existing codebase patterns, standard ownership check pattern
- **Phase 1 (Data model):** Schema fully designed in ARCHITECTURE.md; migrations are additive
- **Phase 3 (Navigation):** ARCHITECTURE.md provides complete route structure and component boundaries
- **Phase 5 (Approval):** ARCHITECTURE.md provides complete state machine code and flow diagram

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All recommendations grounded in stable, production-proven libraries as of Aug 2025. Verify Tiptap patch versions and NextAuth v5 status at implementation time. |
| Features | HIGH | Grounded in direct codebase analysis of what exists + validated PROJECT.md requirements. Feature dependencies map is comprehensive. |
| Architecture | HIGH | Based on direct codebase analysis of the existing system. New component boundaries and data models are well-specified. Inline comment anchor implementation detail is MEDIUM — needs validation in Phase 4 spike. |
| Pitfalls | HIGH | 12 identified pitfalls with specific prevention strategies and phase assignments. Several are already documented in the existing CONCERNS.md, confirming their validity. |

**Overall confidence:** HIGH

### Gaps to Address

- **NextAuth.js v5 stability:** v5 was in beta as of August 2025. Check whether it has reached stable before Phase 2 begins. If stable, reassess whether to use v4 or v5 (API changes are breaking).
- **Jira custom field mapping:** The specific Jira custom field names used by each department are unknown until a live Jira instance is available. Design the field mapping layer as configurable (per PITFALLS.md P4 prevention strategy) rather than hardcoded.
- **SSO provider selection:** PROJECT.md indicates Azure AD and/or Okta — the specific provider(s) must be confirmed with the IT/Identity team before Phase 2 begins. If both are needed, NextAuth supports multiple providers simultaneously.
- **Export schema contract:** The exact JSON schema needed by the downstream Claude webpage generator is not defined in the research. This must be established as a coordination step before Phase 7 begins.
- **`@auth/prisma-adapter` version matrix with Prisma 5.x:** The adapter is maintained by the Auth.js team; confirm version compatibility with Prisma 5.22 before locking dependency versions.
- **Inline comment anchor degradation UX:** The "stale" comment display (when `anchorText` is no longer found in current content) needs UX design before implementation. The technical approach (show original quote as fallback) is clear; the visual treatment is not specified.

---

## Sources

### Primary (HIGH confidence)
- Direct codebase analysis: `prisma/schema.prisma`, `src/components/ReviewWidget.tsx`, `src/components/CommentSection.tsx`, `src/components/PostEditor.tsx`, `src/components/StatusWidget.tsx` — ground truth of existing implementation
- Direct codebase analysis: `.planning/codebase/ARCHITECTURE.md`, `.planning/codebase/STRUCTURE.md`, `.planning/codebase/INTEGRATIONS.md`, `.planning/codebase/CONCERNS.md` — existing system documentation
- Project requirements: `.planning/PROJECT.md` — validated milestone requirements
- Tiptap v2 documentation: https://tiptap.dev/docs/editor/extensions
- NextAuth.js v4 documentation: https://next-auth.js.org/
- Jira Cloud REST API v3: https://developer.atlassian.com/cloud/jira/platform/rest/v3/
- Radix UI primitives: https://www.radix-ui.com/primitives
- React Hook Form: https://react-hook-form.com/
- Zod: https://zod.dev/

### Secondary (MEDIUM confidence)
- NextAuth Prisma adapter: https://authjs.dev/reference/adapter/prisma — version matrix with Prisma 5.x needs verification
- `@tiptap/extension-markdown` for Tiptap JSON → Markdown — less documented than core extensions; test output format before committing to downstream use
- Editorial workflow patterns from Contentful, Notion, Linear, CoSchedule, Google Docs-based workflows — training data knowledge, core patterns stable

### Tertiary (LOW confidence — validate during implementation)
- Jira custom field mapping per department — cannot be validated without live Jira access
- NextAuth.js v5 stability status — unknown post August 2025 cutoff; check at implementation time
- Export schema contract with downstream Claude generator — not yet defined; requires coordination

---

*Research completed: 2026-02-19*
*Ready for roadmap: yes*
