# Phase 4: Two-Step Approval Workflow - Context

**Gathered:** 2026-02-20
**Status:** Ready for planning

<domain>
## Phase Boundary

Implement PM-then-editor two-step approval, info requests for specific PM action items, edit locking on approval, and approval-related notifications. Uses the ApprovalStep model scaffolded in Phase 1. No changes to the editor itself (that's Phase 3).

</domain>

<decisions>
## Implementation Decisions

### Approval flow mechanics
- PM confirms accuracy via per-section checkboxes — each section must be checked off
- Editor gives final approval only after all sections are PM-confirmed
- Editor can revoke approval and send back for rework — mandatory reason/comment required
- Edit lock is automatic on editor approval — content locks when approved, must be explicitly unlocked to edit again
- PMs can edit text directly in the editor (collaborative editing between editor and PM is normal)

### Info requests UX
- Editors can create info requests at section level OR project level (both options available)
- PM sees info requests as action items on their dashboard AND as a banner on the project page
- PM responds by replying inline on the info request (like replying to a comment)
- Any editor can close any info request (not just the creator)

### Notifications and visibility
- Approval status shown as a visual progress step indicator: Step 1: PM Confirm [check] -> Step 2: Editor Approve [pending]
- No approval timeline/audit trail on the project page — history lives in the existing activity feed
- Slack notification events: Claude's discretion on which events trigger notifications

### Claude's Discretion
- Whether PM auto-confirms when all section checkboxes are checked, or needs an explicit submit action
- Which Slack events trigger notifications (recommend: PM confirms, editor approves, editor revokes, info request created)
- Edit lock UX — how the locked state looks, how unlock works
- Info request data model — whether to extend existing Comment model or use a new model
- How section-level info requests link to specific sections visually

</decisions>

<specifics>
## Specific Ideas

- Section checkboxes for PM confirmation gives granular accountability — PM explicitly signs off on each piece of content
- Revoke-with-reason prevents arbitrary rejection — editor must explain what needs fixing, which feeds into the info request system
- The collaborative nature of editing is important: PMs and editors frequently work together on the same content

</specifics>

<deferred>
## Deferred Ideas

- Invite external people to edit projects — needs a sharing/collaboration model (invitees, permissions). Future phase.

</deferred>

---

*Phase: 04-two-step-approval-workflow*
*Context gathered: 2026-02-20*
