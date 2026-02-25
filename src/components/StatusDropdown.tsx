'use client';

import { useState, useRef, useEffect } from 'react';
import { changeProjectStatus } from '@/lib/actions/projects';
import { PROJECT_STATUS_LABELS, PROJECT_STATUS_COLORS, PROJECT_STATUS_TRANSITIONS } from '@/lib/constants';
import type { ProjectStatus } from '@/lib/constants';

interface StatusDropdownProps {
  projectId: string;
  currentStatus: string;
  canEdit: boolean;
  reviewAssignments: { status: string }[];
}

export function StatusDropdown({ projectId, currentStatus, canEdit, reviewAssignments }: StatusDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const status = currentStatus as ProjectStatus;
  const transitions = PROJECT_STATUS_TRANSITIONS[status] || [];

  const allApproved =
    reviewAssignments.length > 0 &&
    reviewAssignments.every((r) => r.status === 'approved');

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  async function handleStatusChange(newStatus: ProjectStatus) {
    setError('');
    setLoading(true);
    setIsOpen(false);
    try {
      await changeProjectStatus(projectId, newStatus);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to change status');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => canEdit && transitions.length > 0 && setIsOpen(!isOpen)}
        className={`inline-flex items-center gap-1.5 transition-colors duration-150 ${
          canEdit && transitions.length > 0 ? 'cursor-pointer hover:opacity-80' : 'cursor-default'
        }`}
        disabled={loading}
      >
        <span className={`badge ${PROJECT_STATUS_COLORS[status]}`}>
          {loading ? 'Updating...' : PROJECT_STATUS_LABELS[status]}
        </span>
        {canEdit && transitions.length > 0 && (
          <svg className="w-3.5 h-3.5 text-stone-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
          </svg>
        )}
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-1.5 w-56 bg-white rounded-xl border border-stone-200 shadow-lg z-30 py-1.5 animate-in">
          {transitions.map((t) => {
            const needsApproval = t === 'approved' && !allApproved;
            return (
              <button
                key={t}
                onClick={() => !needsApproval && handleStatusChange(t)}
                disabled={needsApproval}
                className={`w-full text-left px-4 py-2.5 text-sm flex items-center gap-2.5 transition-colors duration-100 ${
                  needsApproval
                    ? 'text-stone-400 cursor-not-allowed'
                    : 'text-stone-700 hover:bg-stone-50'
                }`}
                title={needsApproval ? 'All reviewers must approve first' : ''}
              >
                <span className={`badge text-xs ${PROJECT_STATUS_COLORS[t as ProjectStatus]}`}>
                  {PROJECT_STATUS_LABELS[t]}
                </span>
                {needsApproval && (
                  <span className="text-xs text-stone-400 ml-auto">needs approvals</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {error && (
        <p className="absolute top-full left-0 mt-1 text-xs text-red-600 whitespace-nowrap">{error}</p>
      )}
    </div>
  );
}
