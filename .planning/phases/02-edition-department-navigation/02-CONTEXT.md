# Phase 2: Edition and Department Navigation - Context

**Gathered:** 2026-02-20
**Status:** Ready for planning

<domain>
## Phase Boundary

Organize the app around newsletter editions. Editors get a bird's-eye kanban board of all departments and projects within an edition. PMs get a focused dashboard showing their departments' projects and action items. Edition creation, switching, and lifecycle management for editors. No new data models — this phase builds UI and navigation on top of the Edition > Department > Project hierarchy from Phase 1.

</domain>

<decisions>
## Implementation Decisions

### Edition overview layout
- Kanban board as the default view — columns represent departments, project cards stacked vertically within each column
- View toggle button to switch between kanban board and grouped list view (both implementations needed)
- Department column headers show: PM name + status counts (e.g., "2 draft, 1 in review, 1 approved")
- No drag-and-drop between departments — projects belong to their department, reassignment doesn't make sense
- Clicking a project card navigates directly to the project editor page (/projects/[id])

### Project card design
- Medium density: title, status badge, owner name, action hint
- Action hint uses colored dot + short text (e.g., red dot "Blocked", amber dot "Waiting for PM", green dot "Ready for review")
- Cards are clickable — navigate to project editor on click

### PM landing experience
- PM sees a focused dashboard, not the edition board
- Top section: action items (projects needing PM attention)
- Action items triggered by: status-based conditions (draft = PM needs to write, waiting_for_info = PM needs to respond). Comment-based action items (unresolved comments directed at PM) deferred to Phase 3 — Comment model lacks resolved field, InlineComment with resolved arrives in Phase 3.
- Below action items: full project list for their department(s)
- Strictly their department(s) — PMs see zero information about other departments
- If a PM is assigned to multiple departments (across different editions), show all their departments grouped by edition

### Edition lifecycle UX
- Simple form to create an edition: name + optional description. Departments added after creation.
- Multiple editions can be active simultaneously — no restriction to one at a time
- Persistent dropdown in the top navigation header to switch between editions (no separate /editions page needed)
- Published editions are editable but visually marked as published (corrections allowed, historical record maintained)

### Claude's Discretion
- Action hint logic: how to derive the colored dot + text from the existing ProjectStatus values
- Exact card layout and spacing within kanban columns
- Grouped list view implementation details (collapsible sections, sorting)
- Loading states and empty states for the board and PM dashboard
- How to handle editions with zero departments (empty state)
- Edition dropdown behavior when there are many editions (scrollable, searchable, etc.)

</decisions>

<specifics>
## Specific Ideas

- Kanban columns = departments (not statuses) — this is a department-centric board, not a status-centric workflow board
- The view toggle (kanban vs grouped list) is important — user wants to compare both layouts and may iterate on preference
- PM dashboard should feel action-oriented: "here's what needs your attention" at the top, not just a list of projects

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 02-edition-department-navigation*
*Context gathered: 2026-02-20*
