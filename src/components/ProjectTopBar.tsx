'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { StatusDropdown } from './StatusDropdown';
import { ReviewWidget } from './ReviewWidget';
import { duplicateProject, archiveProject, deleteProject } from '@/lib/actions/projects';
import { updateProject } from '@/lib/actions/projects';

interface ReviewAssignment {
  id: string;
  status: string;
  comment: string | null;
  reviewer: { id: string; name: string };
  decidedAt: string | null;
}

interface ProjectTopBarProps {
  projectId: string;
  editionName: string;
  departmentName: string;
  ownerName: string;
  targetPublishDate: string;
  currentStatus: string;
  canEdit: boolean;
  reviewAssignments: ReviewAssignment[];
  reviewAssignmentStatuses: { status: string }[];
  users: { id: string; name: string }[];
  isReviewer: boolean;
  myReviewStatus: string | null;
  canManageReviewers: boolean;
  saving: boolean;
  lastSaved: Date | null;
  onSave: () => void;
}

export function ProjectTopBar({
  projectId,
  editionName,
  departmentName,
  ownerName,
  targetPublishDate,
  currentStatus,
  canEdit,
  reviewAssignments,
  reviewAssignmentStatuses,
  users,
  isReviewer,
  myReviewStatus,
  canManageReviewers,
  saving,
  lastSaved,
  onSave,
}: ProjectTopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [localDate, setLocalDate] = useState(targetPublishDate);
  const menuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setShowDeleteConfirm(false);
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [menuOpen]);

  async function handleDuplicate() {
    setMenuOpen(false);
    await duplicateProject(projectId);
  }

  async function handleArchive() {
    setMenuOpen(false);
    await archiveProject(projectId);
    router.refresh();
  }

  async function handleDelete() {
    setMenuOpen(false);
    setShowDeleteConfirm(false);
    await deleteProject(projectId);
  }

  async function handleDateChange(val: string) {
    setLocalDate(val);
    await updateProject(projectId, { targetPublishDate: val || null });
  }

  return (
    <div className="sticky top-0 z-20 bg-white border-b border-stone-200">
      {/* Top row: breadcrumb, status, save, menu */}
      <div className="px-6 py-3 flex items-center justify-between gap-4">
        {/* Left: breadcrumb + status */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-1.5 text-sm text-stone-500 truncate">
            <span>{editionName}</span>
            <span className="text-stone-300">/</span>
            <span>{departmentName}</span>
          </div>

          <div className="w-px h-5 bg-stone-200" />

          <StatusDropdown
            projectId={projectId}
            currentStatus={currentStatus}
            canEdit={canEdit}
            reviewAssignments={reviewAssignmentStatuses}
          />
        </div>

        {/* Right: meta + save + actions */}
        <div className="flex items-center gap-4 flex-shrink-0">
          {/* Slim metadata */}
          <div className="flex items-center gap-3 text-xs text-stone-500">
            <span>{ownerName}</span>
            {(targetPublishDate || canEdit) && (
              <>
                <span className="text-stone-300">|</span>
                {canEdit ? (
                  <input
                    type="date"
                    value={localDate}
                    onChange={(e) => handleDateChange(e.target.value)}
                    className="text-xs text-stone-500 bg-transparent border-0 outline-none cursor-pointer p-0 focus:ring-0"
                    title="Target publish date"
                  />
                ) : (
                  <span>{targetPublishDate || 'No date'}</span>
                )}
              </>
            )}
          </div>

          {lastSaved && (
            <span className="text-xs text-stone-400">
              Saved {lastSaved.toLocaleTimeString()}
            </span>
          )}

          {canEdit && (
            <button
              onClick={onSave}
              disabled={saving}
              className="btn-primary text-sm px-5"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          )}

          {canEdit && (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="p-2 rounded-xl hover:bg-stone-100 transition-colors duration-150 text-stone-500 hover:text-stone-700"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 12a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM12.75 12a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM18.75 12a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z" />
                </svg>
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-48 bg-white rounded-xl border border-stone-200 shadow-lg z-30 py-1.5">
                  <button
                    onClick={handleDuplicate}
                    className="w-full text-left px-4 py-2.5 text-sm text-stone-700 hover:bg-stone-50 transition-colors"
                  >
                    Duplicate
                  </button>
                  <button
                    onClick={handleArchive}
                    className="w-full text-left px-4 py-2.5 text-sm text-stone-700 hover:bg-stone-50 transition-colors"
                  >
                    Archive
                  </button>
                  <div className="border-t border-stone-100 my-1" />
                  {showDeleteConfirm ? (
                    <div className="px-4 py-2.5">
                      <p className="text-xs text-red-600 mb-2">This cannot be undone.</p>
                      <div className="flex gap-2">
                        <button onClick={handleDelete} className="btn-danger text-xs py-1.5 px-3">
                          Delete
                        </button>
                        <button onClick={() => setShowDeleteConfirm(false)} className="btn-ghost text-xs">
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setShowDeleteConfirm(true)}
                      className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                    >
                      Delete
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom row: reviewers */}
      <div className="px-6 pb-3">
        <ReviewWidget
          projectId={projectId}
          reviewAssignments={reviewAssignments}
          users={users}
          isReviewer={isReviewer}
          myReviewStatus={myReviewStatus}
          canManageReviewers={canManageReviewers}
          projectStatus={currentStatus}
          inline
        />
      </div>
    </div>
  );
}
