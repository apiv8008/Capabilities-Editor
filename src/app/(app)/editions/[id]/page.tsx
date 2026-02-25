import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import {
  EDITION_STATUS_COLORS,
  EDITION_STATUS_LABELS,
} from '@/lib/constants';
import type { EditionStatus, ProjectStatus } from '@/lib/constants';
import { EditionBoard } from '@/components/EditionBoard';
import { EditionListView } from '@/components/EditionListView';

// Type for department data enriched with status counts, passed to child components
export type DepartmentWithProjects = {
  id: string;
  name: string;
  sortOrder: number;
  pm: { id: string; name: string } | null;
  projects: {
    id: string;
    title: string;
    status: string;
    updatedAt: Date;
    owner: { id: string; name: string };
    _count: { comments: number };
  }[];
  statusCounts: Record<string, number>;
};

export default async function EditionBoardPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { view?: string };
}) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  // PMs should not access the edition board directly (per locked decision)
  if (user.role === 'pm') redirect('/dashboard');

  const edition = await prisma.edition.findUnique({
    where: { id: params.id },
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

  if (!edition) notFound();

  // Compute status counts per department server-side
  const departmentsWithCounts: DepartmentWithProjects[] = edition.departments.map((dept) => ({
    ...dept,
    statusCounts: dept.projects.reduce((acc, p) => {
      acc[p.status] = (acc[p.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>),
  }));

  const currentView = searchParams.view === 'list' ? 'list' : 'kanban';
  const editionStatus = edition.status as EditionStatus;

  // Totals for the header summary
  const totalDepartments = edition.departments.length;
  const totalProjects = edition.departments.reduce(
    (sum, dept) => sum + dept.projects.length,
    0
  );

  return (
    <div className="h-full flex flex-col">
      {/* Published edition banner */}
      {editionStatus === 'published' && (
        <div className="bg-emerald-50 border-b border-emerald-200 px-6 py-2 text-sm text-emerald-700">
          Published edition — corrections allowed
        </div>
      )}

      {/* Edition header */}
      <div className="px-6 py-5 border-b border-stone-200 bg-white">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-semibold text-stone-900">
                {edition.name}
              </h1>
              <span className={`badge ${EDITION_STATUS_COLORS[editionStatus]}`}>
                {EDITION_STATUS_LABELS[editionStatus]}
              </span>
            </div>
            <p className="text-sm text-stone-500 mt-1">
              {totalDepartments} department{totalDepartments !== 1 ? 's' : ''} · {totalProjects} project{totalProjects !== 1 ? 's' : ''}
            </p>
          </div>

          {/* View toggle */}
          <div className="flex items-center bg-stone-100 rounded-lg p-0.5">
            <Link
              href={`/editions/${edition.id}?view=kanban`}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                currentView === 'kanban'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-500 hover:text-stone-700'
              }`}
            >
              Board
            </Link>
            <Link
              href={`/editions/${edition.id}?view=list`}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                currentView === 'list'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-500 hover:text-stone-700'
              }`}
            >
              List
            </Link>
          </div>
        </div>
      </div>

      {/* Board content */}
      <div className="flex-1 overflow-hidden p-6">
        {totalDepartments === 0 ? (
          /* Empty state: no departments */
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="text-stone-400 mb-2">
                <svg
                  className="w-12 h-12 mx-auto"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.5}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M2.25 7.125C2.25 6.504 2.754 6 3.375 6h6c.621 0 1.125.504 1.125 1.125v3.75c0 .621-.504 1.125-1.125 1.125h-6A1.125 1.125 0 012.25 10.875v-3.75zM14.25 8.625c0-.621.504-1.125 1.125-1.125h5.25c.621 0 1.125.504 1.125 1.125v8.25c0 .621-.504 1.125-1.125 1.125h-5.25a1.125 1.125 0 01-1.125-1.125v-8.25zM3.75 16.125c0-.621.504-1.125 1.125-1.125h5.25c.621 0 1.125.504 1.125 1.125v2.25c0 .621-.504 1.125-1.125 1.125h-5.25a1.125 1.125 0 01-1.125-1.125v-2.25z"
                  />
                </svg>
              </div>
              <p className="text-stone-600 font-medium">No departments yet</p>
              <p className="text-sm text-stone-400 mt-1">
                Add departments to get started.
              </p>
            </div>
          </div>
        ) : currentView === 'kanban' ? (
          <EditionBoard departments={departmentsWithCounts} />
        ) : (
          <EditionListView departments={departmentsWithCounts} />
        )}
      </div>
    </div>
  );
}
