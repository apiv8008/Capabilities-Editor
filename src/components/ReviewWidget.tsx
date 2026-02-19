'use client';

import { useState } from 'react';
import { assignReviewer, removeReviewer, submitReview } from '@/lib/actions/reviews';

interface ReviewAssignment {
  id: string;
  status: string;
  comment: string | null;
  reviewer: { id: string; name: string };
  decidedAt: string | null;
}

interface ReviewWidgetProps {
  projectId: string;
  reviewAssignments: ReviewAssignment[];
  users: { id: string; name: string }[];
  isReviewer: boolean;
  myReviewStatus: string | null;
  canManageReviewers: boolean;
  projectStatus: string;
}

export function ReviewWidget({
  projectId,
  reviewAssignments,
  users,
  isReviewer,
  myReviewStatus,
  canManageReviewers,
  projectStatus,
}: ReviewWidgetProps) {
  const [showAddReviewer, setShowAddReviewer] = useState(false);
  const [selectedUser, setSelectedUser] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [loading, setLoading] = useState(false);

  const assignedIds = new Set(reviewAssignments.map((r) => r.reviewer.id));
  const availableUsers = users.filter((u) => !assignedIds.has(u.id));

  async function handleAssign() {
    if (!selectedUser) return;
    setLoading(true);
    await assignReviewer(projectId, selectedUser);
    setSelectedUser('');
    setShowAddReviewer(false);
    setLoading(false);
  }

  async function handleRemove(reviewerId: string) {
    await removeReviewer(projectId, reviewerId);
  }

  async function handleSubmitReview(status: 'approved' | 'changes_requested') {
    setLoading(true);
    await submitReview(projectId, status, reviewComment || undefined);
    setReviewComment('');
    setShowReviewForm(false);
    setLoading(false);
  }

  const statusIcon: Record<string, string> = {
    pending: '???',
    approved: '???',
    changes_requested: '???',
  };

  const statusColor: Record<string, string> = {
    pending: 'text-gray-500',
    approved: 'text-emerald-600',
    changes_requested: 'text-red-600',
  };

  const isInReview = projectStatus === 'pm_review' || projectStatus === 'editor_review';

  return (
    <div className="card p-4">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
        Reviewers
      </h3>

      {reviewAssignments.length === 0 ? (
        <p className="text-xs text-gray-400 mb-2">No reviewers assigned</p>
      ) : (
        <div className="space-y-2 mb-3">
          {reviewAssignments.map((ra) => (
            <div key={ra.id} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-xs font-medium text-gray-600">
                  {ra.reviewer.name.charAt(0)}
                </div>
                <div>
                  <span className="text-xs font-medium text-gray-900">{ra.reviewer.name}</span>
                  <span className={`ml-1.5 text-xs ${statusColor[ra.status]}`}>
                    {statusIcon[ra.status]}
                  </span>
                </div>
              </div>
              {canManageReviewers && (
                <button
                  onClick={() => handleRemove(ra.reviewer.id)}
                  className="text-xs text-gray-400 hover:text-red-500"
                  title="Remove reviewer"
                >
                  x
                </button>
              )}
            </div>
          ))}
          {reviewAssignments.some((r) => r.status === 'changes_requested' && r.comment) && (
            <div className="mt-2 space-y-1">
              {reviewAssignments
                .filter((r) => r.status === 'changes_requested' && r.comment)
                .map((r) => (
                  <div key={r.id} className="p-2 bg-red-50 rounded-lg text-xs text-red-700">
                    <span className="font-medium">{r.reviewer.name}:</span> {r.comment}
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Add reviewer */}
      {canManageReviewers && (
        <div>
          {showAddReviewer ? (
            <div className="flex gap-2">
              <select
                value={selectedUser}
                onChange={(e) => setSelectedUser(e.target.value)}
                className="input text-xs flex-1"
              >
                <option value="">Select user...</option>
                {availableUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
              <button onClick={handleAssign} disabled={loading || !selectedUser} className="btn-primary text-xs py-1.5">
                Add
              </button>
              <button onClick={() => setShowAddReviewer(false)} className="btn-ghost text-xs">
                x
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowAddReviewer(true)}
              className="text-xs text-brand-600 hover:text-brand-700"
            >
              + Add reviewer
            </button>
          )}
        </div>
      )}

      {/* Review actions for reviewer */}
      {isReviewer && myReviewStatus === 'pending' && isInReview && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          {showReviewForm ? (
            <div className="space-y-2">
              <textarea
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                className="input text-xs"
                placeholder="Optional comment..."
                rows={2}
              />
              <div className="flex gap-2">
                <button
                  onClick={() => handleSubmitReview('approved')}
                  disabled={loading}
                  className="flex-1 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-medium hover:bg-emerald-700"
                >
                  Approve
                </button>
                <button
                  onClick={() => handleSubmitReview('changes_requested')}
                  disabled={loading}
                  className="flex-1 px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-medium hover:bg-red-700"
                >
                  Request Changes
                </button>
              </div>
              <button onClick={() => setShowReviewForm(false)} className="text-xs text-gray-500">
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowReviewForm(true)}
              className="btn-primary w-full text-xs"
            >
              Submit Review
            </button>
          )}
        </div>
      )}
    </div>
  );
}
