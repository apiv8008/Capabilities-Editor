# Feature Landscape

**Domain:** Editorial workflow / newsletter production workspace (internal team tool)
**Project:** Capabilities Newsletter Editor
**Researched:** 2026-02-19
**Confidence:** HIGH — grounded in existing codebase analysis + domain knowledge of editorial workflow tools (Contentful, Notion, Linear, Google Docs workflows)

---

## Context

This is a subsequent milestone on an existing Next.js app. Many foundational features already exist. This document maps the full feature landscape of the editorial/newsletter production domain and marks what's already built, what belongs in this milestone, and what's out of scope.

**Already built (validated):**
- Rich text editor with section-based structure (markdown, autosave)
- Comment system (section-scoped or general)
- Review assignment + approve/request-changes workflow
- Activity event audit trail
- Revision snapshots
- Slack notifications on workflow state changes
- Simple password auth
- Template system
- User management with roles

**Active milestone scope (building now):**
- Edition management, department organization, project cards
- PM self-service, freeform draft start
- Inline (Google Docs-style) commenting
- Info request workflow, two-step approval
- Company SSO (Azure AD / Okta)
- Structured export (JSON/markdown)
- Jira integration (link import + scanner)

---

## Table Stakes

Features users expect from any editorial/workflow tool. Missing or broken = users revert to Google Docs.

| Feature | Why Expected | Complexity | Already Built? | Notes |
|---------|--------------|------------|---------------|-------|
| Clear per-item status | Users need to know who acts next without asking | Low | Partial | Status exists (draft/in_review/approved) but no newsletter-specific statuses; needs "waiting_for_info", "pm_review", "editor_approved" |
| Ownership clarity | Every item must have an unambiguous owner at all times | Low | Partial | Owner field exists; needs surfacing in dashboard/card view |
| Dashboard with "my items" view | Users arrive and immediately see what needs their attention | Medium | Partial | Dashboard exists but is generic posts list; needs edition+department context |
| Filtering and search | Find items by status, department, person quickly | Low | Partial | Filter by status exists; needs department + edition scoping |
| Role-based access | PMs see their projects; editors see everything | Low | Partial | Role field exists (author/reviewer/admin); needs department-scoped visibility |
| Threaded commenting with context | Feedback must be traceable to the specific content it references | Medium | Partial | Section-scoped comments exist; missing inline text anchoring (highlight + comment) |
| Comment resolution | Comments must be closeable to prevent stale feedback pile-up | Low | No | Currently no resolved/dismissed state on comments |
| Audit trail | Who did what when — required for accountability in approval workflows | Low | Yes | ActivityEvent model fully built |
| Version history / revision snapshots | Restore a previous version if content is accidentally overwritten | Medium | Yes | Revision model + revisions page built |
| Notifications when action is needed | Users should not need to check the tool to know they have work | Low | Partial | Slack notifications on status change exist; needs PM-targeted notifications on info requests |
| Two-level approval gates | PM confirms accuracy first, editor approves for publication | Medium | No | Current system is single-level review assignment; PM accuracy confirmation + editor final gate are new |
| Structured content organization | Projects grouped in a predictable hierarchy (edition > department > project) | Medium | No | Current structure is a flat post list with category tags |
| Autosave | Content is never lost due to forgot-to-save | Low | Yes | 2s debounce autosave on section changes is implemented |
| Export to a downstream format | Final content must leave the tool in a usable format | Medium | No | No export currently; need JSON/markdown structured export |

---

## Differentiators

Features that make this tool better than "just use Google Docs + a spreadsheet." Not universally expected, but solve the specific pain this team has.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Edition management | Groups all work for one newsletter release into a single container with progress visibility | Medium | No equivalent exists in current app; most generic tools don't model "editions" |
| Department-based navigation | PMs only see their department; editor sees all — reduces noise and scoping confusion | Medium | Requires department model + membership; not in current schema |
| Project card board view | At-a-glance status of all projects in an edition (who's blocked, who's done, what's missing) | Medium | More actionable than a list view; shows edition health at a glance |
| Info request workflow | Editor asks specific questions; PM sees clear action items ("John needs: project outcomes, team size") | Medium | Converts vague Slack messages into tracked, closeable tasks inside the tool |
| Freeform → structured content progression | Start as a rough draft paragraph, promote to structured sections when ready | Low | Mirrors real PM behavior; removes friction to start |
| Jira link-based import | Paste an epic URL, auto-populate project fields from Jira data | High | Eliminates copy-paste work; reduces inaccuracy; requires Jira API integration |
| Jira project scanner | Bot identifies recently closed epics that could be newsletter candidates | High | Proactive discovery vs. manual sourcing; only useful once Jira integration exists |
| SSO authentication | PMs authenticate with company credentials; no password sharing | Medium | Required for org-scale rollout; Azure AD / Okta via NextAuth.js |
| Structured JSON/markdown export | Machine-readable export feeds Claude webpage generation automatically | Medium | Eliminates final manual formatting step; the thing Google Docs cannot do |
| Newsletter-specific status labels | Statuses match the real workflow ("Waiting for Info", "PM Review", "Editor Approved") not generic CMS labels | Low | Low effort, high clarity gain over current draft/in_review/approved labels |

---

## Anti-Features

Things to explicitly not build. Each has a reason — do not add these under scope creep pressure.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| Real-time collaborative editing (simultaneous cursors) | Architecture complexity disproportionate to team size (1-2 editors, not concurrent writers); Google Docs already exists | Async collaboration via comments + info requests is sufficient for this workflow |
| HTML/webpage generation inside this app | Scope boundary: this is the production workspace, not the publisher | Structured JSON export feeds a separate Claude-powered page generator |
| Public-facing newsletter distribution | SMTP/email delivery, subscriber lists, open rate analytics — none relevant to internal production | Out of scope; separate system |
| Mobile app | This is a desktop production tool used by desk workers | Responsive web is sufficient; native app adds maintenance cost with no gain |
| Rich WYSIWYG editor (TipTap/Slate) | Current markdown + preview approach works; a full WYSIWYG adds bundle size and complexity | Invest in UX polish of existing markdown flow instead |
| AI writing assistance / content generation | Not requested; would change the authorship accountability model (PM is accountable for accuracy) | Keep humans responsible for content; AI is used downstream for formatting only |
| Comment @mentions with email notifications | Nice-to-have but complex (email delivery, mention parsing, notification preferences); Slack integration already covers notification | Use Slack notifications for now; revisit if Slack proves insufficient |
| Per-section revision history | Full-post revision snapshots already cover rollback; per-section diffs are significant complexity | Snapshot-based revision is sufficient for team size |
| Approval workflow customization (configurable stages) | 3-5 users, fixed workflow; configurability adds UI complexity with zero benefit | Hard-code the two-stage PM→Editor approval flow |
| Analytics on newsletter engagement | Out of scope for internal production tool | Not this app's job |

---

## Feature Dependencies

```
Edition management
  → Department organization (editions contain departments)
    → Project cards (departments contain projects)
      → PM self-service (PMs create projects within their department)

Two-step approval
  → PM review step (new: PM confirms accuracy)
    → Editor final approval (already exists, but gated on PM step)
  → Info request workflow (editor unblocks PM before PM can confirm)

Info request workflow
  → Comment threading or separate request model (to-do items for PMs)
    → Targeted Slack notifications (PM gets notified of specific requests)

Jira integration (link import)
  → Jira API access + OAuth or API token (external dependency)
    → Jira project scanner (scanner builds on link import auth/client)

SSO authentication
  → NextAuth.js with Azure AD / Okta provider
    → User provisioning (auto-create users on first SSO login)
      → Department membership assignment (who sees what)

Structured export
  → Edition + project data model (export needs hierarchy)
    → Field schema per project (what fields get exported, in what shape)

Inline (text-anchored) commenting
  → Comment model extension (anchor offset/length or section + position)
    → Editor UI to highlight text and create comment
```

---

## MVP Recommendation for This Milestone

Given the existing foundation, prioritize in this order:

**Must ship (core workflow unlock):**
1. Edition management + department organization — without this, everything else is still a flat list
2. Project cards with status indicators — the primary pain point (losing track of draft status)
3. Two-step approval (PM accuracy + editor final) — the specific workflow this team uses
4. Info request workflow — resolves "unclear ownership" and "scattered feedback" pain
5. SSO authentication — required for multi-PM rollout; password gate doesn't scale

**Should ship (high value, medium effort):**
6. Freeform draft start — removes PM friction; low effort
7. Newsletter-specific status labels — low effort, high clarity gain
8. Structured export — completes the workflow end-to-end; enables downstream automation
9. Inline (Google Docs-style) commenting — addresses "scattered feedback" directly

**Defer (high complexity, lower criticality):**
10. Jira link-based import — high value but external dependency; design in parallel, ship separately
11. Jira project scanner — depends on link import; ship as follow-on

**Explicitly defer forever (anti-features):**
- Real-time co-editing, HTML generation, mobile app, AI writing

---

## Gap Analysis vs. Google Docs (Why Users Leave)

| Google Docs Pain | What This Tool Must Do |
|-----------------|----------------------|
| No status tracking — is this draft done? | Status per project, visible on cards, enforced by workflow gates |
| No clear next-action owner | Every project has exactly one person with next action; surfaced in "My Items" |
| Feedback scattered across email + Slack + doc comments | Info requests live in the tool; Slack notifications point back to tool |
| No department-based organization | Edition > Department > Project hierarchy with role-scoped visibility |
| Manual discovery of newsletter-worthy projects | Jira scanner (deferred) + PM self-service (immediate) |
| Manual copy-paste to build the final webpage | Structured JSON/markdown export |

---

## Sources

- Codebase analysis: `prisma/schema.prisma`, `src/components/ReviewWidget.tsx`, `src/components/CommentSection.tsx`, `src/components/PostEditor.tsx`, `src/components/StatusWidget.tsx`, `src/app/(app)/page.tsx` — HIGH confidence (ground truth of what exists)
- Project requirements: `.planning/PROJECT.md` — HIGH confidence (validated requirements)
- Domain knowledge: Editorial workflow patterns from tools like Contentful, Notion, Linear, CoSchedule, and Google Docs-based workflows — MEDIUM confidence (training data, August 2025 cutoff; core editorial workflow patterns are stable and unlikely to have shifted)
- Two-step approval pattern: Common in regulated content workflows (legal review + editor approval); well-established pattern — HIGH confidence
