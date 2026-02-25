import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { formatDistanceToNow } from 'date-fns';

export default async function RevisionsPage({ params }: { params: { id: string } }) {
  const project = await prisma.project.findUnique({
    where: { id: params.id },
    include: {
      revisions: { orderBy: { createdAt: 'desc' } },
    },
  });

  if (!project) notFound();

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <div className="flex items-center gap-2 mb-6">
        <Link href={`/projects/${project.id}`} className="text-sm text-brand-600 hover:text-brand-700">
          &larr; Back to project
        </Link>
      </div>

      <h1 className="text-3xl font-semibold tracking-tight text-stone-900 mb-1">Revision History</h1>
      <p className="text-sm text-stone-500 mb-6">{project.title}</p>

      {project.revisions.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-stone-400">No revisions yet. Save the project to create a revision.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {project.revisions.map((rev, i) => {
            const snapshot = JSON.parse(rev.snapshot);
            return (
              <details key={rev.id} className="card">
                <summary className="px-5 py-3 cursor-pointer hover:bg-stone-50 transition-colors">
                  <span className="text-sm font-medium text-stone-900">
                    Revision #{project.revisions.length - i}
                  </span>
                  <span className="text-xs text-stone-500 ml-2">
                    {formatDistanceToNow(rev.createdAt, { addSuffix: true })}
                  </span>
                  <span className="text-xs text-stone-400 ml-2">
                    Status: {snapshot.status}
                  </span>
                </summary>
                <div className="px-5 py-3 border-t border-stone-100 bg-stone-50/50">
                  <div className="space-y-3">
                    <div>
                      <span className="text-xs font-medium text-stone-500">Title:</span>
                      <p className="text-sm text-stone-900">{snapshot.title}</p>
                    </div>
                    {snapshot.roughNotes && (
                      <div>
                        <span className="text-xs font-medium text-stone-500">Rough Notes:</span>
                        <pre className="text-xs text-stone-700 whitespace-pre-wrap mt-1 font-mono bg-white p-2 rounded border border-stone-200">
                          {snapshot.roughNotes}
                        </pre>
                      </div>
                    )}
                    {snapshot.sections?.map((s: { heading: string; content: string }, si: number) => (
                      <div key={si}>
                        <span className="text-xs font-medium text-stone-500">{s.heading}:</span>
                        <pre className="text-xs text-stone-700 whitespace-pre-wrap mt-1 font-mono bg-white p-2 rounded border border-stone-200">
                          {s.content || '(empty)'}
                        </pre>
                      </div>
                    ))}
                  </div>
                </div>
              </details>
            );
          })}
        </div>
      )}
    </div>
  );
}
