# Phase 2: Edition and Department Navigation - Research

**Researched:** 2026-02-20
**Domain:** Next.js App Router UI (kanban board, role-based dashboards, edition navigation)
**Confidence:** HIGH

## Summary

Phase 2 builds the primary navigation experience on top of the Edition > Department > Project data hierarchy established in Phase 1. The existing codebase already has all server actions (createEdition, createDepartment, assignPM), the Prisma schema, constants (ProjectStatus labels/colors), and PM department scoping logic. What does NOT exist yet: an edition overview page (kanban or list view), a PM-focused dashboard, an edition switcher in the header, or project cards with action hints. All routes currently live under /projects with a flat list view.

This phase is entirely UI and navigation work. No new Prisma models are needed. No new server actions are needed for core functionality (createEdition, createDepartment already exist), though a few new API routes for client-side data fetching will be needed. The main technical challenge is the kanban board layout (horizontal scrolling department columns), the role-based routing (editors land on edition board, PMs land on action-item dashboard), and deriving action hints from the existing ProjectStatus values without adding new fields.

**Primary recommendation:** Build the edition board page at /editions/[id] with both kanban and list views as server components that fetch edition data with departments and projects. Add an edition switcher dropdown to the app layout. Redirect the dashboard (/) to role-appropriate views — editors see the most recent active edition's board, PMs see their focused dashboard with action items.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Kanban board as the default view -- columns represent departments, project cards stacked vertically within each column
- View toggle button to switch between kanban board and grouped list view (both implementations needed)
- Department column headers show: PM name + status counts (e.g., "2 draft, 1 in review, 1 approved")
- No drag-and-drop between departments -- projects belong to their department, reassignment doesn't make sense
- Clicking a project card navigates directly to the project editor page (/projects/[id])
- Medium density cards: title, status badge, owner name, action hint
- Action hint uses colored dot + short text (e.g., red dot "Blocked", amber dot "Waiting for PM", green dot "Ready for review")
- PM sees a focused dashboard, not the edition board
- Top section: action items (projects needing PM attention)
- Action items triggered by: status-based conditions (draft = PM needs to write, waiting_for_info = PM needs to respond) AND projects with unresolved comments directed at the PM
- Below action items: full project list for their department(s)
- Strictly their department(s) -- PMs see zero information about other departments
- If a PM is assigned to multiple departments (across different editions), show all their departments grouped by edition
- Simple form to create an edition: name + optional description. Departments added after creation.
- Multiple editions can be active simultaneously -- no restriction to one at a time
- Persistent dropdown in the top navigation header to switch between editions (no separate /editions page needed)
- Published editions are editable but visually marked as published (corrections allowed, historical record maintained)

### Claude's Discretion
- Action hint logic: how to derive the colored dot + text from the existing ProjectStatus values
- Exact card layout and spacing within kanban columns
- Grouped list view implementation details (collapsible sections, sorting)
- Loading states and empty states for the board and PM dashboard
- How to handle editions with zero departments (empty state)
- Edition dropdown behavior when there are many editions (scrollable, searchable, etc.)

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| DEPT-02 | PMs are assigned to departments and see only their department's projects | PM department scoping already implemented in projects/page.tsx and dashboard. This phase extends it to the PM dashboard with action items and strict department isolation. The pattern `prisma.department.findMany({ where: { pmId: user.id } })` is established. |
| DEPT-03 | Editor can view all departments and their project status at a glance | The edition board (kanban + list view) directly addresses this. Editors see all departments as columns with project cards showing status badges and action hints. |
| PROJ-03 | Project card shows status indicator (who needs to act, what's missing) | Action hint system with colored dots derived from ProjectStatus values. Mapping: draft = "PM: Write content", waiting_for_info = "PM: Respond", pm_review = "PM: Review", editor_review = "Editor: Review", approved = "Done", published = "Published". |
| PROJ-04 | Project card board view shows at-a-glance status of all projects in an edition | The kanban board view with department columns, project cards with status badges and action hints, and department header status counts directly addresses this. |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| next | ^14.2.0 | App Router, server components, layouts | Already in stack; layouts persist across navigation (partial rendering) |
| react | ^18.3.0 | UI components, useState for view toggle | Already in stack |
| tailwindcss | ^3.4.4 | All styling including kanban layout | Already in stack |
| clsx | ^2.1.1 | Conditional CSS class composition | Already in stack; used for active states and conditional styling |
| date-fns | ^3.6.0 | Date formatting | Already in stack |
| @prisma/client | ^5.22.0 | Database queries for edition/department/project data | Already in stack |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| (none new) | - | - | No new dependencies needed for this phase |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Pure Tailwind kanban | @hello-pangea/dnd (drag-and-drop) | Decision explicitly excludes drag-and-drop; Tailwind flex layout is sufficient |
| CSS Grid kanban | Tailwind Flexbox | Flexbox is better for horizontal scrolling columns; grid-based layouts require workarounds for horizontal overflow |

**Installation:**
```bash
# No new packages needed. All dependencies are already installed.
```

## Architecture Patterns

### Recommended Project Structure
```
src/
├── app/(app)/
│   ├── layout.tsx                     # MODIFY: Add EditionSwitcher to header area
│   ├── page.tsx                       # MODIFY: Role-based redirect (editor -> edition board, PM -> dashboard)
│   ├── editions/
│   │   └── [id]/
│   │       └── page.tsx               # NEW: Edition board (kanban + list view toggle)
│   └── dashboard/
│       └── page.tsx                   # NEW: PM-focused dashboard with action items
├── app/api/
│   └── editions/
│       └── route.ts                   # NEW: API route for edition list (used by EditionSwitcher client component)
├── components/
│   ├── EditionSwitcher.tsx            # NEW: Dropdown for switching editions (client component)
│   ├── EditionBoard.tsx               # NEW: Kanban board layout (server or client component)
│   ├── DepartmentColumn.tsx           # NEW: Single kanban column (department + project cards)
│   ├── ProjectCard.tsx                # NEW: Medium-density project card with action hint
│   ├── EditionListView.tsx            # NEW: Grouped list view alternative to kanban
│   ├── PMDashboard.tsx                # NEW: PM action items + project list (could be inline in page)
│   └── CreateEditionForm.tsx          # NEW: Simple edition creation form (client component)
│   └── Sidebar.tsx                    # MODIFY: Minor updates if needed
└── lib/
    ├── constants.ts                   # MODIFY: Add ACTION_HINT_MAP for status -> action hint mapping
    └── actions/
        └── editions.ts                # EXISTS: createEdition, updateEdition, changeEditionStatus already built
```

### Pattern 1: Role-Based Landing Page via Server Component Redirect
**What:** The root page (/) checks user role and redirects to the appropriate view.
**When to use:** When editors and PMs need fundamentally different landing experiences.
**Example:**
```typescript
// src/app/(app)/page.tsx (server component)
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  if (user.role === 'editor') {
    // Find most recent active (non-published) edition, or latest overall
    const latestEdition = await prisma.edition.findFirst({
      where: { status: { not: 'published' } },
      orderBy: { updatedAt: 'desc' },
    });
    if (latestEdition) {
      redirect(`/editions/${latestEdition.id}`);
    }
    // If no editions exist, show edition creation prompt
    // (render inline rather than redirect)
  }

  // PM: redirect to their focused dashboard
  redirect('/dashboard');
}
```
**Confidence:** HIGH -- `redirect()` from `next/navigation` is the standard Next.js App Router pattern for server-side redirects.

### Pattern 2: Kanban Board Layout with Flexbox + Horizontal Scroll
**What:** Departments as horizontal columns, each containing vertically stacked project cards. Horizontal scrolling when columns overflow the viewport.
**When to use:** The edition overview page for editors.
**Example:**
```typescript
// Kanban board container
<div className="flex gap-4 overflow-x-auto pb-4 min-h-0">
  {departments.map((dept) => (
    <div key={dept.id} className="flex-shrink-0 w-72 flex flex-col bg-gray-50 rounded-lg">
      {/* Column header */}
      <div className="px-3 py-2 border-b border-gray-200">
        <div className="font-medium text-sm text-gray-900">{dept.name}</div>
        <div className="text-xs text-gray-500">
          {dept.pm?.name || 'No PM assigned'} · {statusCountsString}
        </div>
      </div>
      {/* Cards */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {dept.projects.map((project) => (
          <ProjectCard key={project.id} project={project} />
        ))}
      </div>
    </div>
  ))}
</div>
```
**Confidence:** HIGH -- Flexbox with `overflow-x-auto` and `flex-shrink-0` on columns is the standard approach for horizontally scrolling kanban boards. Grid-based approaches require workarounds for horizontal overflow. The Tailwind CSS documentation and multiple community implementations confirm this pattern.

### Pattern 3: Edition Switcher as Client Component in Layout
**What:** A dropdown in the app layout header that fetches editions and allows switching between them. The layout passes the current edition context to children.
**When to use:** Persistent across all pages, always visible in the header/nav area.
**Example:**
```typescript
// src/components/EditionSwitcher.tsx ('use client')
// Fetches editions from /api/editions
// Renders a dropdown with edition names + status badges
// On selection: router.push(`/editions/${selectedId}`)

// src/app/(app)/layout.tsx
// Sidebar stays on the left; EditionSwitcher goes in a top bar area
// OR integrate EditionSwitcher into the Sidebar component
```
**Important:** The current layout has Sidebar (left) + main content. The edition switcher should go in the Sidebar component (above the nav items) or in a new top header bar within the main content area. The Sidebar is already a client component, so adding a dropdown there is natural.

**Confidence:** HIGH -- Client component in layout is the standard Next.js pattern. The Sidebar is already 'use client' and has access to `useRouter`.

### Pattern 4: Action Hint Derivation from ProjectStatus
**What:** Map each ProjectStatus to a colored dot and short action text, indicating who needs to act.
**When to use:** On every project card.
**Recommended mapping:**

```typescript
// src/lib/constants.ts
export const ACTION_HINTS: Record<ProjectStatus, { color: string; text: string; dotColor: string }> = {
  draft:            { dotColor: 'bg-amber-500', color: 'text-amber-700', text: 'PM: Write content' },
  waiting_for_info: { dotColor: 'bg-red-500',   color: 'text-red-700',   text: 'PM: Respond to request' },
  pm_review:        { dotColor: 'bg-blue-500',  color: 'text-blue-700',  text: 'PM: Review accuracy' },
  editor_review:    { dotColor: 'bg-purple-500', color: 'text-purple-700', text: 'Editor: Review' },
  approved:         { dotColor: 'bg-emerald-500', color: 'text-emerald-700', text: 'Ready' },
  published:        { dotColor: 'bg-gray-400',  color: 'text-gray-500',  text: 'Published' },
};
```

**Rationale:**
- `draft` = amber: PM needs to write content (action is on PM)
- `waiting_for_info` = red: PM must respond (blocked, urgent)
- `pm_review` = blue: PM needs to verify accuracy
- `editor_review` = purple: Editor needs to review (distinguishes from PM actions)
- `approved` = green: No action needed, ready
- `published` = gray: Terminal state

**Confidence:** HIGH -- These are pure derivations from existing ProjectStatus values. No new fields or database queries needed. The color scheme follows the existing PROJECT_STATUS_COLORS pattern in constants.ts.

### Pattern 5: PM Dashboard with Action Items Query
**What:** Query projects that need the PM's attention based on status conditions and unresolved comments directed at them.
**When to use:** The PM dashboard top section.
**Example:**
```typescript
// Action items for PM: projects in their departments where:
// 1. status is 'draft' (PM needs to write) OR
// 2. status is 'waiting_for_info' (PM needs to respond) OR
// 3. status is 'pm_review' (PM needs to review accuracy) OR
// 4. Project has unresolved comments by editors/others (future: inline comments)
const pmDepartmentIds = pmDepartments.map(d => d.id);

const actionItems = await prisma.project.findMany({
  where: {
    departmentId: { in: pmDepartmentIds },
    OR: [
      { status: { in: ['draft', 'waiting_for_info', 'pm_review'] } },
      {
        comments: {
          some: {
            authorId: { not: currentUser.id },
            // Note: Comment model has no 'resolved' field yet.
            // For now, use recent comments (created in last 7 days) as proxy.
            // Phase 3 adds InlineComment with 'resolved' field.
          },
        },
      },
    ],
  },
  orderBy: { updatedAt: 'desc' },
  include: {
    owner: true,
    department: { include: { edition: true } },
  },
});
```

**Important caveat:** The existing `Comment` model does NOT have a `resolved` field. Only `InlineComment` (scaffolded for Phase 3) has `resolved`. For Phase 2, the action items should focus on status-based conditions. Comment-based action items can use a heuristic (recent comments not by the PM) or be deferred to Phase 3 when InlineComment with `resolved` is active.

**Confidence:** HIGH for status-based action items. MEDIUM for comment-based action items (Comment model lacks resolved field).

### Pattern 6: Grouped List View with Collapsible Sections
**What:** Alternative to kanban -- departments as collapsible sections, projects as rows within each section.
**When to use:** When the user toggles from kanban to list view on the edition page.
**Example:**
```typescript
// EditionListView.tsx
// Each department is a collapsible section (details/summary or useState toggle)
// Projects listed as table rows or card rows within each section
// Sort within department: by status priority, then by updatedAt desc
// Department header shows same info as kanban column header (PM name, status counts)

<div className="space-y-4">
  {departments.map((dept) => (
    <div key={dept.id} className="card">
      <button
        onClick={() => toggleDept(dept.id)}
        className="w-full px-4 py-3 flex items-center justify-between"
      >
        <div>
          <span className="font-medium text-sm">{dept.name}</span>
          <span className="text-xs text-gray-500 ml-2">
            {dept.pm?.name} · {dept.projects.length} projects
          </span>
        </div>
        <ChevronIcon expanded={expanded.has(dept.id)} />
      </button>
      {expanded.has(dept.id) && (
        <div className="divide-y divide-gray-100">
          {dept.projects.map((project) => (
            <ProjectListRow key={project.id} project={project} />
          ))}
        </div>
      )}
    </div>
  ))}
</div>
```
**Confidence:** HIGH -- standard React pattern with useState for collapse state.

### Anti-Patterns to Avoid

- **Do NOT put edition ID in cookies or global state:** Use URL-based edition context (`/editions/[id]`). This is the Next.js App Router way -- each page knows its context from URL params. Cookies are for auth only.
- **Do NOT create a separate /editions listing page:** The user explicitly decided against this. Edition switching happens via the persistent dropdown in the nav header, not a dedicated page.
- **Do NOT implement drag-and-drop:** Explicitly excluded by user decision. Projects belong to their department; reassignment is not a kanban operation.
- **Do NOT add new Prisma models:** Phase 2 is UI-only. All needed models exist from Phase 1.
- **Do NOT query all editions' full project data for the switcher:** The EditionSwitcher dropdown only needs edition names and statuses, not the full project hierarchy. Use a lightweight query.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Horizontal scroll with shadow hints | Custom scroll listeners + fade effects | `overflow-x-auto` with Tailwind + optional CSS scroll-shadow | Browser-native scrolling is reliable; custom scroll handlers are brittle |
| Status count aggregation | Client-side counting in components | Prisma `_count` or `groupBy` in server component | Server-side computation is more efficient and avoids hydration mismatches |
| View persistence (kanban vs list) | localStorage-based state | URL query parameter `?view=kanban` or `?view=list` | URL-based state is shareable, bookmarkable, and works with server components |
| Edition creation modal | Custom modal implementation | Inline form or Next.js route-based dialog | The user specified "simple form" -- a modal adds unnecessary complexity |

## Common Pitfalls

### Pitfall 1: Sidebar Edition Switcher and Server Component Data Fetching
**What goes wrong:** The Sidebar is a client component ('use client'). It cannot directly call Prisma or use server-side data fetching. If you try to fetch editions inside the Sidebar, you need either a client-side fetch or prop drilling from the layout.
**Why it happens:** Client components in Next.js cannot use server-only modules (Prisma).
**How to avoid:** Create an `/api/editions` API route (same pattern as the existing `/api/departments` route) that returns the edition list. The EditionSwitcher client component fetches from this API endpoint on mount. Alternatively, pass editions as props from the layout (which is a server component) to the Sidebar.
**Warning signs:** Import errors referencing Prisma in a 'use client' component.
**Recommendation:** Use the API route approach for consistency with the existing `/api/departments` pattern. The layout passes edition data as serialized props to the Sidebar/EditionSwitcher.

### Pitfall 2: N+1 Queries on the Edition Board
**What goes wrong:** If departments and projects are fetched separately (one query per department, one per project), the edition board becomes slow as the number of departments grows.
**Why it happens:** Not using Prisma's `include` for nested relations.
**How to avoid:** Use a single Prisma query with nested includes:
```typescript
const edition = await prisma.edition.findUnique({
  where: { id: editionId },
  include: {
    departments: {
      orderBy: { sortOrder: 'asc' },
      include: {
        pm: { select: { id: true, name: true } },
        projects: {
          orderBy: { updatedAt: 'desc' },
          include: {
            owner: { select: { id: true, name: true } },
            _count: { select: { comments: true } },
          },
        },
      },
    },
  },
});
```
**Warning signs:** Multiple sequential Prisma queries in the edition page component.

### Pitfall 3: Layout Thrashing When Switching Between Kanban and List View
**What goes wrong:** If kanban and list views are separate pages (/editions/[id]/kanban and /editions/[id]/list), navigating between them causes full page re-renders and data re-fetching.
**Why it happens:** Using route-based view switching instead of client-side toggle.
**How to avoid:** Use a single page with a query parameter (`?view=list`) or client-side state for the toggle. Both views share the same server-fetched data. The view toggle is a client component that conditionally renders EditionBoard (kanban) or EditionListView.
**Warning signs:** Noticeable flicker or loading state when switching views.

### Pitfall 4: PM Dashboard Showing Data From Other Departments
**What goes wrong:** PM sees projects from departments they're not assigned to, violating the strict department isolation requirement.
**Why it happens:** Forgetting to scope ALL queries by pmDepartmentIds.
**How to avoid:** The PM dashboard query MUST start with `prisma.department.findMany({ where: { pmId: currentUser.id } })` and then only query projects within those department IDs. Never query projects globally for PMs.
**Warning signs:** PM can see project titles from departments they're not assigned to.

### Pitfall 5: Edition Switcher Stale Data
**What goes wrong:** After creating a new edition, the EditionSwitcher dropdown doesn't show it because it fetched the edition list on component mount and hasn't refetched.
**Why it happens:** Client-side data fetching without invalidation.
**How to avoid:** After createEdition() succeeds, call `router.refresh()` to trigger re-fetching in the layout. Alternatively, the edition creation form can trigger a refetch of the EditionSwitcher data.
**Warning signs:** New edition doesn't appear in dropdown until full page reload.

### Pitfall 6: Empty State Handling
**What goes wrong:** The board renders awkwardly when an edition has zero departments, or a department has zero projects.
**Why it happens:** Not designing for the empty case.
**How to avoid:** Design empty states explicitly:
- Edition with 0 departments: Show a centered prompt "Add departments to get started" with a button to add the first department.
- Department with 0 projects: Show a subtle empty message in the column body ("No projects yet") with a link to create one.
- No editions exist at all: Show a welcome message with "Create your first edition" button.

## Code Examples

### Edition Board Data Fetching (Server Component)
```typescript
// Source: Derived from existing patterns in src/app/(app)/projects/[id]/page.tsx
// and src/lib/actions/editions.ts

import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { notFound, redirect } from 'next/navigation';

export default async function EditionBoardPage({ params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  // PMs should not access the edition board directly
  if (user.role === 'pm') redirect('/dashboard');

  const edition = await prisma.edition.findUnique({
    where: { id: params.id },
    include: {
      departments: {
        orderBy: { sortOrder: 'asc' },
        include: {
          pm: { select: { id: true, name: true } },
          projects: {
            orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
            include: {
              owner: { select: { id: true, name: true } },
              _count: { select: { comments: true } },
            },
          },
        },
      },
    },
  });

  if (!edition) notFound();

  // Compute status counts per department
  const departmentsWithCounts = edition.departments.map((dept) => ({
    ...dept,
    statusCounts: dept.projects.reduce((acc, p) => {
      acc[p.status] = (acc[p.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>),
  }));

  return (
    <div className="h-full flex flex-col">
      {/* Edition header with name, status badge, view toggle */}
      <EditionHeader edition={edition} />
      {/* Board content - conditionally render kanban or list based on view param */}
      <EditionBoard departments={departmentsWithCounts} />
    </div>
  );
}
```

### Project Card Component
```typescript
// Source: Derived from existing card patterns in src/app/(app)/projects/page.tsx

import Link from 'next/link';
import { PROJECT_STATUS_LABELS, PROJECT_STATUS_COLORS, ACTION_HINTS } from '@/lib/constants';
import type { ProjectStatus } from '@/lib/constants';

interface ProjectCardProps {
  project: {
    id: string;
    title: string;
    status: string;
    owner: { name: string };
    _count: { comments: number };
  };
}

export function ProjectCard({ project }: ProjectCardProps) {
  const status = project.status as ProjectStatus;
  const hint = ACTION_HINTS[status];

  return (
    <Link
      href={`/projects/${project.id}`}
      className="block bg-white rounded-lg border border-gray-200 p-3 hover:border-gray-300 hover:shadow-sm transition-all"
    >
      <div className="text-sm font-medium text-gray-900 truncate">{project.title}</div>
      <div className="flex items-center gap-2 mt-1.5">
        <span className={`badge ${PROJECT_STATUS_COLORS[status]}`}>
          {PROJECT_STATUS_LABELS[status]}
        </span>
      </div>
      <div className="flex items-center justify-between mt-2">
        <span className="text-xs text-gray-500">{project.owner.name}</span>
        <div className="flex items-center gap-1">
          <span className={`w-2 h-2 rounded-full ${hint.dotColor}`} />
          <span className={`text-xs ${hint.color}`}>{hint.text}</span>
        </div>
      </div>
    </Link>
  );
}
```

### Edition Switcher Dropdown
```typescript
// Source: Pattern from existing Sidebar.tsx (client component with useRouter)

'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { clsx } from 'clsx';
import { EDITION_STATUS_COLORS } from '@/lib/constants';
import type { EditionStatus } from '@/lib/constants';

interface Edition {
  id: string;
  name: string;
  status: string;
}

export function EditionSwitcher({ currentEditionId }: { currentEditionId?: string }) {
  const [editions, setEditions] = useState<Edition[]>([]);
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetch('/api/editions')
      .then((res) => res.json())
      .then(setEditions)
      .catch(() => {});
  }, []);

  const current = editions.find((e) => e.id === currentEditionId);

  function selectEdition(id: string) {
    setOpen(false);
    router.push(`/editions/${id}`);
  }

  // Render: button showing current edition name + chevron
  // Dropdown: list of editions with status badges
  // When many editions: max-h with overflow-y-auto (scrollable)
}
```

### PM Dashboard Action Items
```typescript
// Source: Derived from existing dashboard query pattern in src/app/(app)/page.tsx

export default async function PMDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.role === 'editor') redirect('/');

  const pmDepartments = await prisma.department.findMany({
    where: { pmId: user.id },
    include: {
      edition: { select: { id: true, name: true, status: true } },
      projects: {
        orderBy: { updatedAt: 'desc' },
        include: {
          owner: { select: { id: true, name: true } },
          _count: { select: { comments: true } },
        },
      },
    },
    orderBy: [{ edition: { name: 'asc' } }, { sortOrder: 'asc' }],
  });

  // Derive action items: projects in actionable statuses
  const actionItems = pmDepartments.flatMap((dept) =>
    dept.projects
      .filter((p) => ['draft', 'waiting_for_info', 'pm_review'].includes(p.status))
      .map((p) => ({ ...p, departmentName: dept.name, editionName: dept.edition.name }))
  );

  // Group departments by edition for multi-edition PMs
  const deptsByEdition = groupBy(pmDepartments, (d) => d.edition.id);

  return (
    <div className="p-8 max-w-5xl">
      {/* Action items section */}
      {/* Full project list grouped by edition > department */}
    </div>
  );
}
```

### API Route for Editions
```typescript
// Source: Pattern from existing src/app/api/departments/route.ts

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json([], { status: 401 });

  const editions = await prisma.edition.findMany({
    orderBy: { updatedAt: 'desc' },
    select: {
      id: true,
      name: true,
      status: true,
      _count: { select: { departments: true } },
    },
  });

  return NextResponse.json(editions);
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Flat project list (projects/page.tsx) | Edition-centric board view | This phase | Editors see the full hierarchy at a glance instead of a flat list |
| Generic dashboard for all roles | Role-specific landing pages | This phase | PMs see action-oriented dashboard; editors see edition overview |
| No edition switching | Persistent edition dropdown in nav | This phase | Quick context switching between active editions |

**No deprecated patterns apply.** The existing codebase is Next.js 14 App Router which is current.

## Open Questions

1. **Comment-based action items for PM dashboard**
   - What we know: The user wants PM action items triggered by "projects with unresolved comments directed at the PM." However, the existing `Comment` model has no `resolved` field. Only `InlineComment` (scaffolded for Phase 3) has a `resolved` boolean.
   - What's unclear: Should we add a `resolved` field to Comment now, or use a heuristic (recent comments not by the PM), or defer comment-based action items to Phase 3?
   - Recommendation: Use status-based action items for Phase 2 (draft, waiting_for_info, pm_review = PM needs to act). Defer comment-based action items to Phase 3 when InlineComment with resolved is active. Status-based conditions cover the primary use case.

2. **Edition dropdown with many editions**
   - What we know: Multiple editions can be active simultaneously. Over time, many editions will accumulate.
   - What's unclear: Exact threshold before search/filter is needed.
   - Recommendation: Show most recent 10 editions in the dropdown with `overflow-y-auto` and `max-h-64`. Add a simple text filter input at the top of the dropdown if the list grows. This is simple to implement and covers realistic usage (quarterly newsletters = ~4-8 editions per year).

3. **View preference persistence (kanban vs list)**
   - What we know: The user wants a toggle between kanban and list views.
   - What's unclear: Should preference persist across sessions?
   - Recommendation: Use URL query parameter (`?view=list`). Default is kanban. This is URL-shareable and requires no localStorage. The toggle button updates the URL; the server component reads the param.

4. **Layout modification for EditionSwitcher placement**
   - What we know: The current layout is Sidebar (left, 56px wide) + main content. The edition switcher should be "persistent in top navigation header."
   - What's unclear: Whether to add a top bar or put the switcher inside the Sidebar.
   - Recommendation: Add the EditionSwitcher to the Sidebar component, between the logo/brand area and the nav items. This avoids introducing a new layout element (top bar) and keeps the UI compact. The Sidebar is already a client component. If the switcher is for editors only (PMs don't switch editions), conditionally render it based on user role.

## Sources

### Primary (HIGH confidence)
- Codebase analysis: `prisma/schema.prisma` (212 lines, 13 models) -- confirmed Edition, Department, Project hierarchy with all relations
- Codebase analysis: `src/lib/constants.ts` -- confirmed PROJECT_STATUSES, PROJECT_STATUS_LABELS, PROJECT_STATUS_COLORS
- Codebase analysis: `src/lib/actions/editions.ts` -- confirmed createEdition, updateEdition, changeEditionStatus exist
- Codebase analysis: `src/lib/actions/departments.ts` -- confirmed createDepartment, updateDepartment, assignPM, removePM exist
- Codebase analysis: `src/app/(app)/layout.tsx` -- confirmed Sidebar + main layout structure
- Codebase analysis: `src/components/Sidebar.tsx` -- confirmed client component with useRouter, navItems pattern
- Codebase analysis: `src/app/api/departments/route.ts` -- confirmed API route pattern for client-side data fetching
- Codebase analysis: `src/app/(app)/page.tsx` -- confirmed existing dashboard with PM department scoping
- Phase 1 verification: `.planning/phases/01-data-model-foundation/01-VERIFICATION.md` -- all 5 success criteria passed, all models wired

### Secondary (MEDIUM confidence)
- [Next.js official docs: Layouts and Pages](https://nextjs.org/docs/app/getting-started/layouts-and-pages) -- confirmed partial rendering (layout state preserved on navigation)
- [Next.js official docs: redirect function](https://nextjs.org/docs/app/api-reference/functions/redirect) -- confirmed server component redirect pattern
- [Tailwind CSS: grid-template-columns](https://tailwindcss.com/docs/grid-template-columns) -- CSS Grid utilities for layout alternatives
- [GitHub Gist: Tailwind Kanban](https://gist.github.com/ifindev/6303acda602cf4575ae4040d7f495d01) -- confirmed flexbox approach is better than grid for horizontal scrolling kanban

### Tertiary (LOW confidence)
- None -- all findings verified with codebase or official docs

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- no new dependencies, everything already installed
- Architecture: HIGH -- all patterns verified against existing codebase conventions and Next.js App Router documentation
- Action hint mapping: HIGH -- pure derivation from existing ProjectStatus values with clear semantic meaning
- PM dashboard: HIGH for status-based items, MEDIUM for comment-based items (Comment model lacks resolved field)
- Pitfalls: HIGH -- identified from direct codebase analysis (client/server boundary, N+1 queries, scoping)

**Research date:** 2026-02-20
**Valid until:** 2026-03-20 (stable stack, no fast-moving dependencies)
