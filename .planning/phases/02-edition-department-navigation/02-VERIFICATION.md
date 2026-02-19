---
phase: 02-edition-department-navigation
verified: 2026-02-20T00:00:00Z
status: passed
score: 16/16 must-haves verified
re_verification: false
---

# Phase 2: Edition & Department Navigation Verification Report

**Phase Goal:** The app is organized around newsletter editions; editors see all departments and projects at a glance; PMs land on their department with clear action items
**Verified:** 2026-02-20
**Status:** PASSED
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| #  | Truth | Status | Evidence |
|----|-------|--------|----------|
| 1  | ProjectCard shows a colored dot + short text action hint derived from ProjectStatus | VERIFIED | `ACTION_HINTS[status]` used in ProjectCard.tsx L22-53; dot rendered via `hint.dotColor` + `hint.text` |
| 2  | Edition switcher dropdown appears in the sidebar for editors, fetching from /api/editions | VERIFIED | Sidebar.tsx L44-48 conditionally renders `<EditionSwitcher>` for `user.role === 'editor'`; EditionSwitcher.tsx L23 fetches `/api/editions` on mount |
| 3  | Editors landing on / are redirected to the most recent active edition board | VERIFIED | page.tsx L11-24: PMs redirect to `/dashboard`; editors query latest non-published edition and `redirect('/editions/${latestEdition.id}')` |
| 4  | PMs landing on / are redirected to /dashboard | VERIFIED | page.tsx L11-13: `if (user.role === 'pm') redirect('/dashboard')` |
| 5  | Editors can create an edition via a simple name + description form | VERIFIED | CreateEditionForm.tsx fully implemented; form calls `createEdition` server action, navigates to new edition on success |
| 6  | Editor navigating to /editions/[id] sees a kanban board with departments as columns and project cards | VERIFIED | EditionBoard.tsx maps departments to `<DepartmentColumn>`; DepartmentColumn.tsx maps projects to `<ProjectCard>` |
| 7  | Each department column header shows PM name and status counts | VERIFIED | DepartmentColumn.tsx L12-29: renders PM name (or "No PM assigned") and non-zero status counts string |
| 8  | View toggle switches between kanban board and grouped list view without page reload | VERIFIED | editions/[id]/page.tsx L111-131: Link-based toggle with `?view=kanban` / `?view=list`; conditionally renders `<EditionBoard>` or `<EditionListView>` |
| 9  | Clicking a project card navigates to /projects/[id] | VERIFIED | ProjectCard.tsx L25-26: wrapped in `<Link href={'/projects/${project.id}'}>`; list view rows also link to `/projects/${project.id}` |
| 10 | Edition with zero departments shows empty state | VERIFIED | editions/[id]/page.tsx L137-161: `totalDepartments === 0` branch renders centered empty state with icon |
| 11 | Department with zero projects shows a subtle empty message | VERIFIED | DepartmentColumn.tsx L35-38: "No projects yet" text when `department.projects.length === 0` |
| 12 | Published editions are visually marked as published | VERIFIED | editions/[id]/page.tsx L86-89: `editionStatus === 'published'` renders banner "Published edition — corrections allowed" |
| 13 | PM landing on /dashboard sees action items at the top | VERIFIED | dashboard/page.tsx L122-181: Action Items section renders before full project list; items filtered by `ACTION_STATUSES` and sorted by urgency |
| 14 | Action items are projects in draft, waiting_for_info, or pm_review statuses | VERIFIED | dashboard/page.tsx L23, L77-94: `ACTION_STATUSES = ['draft', 'waiting_for_info', 'pm_review']` with urgency sort |
| 15 | PM sees zero information about departments they are not assigned to | VERIFIED | dashboard/page.tsx L34-47: `prisma.department.findMany({ where: { pmId: user.id } })` — no global project queries exist |
| 16 | Each project in the dashboard shows the action hint (colored dot + text) | VERIFIED | dashboard/page.tsx L140-168 (action items) uses `ACTION_HINTS[status]`; L238-246 (full list) uses `<ProjectCard>` which renders action hints |

**Score:** 16/16 truths verified

---

## Required Artifacts

### Plan 01 Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/lib/constants.ts` | ACTION_HINTS mapping all 6 ProjectStatus values | VERIFIED | L67-74: all 6 statuses mapped with dotColor, color, text |
| `src/app/api/editions/route.ts` | GET endpoint returning edition list | VERIFIED | L5-20: authenticated GET, queries editions with id/name/status/_count |
| `src/components/EditionSwitcher.tsx` | Client dropdown for switching between editions | VERIFIED | 113 lines; fetches `/api/editions`, renders dropdown with outside-click dismiss, navigates via `router.push` |
| `src/components/CreateEditionForm.tsx` | Client form for creating editions | VERIFIED | 78 lines; calls `createEdition` server action, loading/error states, navigates on success |
| `src/components/ProjectCard.tsx` | Project card with title, status badge, owner, action hint | VERIFIED | 60 lines; renders all four elements, `ACTION_HINTS[status]` drives colored dot + text |
| `src/app/(app)/page.tsx` | Role-based redirect | VERIFIED | 41 lines; PM -> `/dashboard`, editor -> `/editions/${latestEdition.id}`, no editions -> CreateEditionForm |

### Plan 02 Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/app/(app)/editions/[id]/page.tsx` | Edition board page with data fetching and view toggle | VERIFIED | 170 lines (min_lines: 40); single Prisma query with nested includes, view toggle, empty states, PM redirect |
| `src/components/EditionBoard.tsx` | Kanban board layout | VERIFIED | 16 lines; maps departments to `<DepartmentColumn>`, `flex gap-4 overflow-x-auto` for horizontal scroll |
| `src/components/DepartmentColumn.tsx` | Single kanban column with header and project cards | VERIFIED | 47 lines; PM name, status counts string, `<ProjectCard>` per project, empty state |
| `src/components/EditionListView.tsx` | Grouped list view with collapsible sections | VERIFIED | 145 lines; client component, useState for expand/collapse, ACTION_HINTS used in rows |

### Plan 03 Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/app/(app)/dashboard/page.tsx` | PM dashboard with action items and department project list | VERIFIED | 258 lines (min_lines: 60); pmId-scoped query, action items with urgency sort, edition-grouped full list, ProjectCard used |

---

## Key Link Verification

### Plan 01 Key Links

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `ProjectCard.tsx` | `src/lib/constants.ts` | imports ACTION_HINTS | VERIFIED | L3: `import { ACTION_HINTS, ... } from '@/lib/constants'`; L22: `ACTION_HINTS[status]` |
| `EditionSwitcher.tsx` | `src/app/api/editions/route.ts` | fetch /api/editions | VERIFIED | L23: `fetch('/api/editions')` with response `.then((data: Edition[]) => setEditions(data))` |
| `Sidebar.tsx` | `EditionSwitcher.tsx` | renders EditionSwitcher for editors | VERIFIED | L6: import; L44-48: conditional render `{user.role === 'editor' && <EditionSwitcher>}` |

### Plan 02 Key Links

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `editions/[id]/page.tsx` | `prisma.edition.findUnique` | Server component data fetching | VERIFIED | L43-60: `prisma.edition.findUnique` with full nested includes |
| `EditionBoard.tsx` | `DepartmentColumn.tsx` | Maps departments to DepartmentColumn | VERIFIED | L2: import; L11-13: `departments.map((dept) => <DepartmentColumn>)` |
| `DepartmentColumn.tsx` | `ProjectCard.tsx` | Maps projects to ProjectCard | VERIFIED | L4: import; L40-42: `department.projects.map((project) => <ProjectCard>)` |

### Plan 03 Key Links

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `dashboard/page.tsx` | `prisma.department.findMany` | pmId filter | VERIFIED | L34-47: `prisma.department.findMany({ where: { pmId: user.id } })` |
| `dashboard/page.tsx` | `ProjectCard.tsx` | Renders project cards with action hints | VERIFIED | L5: import; L240-245: `<ProjectCard project={project} showDepartment={dept.name} />` |
| `dashboard/page.tsx` | `src/lib/constants.ts` | Uses ACTION_HINTS for action item highlighting | VERIFIED | L7: import ACTION_HINTS; L140: `ACTION_HINTS[status]` used for dot + text in action items |

---

## Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| DEPT-02 | 02-03 | PMs are assigned to departments and see only their department's projects | SATISFIED | dashboard/page.tsx L34-47: `prisma.department.findMany({ where: { pmId: user.id } })`; no global project queries exist in file |
| DEPT-03 | 02-02 | Editor can view all departments and their project status at a glance | SATISFIED | editions/[id]/page.tsx fetches all departments; EditionBoard renders all as columns; DepartmentColumn shows PM name + status counts |
| PROJ-03 | 02-01, 02-03 | Project card shows status indicator (who needs to act, what's missing) | SATISFIED | ProjectCard.tsx renders colored dot + action text via ACTION_HINTS; used in ProjectCard, EditionListView rows, and dashboard action items |
| PROJ-04 | 02-02 | Project card board view shows at-a-glance status of all projects in an edition | SATISFIED | EditionBoard kanban renders ProjectCard per project; DepartmentColumn shows status counts in column header |

All 4 requirement IDs (DEPT-02, DEPT-03, PROJ-03, PROJ-04) are accounted for. No orphaned requirements found.

---

## Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `CreateEditionForm.tsx` | 42, 57 | `placeholder=` attribute on inputs | Info | HTML input placeholder attributes — not code stubs, correct usage |
| `constants.ts` | 101-103 | `placeholder:` in DEFAULT_SECTIONS | Info | Data property for section templates — not code stubs, pre-existing from Phase 1 |

No blockers or warnings found. The `placeholder` occurrences are all legitimate HTML/data usage, not code stubs.

---

## Human Verification Required

### 1. EditionSwitcher Outside-Click Dismissal

**Test:** Open the EditionSwitcher dropdown in the sidebar, then click elsewhere on the page.
**Expected:** Dropdown closes without page navigation.
**Why human:** Click-outside behavior with `useRef` cannot be verified by static grep.

### 2. Edition Board Horizontal Scroll

**Test:** Navigate to an edition with 5+ departments on a standard viewport.
**Expected:** Department columns overflow horizontally and a scrollbar appears; all columns are accessible by scrolling right.
**Why human:** CSS overflow behavior requires a real browser render.

### 3. PM Dashboard Urgency Sort Visual Verification

**Test:** As a PM, navigate to /dashboard with projects in multiple action states.
**Expected:** Projects with `waiting_for_info` appear at the top, followed by `pm_review`, then `draft`.
**Why human:** Data-driven ordering requires a seeded database to confirm visually.

### 4. View Toggle Preserves URL State

**Test:** Click "List" toggle on an edition board, copy the URL, and open in a new tab.
**Expected:** Page opens in list view, not kanban.
**Why human:** URL-based view state requires browser interaction to verify.

---

## Gaps Summary

No gaps. All 16 observable truths are verified. All 11 artifacts pass all three levels (exists, substantive, wired). All 8 key links are confirmed in the actual code. All 4 requirement IDs (DEPT-02, DEPT-03, PROJ-03, PROJ-04) have implementation evidence. All 5 commits documented in SUMMARYs exist in git history. Zero blocker anti-patterns found.

---

_Verified: 2026-02-20_
_Verifier: Claude (gsd-verifier)_
