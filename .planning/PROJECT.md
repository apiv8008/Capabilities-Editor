# Capabilities Newsletter Editor

## What This Is

A collaborative workspace for producing the company's capabilities newsletter. Replaces the current Google Docs workflow where tracking draft status, approvals, and missing information gets chaotic. Editors and project managers work together on project write-ups organized by department, with clear status indicators showing who needs to do what at every stage.

## Core Value

Every project draft has a clear status — who owns the next action, what's missing, and what's approved — so nothing falls through the cracks between editor and PMs.

## Requirements

### Validated

<!-- Shipped and confirmed valuable. Inferred from existing codebase. -->

- ✓ Rich text editor with section-based content structure — existing
- ✓ Markdown preview for draft content — existing
- ✓ Comment system on posts — existing
- ✓ Review assignment and workflow (submit → review → approve/request changes) — existing
- ✓ Activity event tracking (audit trail of all actions) — existing
- ✓ Revision snapshots for version history — existing
- ✓ Slack notifications on workflow state changes — existing
- ✓ Simple password-based authentication — existing
- ✓ Template system for reusable content structures — existing
- ✓ User management (create, roles) — existing

### Active

<!-- Current scope. Building toward these. -->

- [ ] Edition management — create and manage newsletter editions (e.g., "Q1 2026 Capabilities")
- [ ] Department-organized spaces — projects grouped by department with folder-like navigation
- [ ] Project cards with status indicators — at-a-glance view of what needs attention per project
- [ ] PM self-service — PMs can add their own projects, not just the editor
- [ ] Freeform draft start — begin a project as a rough couple-sentence summary before structuring
- [ ] Structured fields + freeform comments — both specific data fields and Google Docs-style inline comments
- [ ] Google Docs-style commenting — highlight text, leave questions, threaded replies
- [ ] Info request workflow — editor requests specific info from PM, PM sees clear action items
- [ ] Two-step approval — PM confirms accuracy, then editor does final approval
- [ ] Company SSO authentication — replace simple password gate with Azure AD / Okta integration
- [ ] Structured export — export finalized content as structured data (JSON/markdown) for downstream Claude webpage generation
- [ ] Jira integration: link-based import — paste a Jira epic link to auto-populate project fields from epic + linked tasks
- [ ] Jira integration: project scanner — bot scans recently completed epics and suggests newsletter candidates
- [ ] Editor improvements — enhance the existing editor with features relevant to newsletter content production

### Out of Scope

<!-- Explicit boundaries. Includes reasoning to prevent re-adding. -->

- Webpage/HTML generation from newsletter content — this is a separate phase; this app is the working space before formatting
- Real-time collaborative editing (Google Docs-style simultaneous cursors) — too complex for v1; async collaboration with comments is sufficient
- Mobile app — web-first; PMs access via browser
- Public-facing newsletter distribution — this app is internal production only
- Analytics/metrics on newsletter readership — out of scope for production tool

## Context

**Existing codebase:** A functional Next.js 14 app with Prisma ORM, section-based post editor, comment system, review workflow with activity tracking, Slack notifications, and revision history. The foundation is solid but needs to be reshaped from a generic content editor into a newsletter-specific production workspace.

**Current pain points with Google Docs:**
- Losing track of draft status (waiting for info? waiting for approval? done?)
- No clear ownership of next action
- Scattered feedback across email/Slack/doc comments
- No structured way to organize projects by department
- Manual process to discover newsletter-worthy projects

**Users:**
- Editor (1-2 people) — creates editions, manages overall newsletter, does final approval
- Project Managers (5-15 people) — add projects, fill in content, respond to questions, confirm accuracy
- All users authenticate via company SSO

**Scale:** Small — 3-5 departments, 5-10 projects per newsletter edition

**Jira integration note:** The link-based import and project scanner features will be designed in collaboration with the team's Jira integration expert. Architecture should accommodate these but detailed implementation is deferred.

## Constraints

- **Tech stack**: Next.js 14 (App Router), React 18, Prisma ORM, Tailwind CSS — already established, continue with these
- **Auth**: Must integrate with company SSO (Azure AD or Okta) — replacing current simple password gate
- **Database**: SQLite for dev, PostgreSQL for production — already configured
- **Deployment**: Internal tool, not public-facing
- **Jira**: Integration design pending expert consultation — plan for it but don't block on it

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Keep existing Next.js 14 + Prisma stack | Solid foundation already built, no reason to rewrite | — Pending |
| Department-based organization over flat project list | Matches how newsletter is structured; PMs only see their department | — Pending |
| Two-step approval (PM accuracy → Editor final) | Mirrors real workflow; editor has final say but PM validates facts | — Pending |
| SSO over simple password auth | Multiple PMs need access; password sharing doesn't scale | — Pending |
| Structured export over manual copy-paste | Feeds into Claude webpage generation; reduces manual work | — Pending |
| Async collaboration over real-time co-editing | Simpler to build; matches actual workflow (not simultaneous editing) | — Pending |

---
*Last updated: 2026-02-19 after initialization*
