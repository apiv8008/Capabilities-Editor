'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { DepartmentWithProjects } from '@/app/(app)/editions/[id]/page';
import {
  PROJECT_STATUS_COLORS,
  PROJECT_STATUS_LABELS,
  ACTION_HINTS,
} from '@/lib/constants';
import type { ProjectStatus } from '@/lib/constants';

interface EditionListViewProps {
  departments: DepartmentWithProjects[];
}

export function EditionListView({ departments }: EditionListViewProps) {
  // All sections expanded by default
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(departments.map((d) => d.id))
  );

  function toggleDept(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  return (
    <div className="space-y-4 max-w-4xl">
      {departments.map((dept) => {
        const isExpanded = expanded.has(dept.id);

        // Format status counts
        const statusCountsString = Object.entries(dept.statusCounts)
          .filter(([, count]) => count > 0)
          .map(
            ([status, count]) =>
              `${count} ${PROJECT_STATUS_LABELS[status as ProjectStatus]?.toLowerCase() ?? status}`
          )
          .join(', ');

        return (
          <div key={dept.id} className="card">
            {/* Section header */}
            <button
              onClick={() => toggleDept(dept.id)}
              className="w-full px-4 py-3 flex items-center justify-between hover:bg-stone-50 transition-colors rounded-t-xl"
            >
              <div className="flex items-center gap-3 text-left">
                <div>
                  <span className="font-medium text-sm text-stone-900">
                    {dept.name}
                  </span>
                  <span className="text-xs text-stone-500 ml-2">
                    {dept.pm?.name || 'No PM'} · {dept.projects.length} project{dept.projects.length !== 1 ? 's' : ''}
                  </span>
                  {statusCountsString && (
                    <span className="text-xs text-stone-400 ml-2">
                      ({statusCountsString})
                    </span>
                  )}
                </div>
              </div>
              {/* Chevron */}
              <svg
                className={`w-4 h-4 text-stone-400 transition-transform ${
                  isExpanded ? 'rotate-0' : '-rotate-90'
                }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>

            {/* Expanded project rows */}
            {isExpanded && (
              <div className="divide-y divide-gray-100">
                {dept.projects.length === 0 ? (
                  <div className="px-4 py-4 text-center">
                    <p className="text-xs text-stone-400">No projects</p>
                  </div>
                ) : (
                  dept.projects.map((project) => {
                    const status = project.status as ProjectStatus;
                    const hint = ACTION_HINTS[status];
                    return (
                      <Link
                        key={project.id}
                        href={`/projects/${project.id}`}
                        className="flex items-center justify-between px-4 py-2.5 hover:bg-stone-50 transition-colors group"
                      >
                        {/* Title + status badge */}
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <span className="text-sm text-stone-900 truncate group-hover:text-brand-700 transition-colors">
                            {project.title}
                          </span>
                          <span
                            className={`badge shrink-0 ${PROJECT_STATUS_COLORS[status]}`}
                          >
                            {PROJECT_STATUS_LABELS[status]}
                          </span>
                        </div>

                        {/* Owner + action hint */}
                        <div className="flex items-center gap-4 shrink-0 ml-4">
                          <span className="text-xs text-stone-500">
                            {project.owner.name}
                          </span>
                          {hint && (
                            <span
                              className={`flex items-center gap-1.5 text-xs ${hint.color}`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${hint.dotColor}`}
                              />
                              {hint.text}
                            </span>
                          )}
                        </div>
                      </Link>
                    );
                  })
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
