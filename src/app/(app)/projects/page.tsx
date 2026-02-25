import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { PROJECT_STATUS_LABELS, PROJECT_STATUS_COLORS } from '@/lib/constants';
import type { ProjectStatus } from '@/lib/constants';
import { formatDistanceToNow } from 'date-fns';

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: { filter?: string; status?: string };
}) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return null;

  const where: Record<string, unknown> = {};

  // PMs see only projects in their assigned departments; editors see all
  if (currentUser.role === 'pm') {
    const pmDepartments = await prisma.department.findMany({
      where: { pmId: currentUser.id },
      select: { id: true },
    });
    where.departmentId = { in: pmDepartments.map((d) => d.id) };
  }

  if (searchParams.filter === 'my_drafts') {
    where.ownerId = currentUser.id;
    where.status = 'draft';
  } else if (searchParams.filter === 'in_review') {
    where.status = { in: ['pm_review', 'editor_review'] };
  } else {
    if (searchParams.status) where.status = searchParams.status;
  }

  const projects = await prisma.project.findMany({
    where,
    orderBy: { updatedAt: 'desc' },
    include: {
      owner: true,
      department: { include: { edition: true } },
      reviewAssignments: { include: { reviewer: true } },
      _count: { select: { comments: true } },
    },
  });

  const filterLabel = searchParams.filter === 'my_drafts'
    ? 'My Drafts'
    : searchParams.filter === 'in_review'
    ? 'In Review'
    : searchParams.status
    ? PROJECT_STATUS_LABELS[searchParams.status as ProjectStatus]
    : 'All Projects';

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-stone-900">{filterLabel}</h1>
          <p className="text-sm text-stone-500 mt-0.5">{projects.length} projects</p>
        </div>
        <Link href="/projects/new" className="btn-primary">
          New Project
        </Link>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-4 flex-wrap">
        <FilterPill href="/projects" label="All" active={!searchParams.filter && !searchParams.status} />
        <FilterPill href="/projects?filter=my_drafts" label="My Drafts" active={searchParams.filter === 'my_drafts'} />
        <FilterPill href="/projects?status=draft" label="Draft" active={searchParams.status === 'draft'} />
        <FilterPill href="/projects?status=waiting_for_info" label="Waiting for Info" active={searchParams.status === 'waiting_for_info'} />
        <FilterPill href="/projects?status=pm_review" label="PM Review" active={searchParams.status === 'pm_review'} />
        <FilterPill href="/projects?status=editor_review" label="Editor Review" active={searchParams.status === 'editor_review'} />
        <FilterPill href="/projects?status=approved" label="Approved" active={searchParams.status === 'approved'} />
        <FilterPill href="/projects?status=published" label="Published" active={searchParams.status === 'published'} />
      </div>

      {projects.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-stone-400 mb-2">No projects found</p>
          <Link href="/projects/new" className="text-sm text-brand-600 hover:underline">
            Create a new project
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {projects.map((project) => (
            <Link
              key={project.id}
              href={`/projects/${project.id}`}
              className="card block px-5 py-4 hover:border-stone-300 transition-colors"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-medium text-stone-900 truncate">
                      {project.title}
                    </h3>
                    <span className={`badge ${PROJECT_STATUS_COLORS[project.status as ProjectStatus]}`}>
                      {PROJECT_STATUS_LABELS[project.status as ProjectStatus]}
                    </span>
                  </div>
                  {project.summary && (
                    <p className="text-xs text-stone-500 mt-1 line-clamp-1">{project.summary}</p>
                  )}
                  <div className="flex items-center gap-3 mt-2 text-xs text-stone-400">
                    <span>{project.owner.name}</span>
                    <span>&middot;</span>
                    <span>{project.department.name}</span>
                    <span>&middot;</span>
                    <span>{project.department.edition.name}</span>
                    {project._count.comments > 0 && (
                      <>
                        <span>&middot;</span>
                        <span>{project._count.comments} comments</span>
                      </>
                    )}
                    <span>&middot;</span>
                    <span>Updated {formatDistanceToNow(project.updatedAt, { addSuffix: true })}</span>
                  </div>
                </div>
                {project.reviewAssignments.length > 0 && (
                  <div className="flex -space-x-1.5">
                    {project.reviewAssignments.slice(0, 3).map((ra) => (
                      <div
                        key={ra.id}
                        className="w-6 h-6 rounded-full bg-stone-200 text-stone-600 flex items-center justify-center text-xs font-medium border-2 border-white"
                        title={`${ra.reviewer.name} (${ra.status})`}
                      >
                        {ra.reviewer.name.charAt(0)}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function FilterPill({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <Link
      href={href}
      className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
        active
          ? 'bg-brand-100 text-brand-700'
          : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
      }`}
    >
      {label}
    </Link>
  );
}
