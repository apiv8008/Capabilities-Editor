import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { formatDistanceToNow } from 'date-fns';

const ACTION_LABELS: Record<string, string> = {
  created: 'created',
  saved: 'saved a revision of',
  status_changed: 'changed status of',
  comment_added: 'commented on',
  reviewer_assigned: 'assigned a reviewer to',
  approved: 'approved',
  changes_requested: 'requested changes on',
};

export default async function ActivityPage() {
  const events = await prisma.activityEvent.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: {
      user: true,
      project: true,
    },
  });

  return (
    <div className="p-8 max-w-3xl">
      <h1 className="text-2xl font-semibold text-gray-900 mb-1">Activity</h1>
      <p className="text-sm text-gray-500 mb-6">Audit trail of all actions across projects</p>

      {events.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-gray-400">No activity yet</p>
        </div>
      ) : (
        <div className="space-y-0">
          {events.map((event, i) => {
            const isNewDay =
              i === 0 ||
              new Date(event.createdAt).toDateString() !==
                new Date(events[i - 1].createdAt).toDateString();

            return (
              <div key={event.id}>
                {isNewDay && (
                  <div className="py-2 mt-4 first:mt-0">
                    <span className="text-xs font-medium text-gray-500">
                      {new Date(event.createdAt).toLocaleDateString('en-US', {
                        weekday: 'long',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                )}
                <div className="flex gap-3 py-2.5 border-b border-gray-100 last:border-0">
                  <div className="w-7 h-7 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center text-xs font-medium flex-shrink-0">
                    {event.user.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm">
                      <span className="font-medium text-gray-900">{event.user.name}</span>{' '}
                      <span className="text-gray-600">
                        {ACTION_LABELS[event.action] || event.action}
                      </span>{' '}
                      {event.project ? (
                        <Link
                          href={`/projects/${event.projectId}`}
                          className="font-medium text-brand-600 hover:text-brand-700"
                        >
                          {event.project.title}
                        </Link>
                      ) : (
                        <span className="text-gray-500">system event</span>
                      )}
                    </div>
                    {event.details && (
                      <p className="text-xs text-gray-500 mt-0.5">{event.details}</p>
                    )}
                    <span className="text-xs text-gray-400">
                      {formatDistanceToNow(event.createdAt, { addSuffix: true })}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
