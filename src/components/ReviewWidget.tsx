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
  inline?: boolean;
}

export function ReviewWidget({
  projectId,
  reviewAssignments,
  users,
  isReviewer,
  myReviewStatus,
  canManageReviewers,
  projectStatus,
  inline,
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

  const statusDot: Record<string, string> = {
    pending: 'bg-stone-300',
    approved: 'bg-emerald-500',
    changes_requested: 'bg-red-500',
  };

  const isInReview = projectStatus === 'pm_review' || projectStatus === 'editor_review';

  // ── Inline layout (horizontal strip for top bar) ──
  if (inline) {
    return (
      <div className="flex items-center gap-2">
        {/* Reviewer avatars with status dots */}
        {reviewAssignments.map((ra) => (
          <div key={ra.id} className="relative group" title={`${ra.reviewer.name} — ${ra.status.replace('_', ' ')}`}>
            <div className="w-6 h-6 rounded-full bg-stone-200 flex items-center justify-center text-[10px] font-medium text-stone-600">
              {ra.reviewer.name.charAt(0)}
            </div>
            <span className={`absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full ring-2 ring-white ${statusDot[ra.status] || 'bg-stone-300'}`} />
            {canManageReviewers && (
              <button
                onClick={() => handleRemove(ra.reviewer.id)}
                className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-stone-500 text-white items-center justify-center text-[8px] hidden group-hover:flex"
                title="Remove"
              >
                ×
              </button>
            )}
          </div>
        ))}

        {/* Add reviewer inline */}
        {canManageReviewers && (
          <>
            {showAddReviewer ? (
              <div className="flex items-center gap-1.5">
                <select
                  value={selectedUser}
                  onChange={(e) => setSelectedUser(e.target.value)}
                  className="text-xs border border-stone-200 rounded-lg px-2 py-1 bg-white focus:ring-1 focus:ring-stone-400 outline-none"
                >
                  <option value="">Select...</option>
                  {availableUsers.map((u) => (
                    <option key={u.id} value={u.id}>{u.name}</option>
                  ))}
                </select>
                <button onClick={handleAssign} disabled={loading || !selectedUser} className="text-xs font-medium text-stone-700 hover:text-stone-900 px-1.5 py-0.5 rounded hover:bg-stone-100">
                  Add
                </button>
                <button onClick={() => setShowAddReviewer(false)} className="text-stone-400 hover:text-stone-600">
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowAddReviewer(true)}
                className="w-6 h-6 rounded-full border border-dashed border-stone-300 flex items-center justify-center text-stone-400 hover:border-stone-400 hover:text-stone-600 transition-colors"
                title="Add reviewer"
              >
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
              </button>
            )}
          </>
        )}

        {/* Inline review actions */}
        {isReviewer && myReviewStatus === 'pending' && isInReview && (
          <>
            <div className="w-px h-4 bg-stone-200 mx-1" />
            {showReviewForm ? (
              <div className="flex items-center gap-1.5">
                <input
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  className="text-xs border border-stone-200 rounded-lg px-2 py-1 bg-white w-32 focus:ring-1 focus:ring-stone-400 outline-none"
                  placeholder="Comment..."
                />
                <button
                  onClick={() => handleSubmitReview('approved')}
                  disabled={loading}
                  className="text-xs font-medium text-emerald-600 hover:text-emerald-700 px-1.5 py-0.5 rounded hover:bg-emerald-50"
                >
                  Approve
                </button>
                <button
                  onClick={() => handleSubmitReview('changes_requested')}
                  disabled={loading}
                  className="text-xs font-medium text-red-600 hover:text-red-700 px-1.5 py-0.5 rounded hover:bg-red-50"
                >
                  Reject
                </button>
                <button onClick={() => setShowReviewForm(false)} className="text-stone-400 hover:text-stone-600">
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowReviewForm(true)}
                className="text-xs font-medium text-stone-600 hover:text-stone-800 px-2 py-1 rounded-lg hover:bg-stone-100 transition-colors"
              >
                Review
              </button>
            )}
          </>
        )}
      </div>
    );
  }

  // ── Card layout (sidebar) ──
  return (
    <div className="card p-5">
      <h3 className="section-label mb-4">Reviewers</h3>

      {reviewAssignments.length === 0 ? (
        <p className="text-sm text-stone-400 mb-2">No reviewers assigned</p>
      ) : (
        <div className="space-y-2.5 mb-3">
          {reviewAssignments.map((ra) => (
            <div key={ra.id} className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-stone-200 flex items-center justify-center text-xs font-medium text-stone-600">
                  {ra.reviewer.name.charAt(0)}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-stone-900">{ra.reviewer.name}</span>
                  <span className={`w-2 h-2 rounded-full ${statusDot[ra.status] || 'bg-stone-300'}`} />
                </div>
              </div>
              {canManageReviewers && (
                <button
                  onClick={() => handleRemove(ra.reviewer.id)}
                  className="text-xs text-stone-400 hover:text-red-500 transition-colors"
                  title="Remove reviewer"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          ))}
          {reviewAssignments.some((r) => r.status === 'changes_requested' && r.comment) && (
            <div className="mt-2 space-y-1.5">
              {reviewAssignments
                .filter((r) => r.status === 'changes_requested' && r.comment)
                .map((r) => (
                  <div key={r.id} className="p-2.5 bg-red-50 rounded-xl text-sm text-red-700">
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
                className="input text-sm flex-1"
              >
                <option value="">Select user...</option>
                {availableUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
              <button onClick={handleAssign} disabled={loading || !selectedUser} className="btn-primary text-xs py-2">
                Add
              </button>
              <button onClick={() => setShowAddReviewer(false)} className="btn-ghost text-xs">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowAddReviewer(true)}
              className="text-sm text-brand-600 hover:text-brand-700 font-medium transition-colors"
            >
              + Add reviewer
            </button>
          )}
        </div>
      )}

      {/* Review actions for reviewer */}
      {isReviewer && myReviewStatus === 'pending' && isInReview && (
        <div className="mt-3 pt-3 border-t border-stone-100">
          {showReviewForm ? (
            <div className="space-y-2.5">
              <textarea
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                className="input text-sm"
                placeholder="Optional comment..."
                rows={2}
              />
              <div className="flex gap-2">
                <button
                  onClick={() => handleSubmitReview('approved')}
                  disabled={loading}
                  className="flex-1 px-3 py-2 bg-emerald-600 text-white rounded-xl text-sm font-medium hover:bg-emerald-700 transition-colors"
                >
                  Approve
                </button>
                <button
                  onClick={() => handleSubmitReview('changes_requested')}
                  disabled={loading}
                  className="flex-1 px-3 py-2 bg-red-600 text-white rounded-xl text-sm font-medium hover:bg-red-700 transition-colors"
                >
                  Request Changes
                </button>
              </div>
              <button onClick={() => setShowReviewForm(false)} className="text-xs text-stone-500 hover:text-stone-700">
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowReviewForm(true)}
              className="btn-primary w-full text-sm"
            >
              Submit Review
            </button>
          )}
        </div>
      )}
    </div>
  );
}
