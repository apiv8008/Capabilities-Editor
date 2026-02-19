'use client';

import { useState } from 'react';
import { changeProjectStatus } from '@/lib/actions/projects';
import { PROJECT_STATUS_LABELS, PROJECT_STATUS_COLORS, PROJECT_STATUS_TRANSITIONS } from '@/lib/constants';
import type { ProjectStatus } from '@/lib/constants';

interface StatusWidgetProps {
  projectId: string;
  currentStatus: string;
  canEdit: boolean;
  reviewAssignments: { status: string }[];
}

export function StatusWidget({ projectId, currentStatus, canEdit, reviewAssignments }: StatusWidgetProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const status = currentStatus as ProjectStatus;
  const transitions = PROJECT_STATUS_TRANSITIONS[status] || [];

  const allApproved =
    reviewAssignments.length > 0 &&
    reviewAssignments.every((r) => r.status === 'approved');

  async function handleStatusChange(newStatus: ProjectStatus) {
    setError('');
    setLoading(true);
    try {
      await changeProjectStatus(projectId, newStatus);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to change status');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card p-4">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Status</h3>

      <div className="flex items-center gap-2 mb-3">
        <span className={`badge ${PROJECT_STATUS_COLORS[status]}`}>
          {PROJECT_STATUS_LABELS[status]}
        </span>
      </div>

      {canEdit && transitions.length > 0 && (
        <div className="space-y-1.5">
          {transitions.map((t) => {
            const needsApproval = t === 'approved' && !allApproved;
            return (
              <button
                key={t}
                onClick={() => handleStatusChange(t)}
                disabled={loading || needsApproval}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                  needsApproval
                    ? 'bg-gray-50 text-gray-400 cursor-not-allowed'
                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                }`}
                title={needsApproval ? 'All reviewers must approve first' : ''}
              >
                Move to {PROJECT_STATUS_LABELS[t]}
                {needsApproval && ' (needs all approvals)'}
              </button>
            );
          })}
        </div>
      )}

      {error && (
        <p className="text-xs text-red-600 mt-2">{error}</p>
      )}
    </div>
  );
}
