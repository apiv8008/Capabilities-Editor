'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { duplicateProject, archiveProject, deleteProject } from '@/lib/actions/projects';

interface ProjectActionsProps {
  projectId: string;
  canEdit: boolean;
}

export function ProjectActions({ projectId, canEdit }: ProjectActionsProps) {
  const [showConfirm, setShowConfirm] = useState(false);
  const router = useRouter();

  async function handleDuplicate() {
    await duplicateProject(projectId);
  }

  async function handleArchive() {
    await archiveProject(projectId);
    router.refresh();
  }

  async function handleDelete() {
    await deleteProject(projectId);
  }

  if (!canEdit) return null;

  return (
    <div className="card p-4">
      <h3 className="text-xs font-semibold text-stone-500 uppercase tracking-wide mb-3">
        Actions
      </h3>
      <div className="space-y-1.5">
        <button onClick={handleDuplicate} className="w-full text-left px-3 py-2 rounded-lg text-xs text-stone-700 hover:bg-stone-50 transition-colors">
          Duplicate project
        </button>
        <button onClick={handleArchive} className="w-full text-left px-3 py-2 rounded-lg text-xs text-stone-700 hover:bg-stone-50 transition-colors">
          Archive project
        </button>
        {showConfirm ? (
          <div className="p-2 bg-red-50 rounded-lg">
            <p className="text-xs text-red-700 mb-2">Are you sure? This cannot be undone.</p>
            <div className="flex gap-2">
              <button onClick={handleDelete} className="btn-danger text-xs py-1">
                Delete
              </button>
              <button onClick={() => setShowConfirm(false)} className="btn-ghost text-xs">
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setShowConfirm(true)}
            className="w-full text-left px-3 py-2 rounded-lg text-xs text-red-600 hover:bg-red-50 transition-colors"
          >
            Delete project
          </button>
        )}
      </div>
    </div>
  );
}
