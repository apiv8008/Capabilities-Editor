# Phase 1: Data Model Foundation - Context

**Gathered:** 2026-02-19
**Status:** Ready for planning

<domain>
## Phase Boundary

Build the Edition > Department > Project database hierarchy. Migrate existing Post/PostSection/Comment models to align with the new structure. Scaffold ApprovalStep, InlineComment, and InlineCommentReply models with full fields for later phases. All Prisma schema changes must work with both SQLite (dev) and PostgreSQL (prod).

</domain>

<decisions>
## Implementation Decisions

### Status lifecycle
- **Edition statuses:** draft → in_progress → review → published (four stages with a review gate before publishing)
- **Project statuses:** Linear-style kanban flow: draft → waiting_for_info → pm_review → editor_review → approved → published
- **Transitions:** Free movement — anyone can set any status. Statuses are informational labels, not enforced gates. Phase 5 will layer approval enforcement on top.

### Project content shape
- Freeform content stored separately (possibly as a "notes" field or similar) — not shoehorned into sections
- **Section types for newsletter:** title, short_summary_intro, whats_new, impact, team_member_quotes, team_members — these may change in the future, so design for flexibility
- **No content length limits** — the editor controls length editorially, not technically
- **No limits on content** — sections can be as long as needed

### Claude's Discretion: Content
- How to model freeform content (notes field, single "body" section, or separate field) — pick what integrates cleanest with the section system
- Whether to include revision history for projects in Phase 1 — decide based on schema complexity vs. rework cost
- How approval status interacts with the status field — design so Phase 5 can programmatically drive status without breaking manual setting

### Department-user assignment
- **One PM per department** per edition — clean ownership model
- **Collaboration is informal** — colleagues help by just logging in, no formal collaborator role tracked in data model
- **One department per PM** — a PM is assigned to exactly one department in an edition
- **Editor creates departments** — only editors set up the edition structure and assign PMs

### Future-proof models
- **Full fields now** for ApprovalStep, InlineComment, InlineCommentReply — define all known fields (content, anchorText, resolved, stepType, etc.) so later phases just wire up logic
- **Migrate existing models** — rename Post → Project, PostSection → ProjectSection, etc. and adapt all references in this phase. Don't keep parallel model sets.

### Claude's Discretion: Technical
- String vs Prisma enum for status fields — pick whatever is most deployable and workable (consider SQLite compatibility, consistency with Phase 0 String-based role field)
- Activity tracking for Project mutations — decide based on coupling; if it's easy to wire up now, do it; if it requires UI work, defer
- Exact field definitions for ApprovalStep, InlineComment, InlineCommentReply — based on Phase 4-5 requirements

</decisions>

<specifics>
## Specific Ideas

- Section types are newsletter-specific: title, short_summary_intro, whats_new, impact, team_member_quotes, team_members
- User mentioned sections might change in the future — design the section type system to be flexible (not hardcoded enum if possible)
- PM collaboration pattern: "one PM owns the department but often asks a colleague to also edit and review" — informal access, not tracked

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 01-data-model-foundation*
*Context gathered: 2026-02-19*
