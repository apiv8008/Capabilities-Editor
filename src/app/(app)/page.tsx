import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { PROJECT_STATUS_LABELS, PROJECT_STATUS_COLORS } from '@/lib/constants';
import type { ProjectStatus } from '@/lib/constants';
import { formatDistanceToNow } from 'date-fns';

export default async function DashboardPage() {
  const currentUser = await getCurrentUser();
  if (!currentUser) return null;

  // Build project query based on role
  const projectWhere: Record<string, unknown> = {};
  if (currentUser.role === 'pm') {
    const pmDepartments = await prisma.department.findMany({
      where: { pmId: currentUser.id },
      select: { id: true },
    });
    projectWhere.departmentId = { in: pmDepartments.map((d) => d.id) };
  }

  const [myProjects, reviewProjects, recentActivity, editionCount] = await Promise.all([
    prisma.project.findMany({
      where: { ...projectWhere, ownerId: currentUser.id },
      orderBy: { updatedAt: 'desc' },
      take: 5,
      include: { owner: true, department: { include: { edition: true } } },
    }),
    prisma.project.findMany({
      where: {
        ...projectWhere,
        reviewAssignments: {
          some: { reviewerId: currentUser.id, status: 'pending' },
        },
      },
      orderBy: { updatedAt: 'desc' },
      take: 5,
      include: { owner: true },
    }),
    prisma.activityEvent.findMany({
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: { user: true, project: true },
    }),
    prisma.edition.count(),
  ]);

  const myDrafts = myProjects.filter((p) => p.status === 'draft');
  const inReviewCount = await prisma.project.count({
    where: { ...projectWhere, status: { in: ['pm_review', 'editor_review'] } },
  });

  return (
    <div className="p-8 max-w-6xl">
      {/* Hero */}
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">
          Build &middot; Draft &middot; Review &middot; Publish. Capabilities projects with workflow + notifications.
        </p>
        {editionCount > 0 && (
          <p className="text-xs text-gray-400 mt-1">{editionCount} edition{editionCount !== 1 ? 's' : ''} in the system</p>
        )}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-4 gap-3 mb-8">
        <QuickAction href="/projects/new" label="Create Project" sublabel="Start from scratch" icon="+" />
        <QuickAction href="/templates" label="Browse Templates" sublabel="Start from a template" icon="&#9638;" />
        <QuickAction href="/projects?filter=my_drafts" label="My Drafts" sublabel={`${myDrafts.length} drafts`} icon="&#9998;" />
        <QuickAction href="/projects?filter=in_review" label="In Review" sublabel={`${inReviewCount} projects`} icon="&#8635;" />
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* My Recent Projects */}
        <div className="col-span-2">
          <div className="card">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-medium text-gray-900">My Recent Projects</h2>
              <Link href="/projects" className="text-sm text-brand-600 hover:text-brand-700">
                View all
              </Link>
            </div>
            {myProjects.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-gray-400 text-sm">No projects yet</p>
                <Link href="/projects/new" className="text-sm text-brand-600 hover:underline mt-1 inline-block">
                  Create your first project
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {myProjects.map((project) => (
                  <Link
                    key={project.id}
                    href={`/projects/${project.id}`}
                    className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-gray-900 truncate">{project.title}</div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        {project.department.edition.name} / {project.department.name} &middot; Updated {formatDistanceToNow(project.updatedAt, { addSuffix: true })}
                      </div>
                    </div>
                    <span className={`badge ${PROJECT_STATUS_COLORS[project.status as ProjectStatus]}`}>
                      {PROJECT_STATUS_LABELS[project.status as ProjectStatus]}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Needs My Review */}
          {reviewProjects.length > 0 && (
            <div className="card mt-4">
              <div className="px-5 py-4 border-b border-gray-100">
                <h2 className="font-medium text-gray-900">Needs My Review</h2>
              </div>
              <div className="divide-y divide-gray-100">
                {reviewProjects.map((project) => (
                  <Link
                    key={project.id}
                    href={`/projects/${project.id}`}
                    className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-gray-900 truncate">{project.title}</div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        By {project.owner.name}
                      </div>
                    </div>
                    <span className="badge bg-amber-100 text-amber-800">Review</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Activity Feed */}
        <div>
          <div className="card">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-medium text-gray-900">Recent Activity</h2>
              <Link href="/activity" className="text-sm text-brand-600 hover:text-brand-700">
                View all
              </Link>
            </div>
            {recentActivity.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-gray-400 text-sm">No activity yet</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {recentActivity.map((event) => (
                  <div key={event.id} className="px-5 py-3">
                    <div className="text-xs text-gray-900">
                      <span className="font-medium">{event.user.name}</span>{' '}
                      <span className="text-gray-500">{event.action.replace('_', ' ')}</span>
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5 truncate">
                      {event.project?.title || 'System event'}
                    </div>
                    <div className="text-xs text-gray-400 mt-0.5">
                      {formatDistanceToNow(event.createdAt, { addSuffix: true })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function QuickAction({
  href,
  label,
  sublabel,
  icon,
}: {
  href: string;
  label: string;
  sublabel: string;
  icon: string;
}) {
  return (
    <Link
      href={href}
      className="card p-4 hover:border-brand-300 hover:shadow-md transition-all group"
    >
      <div className="w-8 h-8 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center text-lg mb-3 group-hover:bg-brand-100 transition-colors">
        {icon}
      </div>
      <div className="text-sm font-medium text-gray-900">{label}</div>
      <div className="text-xs text-gray-500">{sublabel}</div>
    </Link>
  );
}
