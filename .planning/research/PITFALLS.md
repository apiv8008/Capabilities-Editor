# Pitfalls — Capabilities Newsletter Editor

**Research Date:** 2026-02-19
**Milestone:** Evolving Next.js content editor into collaborative newsletter workspace
**Scope:** Collaborative editing, editorial workflows, SSO, Jira integration, multi-user workspace migration

---

## P1 — Commenting Without Anchoring: Comments That Lose Their Place

**What goes wrong:** Google Docs-style inline comments appear to be simple — store highlighted text and a comment. In practice, as the content gets edited, the anchor (the specific text span the comment was pinned to) shifts, disappears, or becomes ambiguous. Teams build comment UI that "works in demo" but drifts silently once PMs start editing sections. After a few edits, threads are floating with no clear referent, and the comment becomes noise.

**Warning signs:**
- Comment model only stores `sectionId` and `content` — no character offset or anchor text snapshot
- Comment display renders all section comments in a sidebar list, not pinned inline to the text
- No test coverage for "comment after edit" scenario

**Prevention strategy:**
- Store anchor text snapshot at comment creation time (the exact quoted string) alongside character offsets
- Render comment anchors by re-locating the quoted text in current content; fall back to "original context: [quote]" if text no longer present
- Given the existing `Comment` model already has `sectionId`, extend it with `anchorText` and `anchorOffset` columns — do not replace the model, extend it
- Design for degraded gracefully: if anchor drifts, show the comment with the original quote rather than hiding it

**Phase:** Address in the Google Docs-style commenting feature before any PM-facing release. Adding anchor columns after comments exist in production requires a migration that sets `anchorText = null` for all legacy comments — acceptable, but plan for it.

---

## P2 — SSO Migration That Orphans Existing Users

**What goes wrong:** The existing app has 4 seeded users (Alice, Bob, Carol, Dave) with hard-coded roles and IDs. When SSO is introduced, the provider returns identity claims (email, name, sub) that may not map cleanly to existing User records. Teams commonly create a parallel users table, leave the old auth logic half-removed, and end up with duplicate user accounts — one from the old system, one from SSO — with split activity trails and review assignments.

**Warning signs:**
- Migration plan treats SSO as "add a new login method" rather than "replace identity source"
- `User.email` unique constraint exists but is not being used for SSO claim matching
- Cookie-based session (`cap_user_id`) will coexist with an SSO token — two identity sources active simultaneously

**Prevention strategy:**
- Use `email` as the canonical identity key for SSO matching: on first SSO login, `upsert` by email — if found, update with SSO provider ID; if not found, create new record
- Add `ssoProviderId` and `ssoProvider` columns to the User model in the same migration that introduces SSO; do not defer this
- Remove the legacy `APP_PASSWORD` environment variable and `/api/auth/verify` route entirely in the same PR that ships SSO — do not leave both active
- Map existing seeded user emails to real employee emails before SSO goes live, not after

**Phase:** The SSO migration is a hard cutover, not a gradual rollout. Plan it as a single deployment: schema migration + provider config + legacy auth removal + user email mapping, all in one release window.

---

## P3 — Two-Step Approval Logic Colliding With the Existing Single-Step Review

**What goes wrong:** The current system has one review workflow: assign reviewers, all approve, post moves to `approved`. The new two-step process adds a PM accuracy confirmation step before editor final approval. Teams commonly bolt the PM step on top of the existing `ReviewAssignment` model by adding another reviewer type — then discover that the "all reviewers approved" gate in `changeStatus()` applies to both PM and editor equally, breaking the intended sequence.

**Warning signs:**
- New step designed as "just another reviewer role" rather than a distinct workflow stage
- No new status values for the intermediate state (PM-confirmed but editor-pending)
- Existing `STATUS_TRANSITIONS` not updated to include the intermediate stage

**Prevention strategy:**
- Introduce an explicit intermediate status (e.g., `pm_approved`) in `STATUS_TRANSITIONS` and the Post status enum before building any UI
- The PM confirmation should update a dedicated field or assignment type, not reuse `ReviewAssignment` with a new role
- The editor's final approval must be gated on PM confirmation being complete — enforce this at the server action level, not just in UI state
- Update `STATUS_TRANSITIONS` in `constants.ts` first: `draft → in_review → pm_approved → approved` is the correct gate sequence
- Audit the existing `changeStatus()` "all reviewers approved" check — it needs to differentiate between PM-step approvals and editor approval

**Phase:** Design the status model extension before writing any approval UI. The schema change is cheap; retrofitting status logic after UI exists is expensive.

---

## P4 — Jira Integration That Becomes a Sync Nightmare

**What goes wrong:** The link-based Jira import looks straightforward — fetch epic data from API, populate fields. Teams ship it, and then discover: Jira API rate limits, OAuth token refresh complexity, field mapping ambiguity (Jira custom fields vary per project), and the hardest one — users expect the app to stay in sync with Jira even though it was designed as a one-time import. PMs update the Jira epic after import, and the newsletter data is stale.

**Warning signs:**
- Jira integration designed as a live sync rather than a point-in-time snapshot import
- No plan for what happens when the Jira epic is deleted or moved after import
- Integration tries to map Jira's flexible custom fields to the app's fixed structured fields without a mapping config

**Prevention strategy:**
- Treat Jira import as a one-time snapshot with a timestamp: "Imported from [epic link] on [date]" — make this explicit in the UI so PMs know it is not live
- Store the source Jira epic URL on the project record as a reference link, not as a live sync target
- Build a field mapping layer that is configurable per Jira project — custom fields differ between teams; a hardcoded mapping will fail for at least one department
- For the project scanner (bot scanning recently completed epics): design as a suggestion pipeline, not an automated importer — surface candidates for PM review, never auto-create newsletter projects
- Coordinate with the Jira integration expert before writing any schema or API client code — the PROJECT.md correctly flags this; honor the deferral

**Phase:** Phase Jira link-based import after SSO and approval workflow are stable. The scanner should be a later phase still. Do not let Jira complexity block the core collaboration features.

---

## P5 — Role Model Too Coarse for a Multi-User Workspace

**What goes wrong:** The existing User model has roles: `admin`, `reviewer`, `author`. The new workspace adds a department-based PM model where PMs should only see their department's projects, not all projects. Teams try to express department scoping through the existing role field (e.g., a `pm_dept_a` role), which turns the role field into an unmaintainable enum of department-specific values.

**Warning signs:**
- Department membership being considered as a new role value rather than a separate relationship
- No `Department` model planned — departments exist only as string labels on posts
- PM access control discussed in terms of filtering, not authorization

**Prevention strategy:**
- Introduce a `Department` model with a many-to-many `User ↔ Department` membership table — this is structurally correct and extensible
- PM role stays `author` (or a new `pm` role); department membership is separate from role
- Row-level access: all server actions that query posts for a PM must filter by `post.department IN user.departments` — this filter must be in the data layer, not the UI layer
- Editor role (admin) sees all departments — this is the only exception, and it should be explicit in the query, not implicit
- Plan the `Department` model before building department navigation UI; retrofitting this after department pages exist means rewriting all queries

**Phase:** Department model must land in the same phase as department navigation — they cannot be decoupled. Adding department UI before the membership model is implemented leads to "department as a filter" which will be replaced and wasted work.

---

## P6 — Inline Comments vs. Section Comments Creating Two Parallel Systems

**What goes wrong:** The existing `Comment` model supports section-level comments (`sectionId` optional). The new feature adds Google Docs-style inline commenting (highlighted text within a section). Teams commonly implement these as separate systems — an existing "section comments" sidebar and a new "inline comments" overlay — and users end up with two places to look for feedback on the same content. PMs leave questions in one system, editors respond in the other.

**Warning signs:**
- New inline comment component planned without auditing existing `CommentSection` component
- Two separate API/action endpoints for comments being discussed
- Design mocks show a sidebar comment list AND inline comment bubbles as independent UI elements

**Prevention strategy:**
- Extend the single `Comment` model with `anchorText` and `anchorOffset` columns — inline comments are just comments with anchor metadata; section-level general comments have null anchor fields
- Render both through a single comment system: inline-anchored comments show as bubbles in the text; non-anchored comments show in a section-level thread at the bottom
- Consolidate the existing `CommentSection` component to be aware of both types rather than building a new component
- One comment feed, one action endpoint, one activity trail entry type — differentiated by presence of anchor data

**Phase:** Before shipping any inline comment UI, audit and refactor the existing `CommentSection.tsx` and `addComment()` action to be anchor-aware. This prevents the dual-system problem from ever forming.

---

## P7 — Auth Cookie Session Surviving SSO Token Expiry

**What goes wrong:** After SSO integration, the app still uses the `cap_auth` cookie for session management (7-day lifetime). The SSO provider's token may have a shorter expiry (typically 1 hour for access tokens, or governed by the organization's Azure AD / Okta session policy). Users get an app session that says they are authenticated, but the SSO token used to establish that session is expired. If any server action or Jira API call needs to refresh the SSO token, it fails silently — the user appears logged in but operations fail.

**Warning signs:**
- SSO implementation plan sets the cookie at login and never re-validates against the provider during the session
- Jira API calls use the initial SSO token without a refresh mechanism
- Session lifetime (7 days in `setAuthCookies`) mismatched with SSO provider's configured session length

**Prevention strategy:**
- Store SSO access token and refresh token in the server-side session (or encrypted cookie), not just the user ID
- Implement token refresh middleware that checks token expiry before protected routes execute
- For Azure AD / Okta with Next.js 14, use NextAuth.js (Auth.js) — it handles session/token lifecycle, refresh rotation, and provider callbacks correctly; do not re-implement this manually
- Set the app session lifetime to match or be shorter than the SSO provider's session policy — coordinate with IT/Identity team before implementing

**Phase:** Decide on NextAuth.js vs. custom SSO implementation before writing any SSO code. This is an irreversible architectural decision; changing it post-shipping requires replacing the entire auth layer.

---

## P8 — Edition Management Bolted On Top of the Post Model

**What goes wrong:** The current app has Posts as the top-level entity. The new workspace adds Editions (e.g., "Q1 2026 Capabilities") as a grouping mechanism. Teams commonly add `editionId` as a nullable field on Post, which works for grouping but fails for edition-level workflows: publishing the whole edition, exporting edition content, managing edition status independently of individual post status.

**Warning signs:**
- Edition discussed as "just a tag" or "just a filter" on the post list
- No Edition model in the planned schema
- Edition status (draft edition vs. published edition) not distinguished from post status

**Prevention strategy:**
- Model Edition as a first-class entity: `Edition { id, name, status, publishDate, createdBy }` with Posts belonging to an Edition via `editionId`
- Edition has its own status machine separate from Post status — an Edition can be "in progress" while individual posts are in various states
- Edition-level export, edition-level Slack notifications, and edition-level approval gates all require Edition as a model; if it is just a tag, these features require a workaround every time
- Post's existing status machine remains intact — do not conflate post approval with edition readiness

**Phase:** Edition model is foundational. Build it before department organization, because department navigation is within the context of an edition ("show me Q1 posts for Dept A"). Retrofitting edition after department navigation exists means rewriting navigation queries.

---

## P9 — Structured Export That Loses Information Downstream

**What goes wrong:** The structured export (JSON/markdown for Claude webpage generation) is treated as a final formatting step. Teams design it as a dump of the current post content. Then the downstream Claude prompt needs data that was never captured in a structured field — for example, "project outcome" as a discrete field vs. buried in a freeform section. The exporter ends up with a mix of structured fields and markdown blobs, and the downstream generator produces inconsistent results.

**Warning signs:**
- Export format designed by looking at what data currently exists, not by asking what the downstream generation needs
- Export includes raw markdown sections without field-level structure
- No contract (schema) defined between this app's export and the downstream Claude generation step

**Prevention strategy:**
- Define the export schema first, working backwards from what the Claude webpage generator needs — not forward from what the editor currently stores
- Any field that the downstream generator treats as a discrete data point must be a structured field in the app, not buried in freeform text
- Version the export schema: `{ version: "1.0", edition: {...}, projects: [{...}] }` — this allows downstream consumer to handle schema changes without silent breakage
- Run the export through the actual downstream Claude prompt against real content before declaring the feature done

**Phase:** Design the export schema in parallel with the edition and project field design — not after. A structured export reveals missing fields that need to be captured in the editor.

---

## P10 — No Clear "PM Action Required" Surface Leading to Workflow Stalls

**What goes wrong:** The existing app tracks status well but surfaces it as a status label on a post detail page. In a multi-PM workspace, PMs log in, see a list of posts, and have no immediate signal about which ones require their action right now. The result: editors Slack PMs individually to prod them, which is exactly the problem the app was meant to solve. The workflow exists in the system but not in the UX.

**Warning signs:**
- Dashboard design shows recent activity feed but no "my action items" section
- PM role has no inbox or notification surface within the app
- Status labels require clicking into a post to understand what action is needed

**Prevention strategy:**
- Build a PM-specific action queue: "You have 3 projects awaiting your input" — this must be the first thing a PM sees on login, not buried in a list
- Each action item must name the specific action required: "Respond to editor question on [Project X]", "Confirm accuracy for [Project Y]", "Add missing info: Impact section on [Project Z]"
- Info request workflow (editor requests info from PM) must create a visible, dismissable inbox item for the PM — not just a comment in the thread
- Use the existing `ActivityEvent` model as the data source for the action queue — filter by `userId = current PM` and `action IN ['info_requested', 'changes_requested']` with no subsequent PM response

**Phase:** Design the action queue UX before implementing any workflow feature. If PMs cannot see what requires their attention, the workflow features are invisible to them regardless of how correctly they function.

---

## P11 — Server Actions Without Role-Based Authorization Becoming a Security Gap at Scale

**What goes wrong:** The existing codebase already has this problem documented in CONCERNS.md: server actions check `getCurrentUserId()` but not ownership or role. With one shared password and 4 users this was low risk. With SSO and 15+ PMs, any authenticated PM can call `deletePost()` on any other PM's project. This is not a future concern — it is a present one that becomes critical the moment SSO brings real users in.

**Warning signs:**
- CONCERNS.md already documents: `deletePost()` has no authorization check, `updatePost()` has no ownership verification
- Role field exists on User model but is not checked in any server action
- Authorization is described in roadmap as "fix later" rather than "fix before SSO"

**Prevention strategy:**
- Fix authorization in server actions before SSO ships — not after. The sequence must be: authorization hardening → SSO migration → PM onboarding
- Pattern: every mutation server action must follow `getCurrentUser()` → check `isOwner(post, user) || isAdmin(user)` → proceed or throw `'Unauthorized'`
- Department scoping adds another layer: PMs should only be able to create/edit posts in their own department — this check must also be in server actions
- Use the existing `User.role` field (`admin` for editors, `author` for PMs) — it is already there, just not enforced
- Write tests for the authorization rules before shipping SSO — this is the rare case where tests should precede the feature

**Phase:** Authorization hardening is Phase 0 relative to SSO. It blocks SSO onboarding.

---

## P12 — Debounced Auto-Save Conflicting With Approval State

**What goes wrong:** The existing editor debounces section saves at 2 seconds. This is fine for a single-user editor. In a multi-user workspace, a PM types in their section while a reviewer has just submitted approval. The debounced save fires after the approval, updating `PostSection.content` and `Post.updatedAt`, but the approval record reflects the content from before the edit. Nobody notices because no one checks. The export then ships post-approval content that no reviewer actually reviewed.

**Warning signs:**
- Debounced save in `PostEditor` has no awareness of post approval status
- No content hash or version check that ties a review approval to a specific content snapshot
- Revision system exists but `ReviewAssignment` has no `revisionId` linking the approval to a content version

**Prevention strategy:**
- Lock content editing once a post reaches `pm_approved` or `approved` status — only editors (admin role) can make changes after approval, and any change resets to draft
- Implement this lock at the server action level in `updateSection()`: check post status before allowing section update
- The UI should reflect the lock (read-only editor for approved posts), but the server action is the authority
- Optionally: store `revisionId` on `ReviewAssignment` to record which content snapshot was reviewed — this provides an auditable link

**Phase:** Implement the edit lock in `updateSection()` at the same time as the two-step approval workflow. Do not ship approval without the lock — they are coupled.

---

## Summary Table

| # | Pitfall | Domain | Phase |
|---|---------|--------|-------|
| P1 | Comment anchors drifting on edit | Collaborative editing | Commenting feature |
| P2 | SSO orphaning existing users | SSO | SSO migration (one-shot) |
| P3 | Two-step approval colliding with existing review | Editorial workflow | Before approval UI |
| P4 | Jira sync expectations vs. snapshot reality | Jira integration | After core workflow stable |
| P5 | Role model too coarse for department scoping | Multi-user workspace | Before department nav |
| P6 | Inline and section comments as two systems | Collaborative editing | Before commenting UI |
| P7 | App session surviving SSO token expiry | SSO | SSO architecture decision |
| P8 | Edition as a tag rather than a model | Editorial workflow | Foundation — before departments |
| P9 | Export designed forward from data, not from downstream need | Structured export | Design with field model |
| P10 | No PM action queue — workflow invisible | Multi-user workspace | Before any workflow feature |
| P11 | Server actions without authorization — critical at SSO | Security / multi-user | Phase 0 before SSO |
| P12 | Debounced save bypassing approval lock | Collaborative editing + workflow | With approval workflow |

---

*Research: 2026-02-19*
