'use client';

import { useRef, useState, useCallback } from 'react';
import { ProjectEditor, type ProjectEditorHandle, type InlineCommentData } from './ProjectEditor';
import { ProjectTopBar } from './ProjectTopBar';

interface Section {
  id: string;
  heading: string;
  content: string;
  sortOrder: number;
}

interface ReviewAssignment {
  id: string;
  status: string;
  comment: string | null;
  reviewer: { id: string; name: string };
  decidedAt: string | null;
}

interface ProjectPageClientProps {
  project: { id: string; title: string; summary: string; roughNotes: string; status: string };
  sections: Section[];
  canEdit: boolean;
  currentUserId: string;
  inlineComments: InlineCommentData[];
  editionName: string;
  departmentName: string;
  ownerName: string;
  targetPublishDate: string;
  reviewAssignments: ReviewAssignment[];
  reviewAssignmentStatuses: { status: string }[];
  users: { id: string; name: string }[];
  isReviewer: boolean;
  myReviewStatus: string | null;
  canManageReviewers: boolean;
  children: React.ReactNode; // right panel content
}

export function ProjectPageClient({
  project,
  sections,
  canEdit,
  currentUserId,
  inlineComments,
  editionName,
  departmentName,
  ownerName,
  targetPublishDate,
  reviewAssignments,
  reviewAssignmentStatuses,
  users,
  isReviewer,
  myReviewStatus,
  canManageReviewers,
  children,
}: ProjectPageClientProps) {
  const editorRef = useRef<ProjectEditorHandle>(null);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  const handleSave = useCallback(() => {
    editorRef.current?.triggerSave();
  }, []);

  const handleSaveStateChange = useCallback(
    (state: { saving: boolean; lastSaved: Date | null }) => {
      setSaving(state.saving);
      setLastSaved(state.lastSaved);
    },
    []
  );

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <ProjectTopBar
        projectId={project.id}
        editionName={editionName}
        departmentName={departmentName}
        ownerName={ownerName}
        targetPublishDate={targetPublishDate}
        currentStatus={project.status}
        canEdit={canEdit}
        reviewAssignments={reviewAssignments}
        reviewAssignmentStatuses={reviewAssignmentStatuses}
        users={users}
        isReviewer={isReviewer}
        myReviewStatus={myReviewStatus}
        canManageReviewers={canManageReviewers}
        saving={saving}
        lastSaved={lastSaved}
        onSave={handleSave}
      />

      <div className="flex flex-1 overflow-hidden">
        {/* Main editor area */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-3xl mx-auto px-8 py-8">
            <ProjectEditor
              ref={editorRef}
              project={project}
              sections={sections}
              canEdit={canEdit}
              currentUserId={currentUserId}
              inlineComments={inlineComments}
              onSaveStateChange={handleSaveStateChange}
            />
          </div>
        </div>

        {/* Right panel */}
        {children}
      </div>
    </div>
  );
}
