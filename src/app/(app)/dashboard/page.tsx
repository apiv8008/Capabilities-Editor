import { redirect } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { ProjectCard } from '@/components/ProjectCard';
import {
  ACTION_HINTS,
  PROJECT_STATUS_LABELS,
  PROJECT_STATUS_COLORS,
  EDITION_STATUS_COLORS,
  EDITION_STATUS_LABELS,
} from '@/lib/constants';
import type { ProjectStatus, EditionStatus } from '@/lib/constants';
import { formatDistanceToNow } from 'date-fns';

// Status urgency order for sorting action items
const STATUS_URGENCY: Record<string, number> = {
  waiting_for_info: 0, // Most urgent -- blocked
  pm_review: 1,        // Needs review
  draft: 2,            // Needs writing
};

const ACTION_STATUSES = ['draft', 'waiting_for_info', 'pm_review'];

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  // Editors use the edition board, not the PM dashboard
  if (user.role === 'editor') redirect('/');

  // Query ONLY the PM's assigned departments -- strict department isolation
  // All project data comes through this department-scoped query (never global)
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

  // PM has no departments -- show empty state
  if (pmDepartments.length === 0) {
    return (
      <div className="p-8 max-w-3xl mx-auto">
        <h1 className="text-3xl font-semibold tracking-tight text-stone-900 mb-2">
          My Dashboard
        </h1>
        <p className="text-stone-500 mb-8">Your projects and action items</p>
        <div className="card p-8 text-center">
          <div className="text-stone-400 mb-3">
            <svg className="w-12 h-12 mx-auto" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 0-.75 3.75m0 0-.75 3.75M17.25 7.5l.75 3.75m0 0 .75 3.75" />
            </svg>
          </div>
          <p className="text-stone-600 font-medium mb-1">
            No departments assigned
          </p>
          <p className="text-sm text-stone-500">
            You haven&apos;t been assigned to any departments yet. Contact your
            editor to get started.
          </p>
        </div>
      </div>
    );
  }

  // Derive action items from department-scoped projects
  const actionItems = pmDepartments
    .flatMap((dept) =>
      dept.projects
        .filter((p) => ACTION_STATUSES.includes(p.status))
        .map((p) => ({
          ...p,
          departmentName: dept.name,
          editionName: dept.edition.name,
          editionId: dept.edition.id,
        }))
    )
    .sort((a, b) => {
      // Sort by urgency first (waiting_for_info > pm_review > draft)
      const urgencyA = STATUS_URGENCY[a.status] ?? 99;
      const urgencyB = STATUS_URGENCY[b.status] ?? 99;
      if (urgencyA !== urgencyB) return urgencyA - urgencyB;
      // Then by updatedAt desc within each urgency group
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

  // Group departments by edition for the full project list
  const editionGroups = new Map<
    string,
    {
      edition: { id: string; name: string; status: string };
      departments: typeof pmDepartments;
    }
  >();

  for (const dept of pmDepartments) {
    const key = dept.edition.id;
    if (!editionGroups.has(key)) {
      editionGroups.set(key, { edition: dept.edition, departments: [] });
    }
    editionGroups.get(key)!.departments.push(dept);
  }

  return (
    <div className="p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight text-stone-900">My Dashboard</h1>
        <p className="text-stone-500 mt-1">Your projects and action items</p>
      </div>

      {/* Action Items Section */}
      <section className="mb-10">
        <div className="flex items-center gap-3 mb-4">
          <h2 className="text-xl font-semibold text-stone-900">Action Items</h2>
          <span className="badge bg-stone-100 text-stone-700">
            {actionItems.length}
          </span>
        </div>

        {actionItems.length === 0 ? (
          <div className="card p-6 text-center">
            <p className="text-stone-500">
              All caught up -- no projects need your attention right now.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {actionItems.map((item) => {
              const status = item.status as ProjectStatus;
              const hint = ACTION_HINTS[status];

              return (
                <Link
                  key={item.id}
                  href={`/projects/${item.id}`}
                  className="card block p-4 hover:border-stone-300 hover:shadow-md transition-all group"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      {/* Project title */}
                      <div className="text-sm font-medium text-stone-900 group-hover:text-brand-700 transition-colors truncate">
                        {item.title}
                      </div>
                      {/* Context: edition / department */}
                      <div className="text-xs text-stone-500 mt-0.5">
                        {item.editionName} / {item.departmentName}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {/* Action hint */}
                      <span
                        className={`flex items-center gap-1.5 text-xs ${hint.color}`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${hint.dotColor}`}
                        />
                        {hint.text}
                      </span>
                      {/* Updated timestamp */}
                      <span className="text-xs text-stone-400 whitespace-nowrap">
                        {formatDistanceToNow(new Date(item.updatedAt), {
                          addSuffix: true,
                        })}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Full Project List */}
      <section>
        <h2 className="text-xl font-semibold text-stone-900 mb-4">
          All Projects
        </h2>

        <div className="space-y-8">
          {Array.from(editionGroups.entries()).map(
            ([editionId, { edition, departments }]) => (
              <div key={editionId}>
                {/* Edition heading (only show if multiple editions) */}
                {editionGroups.size > 1 && (
                  <div className="flex items-center gap-2 mb-4">
                    <h3 className="text-base font-medium text-stone-800">
                      {edition.name}
                    </h3>
                    <span
                      className={`badge ${EDITION_STATUS_COLORS[edition.status as EditionStatus]}`}
                    >
                      {EDITION_STATUS_LABELS[edition.status as EditionStatus]}
                    </span>
                  </div>
                )}

                {/* Departments within this edition */}
                <div className="space-y-6">
                  {departments.map((dept) => (
                    <div key={dept.id}>
                      {/* Department subheading */}
                      <div className="flex items-center gap-2 mb-3">
                        <h4 className="text-sm font-medium text-stone-700">
                          {dept.name}
                        </h4>
                        <span className="text-xs text-stone-400">
                          {dept.projects.length}{' '}
                          {dept.projects.length === 1 ? 'project' : 'projects'}
                        </span>
                        {/* Show edition info inline when single edition */}
                        {editionGroups.size === 1 && (
                          <span
                            className={`badge text-xs ${EDITION_STATUS_COLORS[edition.status as EditionStatus]}`}
                          >
                            {edition.name}
                          </span>
                        )}
                      </div>

                      {dept.projects.length === 0 ? (
                        <div className="card p-4 text-center">
                          <p className="text-sm text-stone-400">
                            No projects in this department yet.
                          </p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {dept.projects.map((project) => (
                            <ProjectCard
                              key={project.id}
                              project={project}
                              showDepartment={dept.name}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )
          )}
        </div>
      </section>
    </div>
  );
}
