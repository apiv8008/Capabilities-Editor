import Link from 'next/link';
import {
  ACTION_HINTS,
  PROJECT_STATUS_COLORS,
  PROJECT_STATUS_LABELS,
} from '@/lib/constants';
import type { ProjectStatus } from '@/lib/constants';

interface ProjectCardProps {
  project: {
    id: string;
    title: string;
    status: string;
    owner: { name: string };
    _count?: { comments: number };
  };
  showDepartment?: string; // department name to show, if provided
}

export function ProjectCard({ project, showDepartment }: ProjectCardProps) {
  const status = project.status as ProjectStatus;
  const hint = ACTION_HINTS[status];

  return (
    <Link
      href={`/projects/${project.id}`}
      className="card block p-3.5 hover:border-stone-300 hover:shadow-md transition-all group"
    >
      {/* Title */}
      <div className="text-sm font-medium text-stone-900 truncate group-hover:text-brand-700 transition-colors">
        {project.title}
      </div>

      {/* Department (optional) */}
      {showDepartment && (
        <div className="text-xs text-stone-400 mt-0.5 truncate">
          {showDepartment}
        </div>
      )}

      {/* Status badge */}
      <div className="mt-2">
        <span className={`badge ${PROJECT_STATUS_COLORS[status]}`}>
          {PROJECT_STATUS_LABELS[status]}
        </span>
      </div>

      {/* Bottom row: owner + action hint */}
      <div className="mt-2.5 flex items-center justify-between text-xs">
        <span className="text-stone-500 truncate mr-2">{project.owner.name}</span>
        {hint && (
          <span className={`flex items-center gap-1.5 shrink-0 ${hint.color}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${hint.dotColor}`} />
            {hint.text}
          </span>
        )}
      </div>
    </Link>
  );
}
