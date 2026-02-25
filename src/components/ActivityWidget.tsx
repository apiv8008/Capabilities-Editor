'use client';

import { formatDistanceToNow } from 'date-fns';

interface ActivityEvent {
  id: string;
  action: string;
  details: string;
  createdAt: string;
  userName: string;
}

const ACTION_LABELS: Record<string, string> = {
  created: 'created this project',
  saved: 'saved a revision',
  status_changed: 'changed status',
  comment_added: 'added a comment',
  reviewer_assigned: 'assigned a reviewer',
  approved: 'approved',
  changes_requested: 'requested changes',
};

export function ActivityWidget({ events }: { events: ActivityEvent[] }) {
  return (
    <div className="card p-5">
      <h3 className="section-label mb-4">Activity</h3>

      {events.length === 0 ? (
        <p className="text-sm text-stone-400">No activity yet</p>
      ) : (
        <div className="space-y-3">
          {events.map((event) => (
            <div key={event.id} className="flex gap-2.5">
              <div className="w-1.5 h-1.5 rounded-full bg-stone-300 mt-2 flex-shrink-0" />
              <div>
                <div className="text-sm text-stone-700">
                  <span className="font-medium text-stone-900">{event.userName}</span>{' '}
                  {ACTION_LABELS[event.action] || event.action}
                </div>
                {event.details && event.action === 'status_changed' && (
                  <div className="text-xs text-stone-500 mt-0.5">{event.details}</div>
                )}
                <div className="text-xs text-stone-400 mt-0.5">
                  {formatDistanceToNow(new Date(event.createdAt), { addSuffix: true })}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
