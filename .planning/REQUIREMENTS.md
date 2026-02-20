# Requirements: Capabilities Newsletter Editor

**Defined:** 2026-02-19
**Core Value:** Every project draft has a clear status — who owns the next action, what's missing, and what's approved — so nothing falls through the cracks between editor and PMs.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Authorization

- [x] **AUTH-01**: Server actions enforce ownership checks before mutating data
- [x] **AUTH-02**: Role-based access control scopes visibility (PMs see their department, editors see all)

### Authentication

- [ ] **SSO-01**: User can log in via company SSO (Azure AD or Okta)
- [ ] **SSO-02**: New users are auto-provisioned on first SSO login with appropriate role
- [ ] **SSO-03**: Legacy password authentication is removed after SSO migration

### Editions

- [x] **EDIT-01**: Editor can create a newsletter edition (e.g., "Q1 2026 Capabilities")
- [x] **EDIT-02**: Editor can view all editions with progress summary
- [x] **EDIT-03**: Edition has a status lifecycle (draft → in progress → published)

### Departments

- [x] **DEPT-01**: Editor can create departments within an edition
- [x] **DEPT-02**: PMs are assigned to departments and see only their department's projects
- [x] **DEPT-03**: Editor can view all departments and their project status at a glance

### Projects

- [x] **PROJ-01**: Editor or PM can create a project within a department
- [x] **PROJ-02**: Project can start as a freeform rough summary (couple of sentences) before being structured
- [x] **PROJ-03**: Project card shows status indicator (who needs to act, what's missing)
- [x] **PROJ-04**: Project card board view shows at-a-glance status of all projects in an edition
- [x] **PROJ-05**: Project content can be progressively structured into sections when ready
- [x] **PROJ-06**: Newsletter-specific status labels replace generic ones (Waiting for Info, PM Review, Editor Approved, etc.)

### Commenting

- [x] **CMNT-01**: User can highlight text in the editor and leave an inline comment (Google Docs-style)
- [x] **CMNT-02**: Comments support threaded replies
- [x] **CMNT-03**: Comments can be resolved/dismissed to prevent stale feedback pile-up
- [x] **CMNT-04**: Existing section-scoped comments continue to work alongside inline comments

### Info Requests

- [ ] **INFO-01**: Editor can create specific info requests on a project (e.g., "Need project outcomes", "Clarify team size")
- [ ] **INFO-02**: PM sees clear action items — which info requests need their response
- [ ] **INFO-03**: Info requests are tracked and closeable (resolved when answered)
- [ ] **INFO-04**: PM receives targeted Slack notification when info is requested

### Approval Workflow

- [ ] **APPR-01**: PM can confirm project accuracy (first approval step)
- [ ] **APPR-02**: Editor can give final approval only after PM has confirmed accuracy
- [ ] **APPR-03**: Approved content is locked from editing unless approval is explicitly revoked
- [ ] **APPR-04**: Status transitions are enforced server-side (not just UI gates)

### Export

- [ ] **EXPT-01**: Editor can export a finalized edition as structured JSON/markdown
- [ ] **EXPT-02**: Export includes full project hierarchy (edition → departments → projects with sections)
- [ ] **EXPT-03**: Export format is designed for downstream Claude webpage generation

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Jira Integration

- **JIRA-01**: User can paste a Jira epic link to auto-populate project fields from epic + linked tasks
- **JIRA-02**: Bot scans recently completed Jira epics and suggests newsletter candidates
- **JIRA-03**: Jira-sourced data is imported as a point-in-time snapshot (not live sync)

**Note:** JIRA-01 and JIRA-03 are implemented in Phase 6 of the roadmap. PROJECT.md explicitly lists Jira link-based import as a v1 feature. These requirements should be moved to v1 when Phase 6 planning begins. JIRA-02 (project scanner bot) remains v2.

### Enhanced Notifications

- **NOTF-01**: In-app notification center showing pending actions
- **NOTF-02**: Email digest of pending actions for PMs who miss Slack notifications
- **NOTF-03**: Configurable notification preferences per user

### Advanced Commenting

- **ACMT-01**: @mention users in comments to tag specific people
- **ACMT-02**: Comment activity summary per project (how many open, resolved, unread)

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Real-time collaborative editing (simultaneous cursors) | Architecture complexity disproportionate to team size; async collaboration via comments is sufficient |
| HTML/webpage generation | This is the production workspace, not the publisher; structured export feeds a separate Claude-powered generator |
| Public newsletter distribution (email, subscribers) | Out of scope for internal production tool |
| Mobile app | Desktop production tool; responsive web is sufficient |
| AI writing assistance / content generation | PMs are accountable for accuracy; AI used downstream for formatting only |
| Per-section revision history | Full-post revision snapshots already cover rollback needs |
| Configurable approval stages | Fixed two-step workflow for 3-5 users; configurability adds complexity with zero benefit |
| Analytics on newsletter engagement | Not this app's job |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| AUTH-01 | Phase 0 | Complete |
| AUTH-02 | Phase 0 | Complete |
| SSO-01 | Phase 2 | Pending |
| SSO-02 | Phase 2 | Pending |
| SSO-03 | Phase 2 | Pending |
| EDIT-01 | Phase 1 | Complete |
| EDIT-02 | Phase 1 | Complete |
| EDIT-03 | Phase 1 | Complete |
| DEPT-01 | Phase 1 | Complete |
| DEPT-02 | Phase 3 | Complete |
| DEPT-03 | Phase 3 | Complete |
| PROJ-01 | Phase 1 | Complete |
| PROJ-02 | Phase 4 | Complete |
| PROJ-03 | Phase 3 | Complete |
| PROJ-04 | Phase 3 | Complete |
| PROJ-05 | Phase 4 | Complete |
| PROJ-06 | Phase 1 | Complete |
| CMNT-01 | Phase 4 | Complete |
| CMNT-02 | Phase 4 | Complete |
| CMNT-03 | Phase 4 | Complete |
| CMNT-04 | Phase 3 | Complete |
| INFO-01 | Phase 5 | Pending |
| INFO-02 | Phase 5 | Pending |
| INFO-03 | Phase 5 | Pending |
| INFO-04 | Phase 5 | Pending |
| APPR-01 | Phase 5 | Pending |
| APPR-02 | Phase 5 | Pending |
| APPR-03 | Phase 5 | Pending |
| APPR-04 | Phase 5 | Pending |
| EXPT-01 | Phase 7 | Pending |
| EXPT-02 | Phase 7 | Pending |
| EXPT-03 | Phase 7 | Pending |

**Coverage:**
- v1 requirements: 32 total
- Mapped to phases: 32
- Unmapped: 0

**Phase 6 note:** Phase 6 (Jira Integration) implements the link-based import feature from PROJECT.md. The corresponding JIRA-01/JIRA-03 requirements are currently listed as v2 above. They will be moved to v1 and formally mapped to Phase 6 when Phase 6 planning begins.

---
*Requirements defined: 2026-02-19*
*Last updated: 2026-02-19 — traceability populated after roadmap creation*
