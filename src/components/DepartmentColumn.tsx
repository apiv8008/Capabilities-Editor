import type { DepartmentWithProjects } from '@/app/(app)/editions/[id]/page';
import { PROJECT_STATUS_LABELS } from '@/lib/constants';
import type { ProjectStatus } from '@/lib/constants';
import { ProjectCard } from './ProjectCard';

interface DepartmentColumnProps {
  department: DepartmentWithProjects;
}

export function DepartmentColumn({ department }: DepartmentColumnProps) {
  // Format status counts: "2 draft, 1 in review, 1 approved" (only non-zero)
  const statusCountsString = Object.entries(department.statusCounts)
    .filter(([, count]) => count > 0)
    .map(
      ([status, count]) =>
        `${count} ${PROJECT_STATUS_LABELS[status as ProjectStatus]?.toLowerCase() ?? status}`
    )
    .join(', ');

  return (
    <div className="flex-shrink-0 w-72 flex flex-col bg-stone-50 rounded-lg max-h-[calc(100vh-200px)]">
      {/* Column header */}
      <div className="px-3 py-2.5 border-b border-stone-200">
        <div className="font-medium text-sm text-stone-900">{department.name}</div>
        <div className="text-xs text-stone-500 mt-0.5">
          {department.pm?.name || 'No PM assigned'}
        </div>
        {statusCountsString && (
          <div className="text-xs text-stone-400 mt-0.5">{statusCountsString}</div>
        )}
      </div>

      {/* Project cards */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {department.projects.length === 0 ? (
          <div className="text-center py-6">
            <p className="text-xs text-stone-400">No projects yet</p>
          </div>
        ) : (
          department.projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))
        )}
      </div>
    </div>
  );
}
