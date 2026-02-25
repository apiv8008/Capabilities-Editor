'use client';

import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { addComment, deleteComment } from '@/lib/actions/comments';
import { InlineCommentThread } from './InlineCommentThread';
import { CommentForm } from './CommentForm';
import type { InlineCommentData } from '@/components/ProjectEditor';

interface SectionComment {
  id: string;
  content: string;
  createdAt: string;
  author: { id: string; name: string };
  sectionHeading: string | null;
}

interface UnifiedCommentPanelProps {
  projectId: string;
  sectionComments: SectionComment[];
  inlineComments: InlineCommentData[];
  sections: { id: string; heading: string }[];
  currentUserId: string;
  onClickInlineComment?: (commentId: string, sectionId: string | null) => void;
}

interface GroupedComments {
  heading: string;
  sectionId: string | null;
  inline: InlineCommentData[];
  section: SectionComment[];
}

function groupComments(
  sectionComments: SectionComment[],
  inlineComments: InlineCommentData[],
  sections: { id: string; heading: string }[]
): GroupedComments[] {
  const groups: GroupedComments[] = [];

  // General group (comments without section)
  const generalSection = sectionComments.filter((c) => !c.sectionHeading);
  const generalInline: InlineCommentData[] = []; // inline comments always have a section
  if (generalSection.length > 0 || generalInline.length > 0) {
    groups.push({
      heading: 'General',
      sectionId: null,
      inline: generalInline,
      section: generalSection,
    });
  }

  // Per-section groups
  for (const sec of sections) {
    const secInline = inlineComments.filter((ic) => ic.sectionId === sec.id);
    const secComments = sectionComments.filter((c) => c.sectionHeading === sec.heading);
    if (secInline.length > 0 || secComments.length > 0) {
      groups.push({
        heading: sec.heading,
        sectionId: sec.id,
        inline: secInline,
        section: secComments,
      });
    }
  }

  return groups;
}

export function UnifiedCommentPanel({
  projectId,
  sectionComments,
  inlineComments,
  sections,
  currentUserId,
  onClickInlineComment,
}: UnifiedCommentPanelProps) {
  const [newCommentSectionId, setNewCommentSectionId] = useState('');

  const totalCount = sectionComments.length + inlineComments.length;
  const groups = groupComments(sectionComments, inlineComments, sections);

  async function handleAddSectionComment(content: string) {
    await addComment(projectId, content, newCommentSectionId || undefined);
    setNewCommentSectionId('');
  }

  async function handleDeleteComment(commentId: string) {
    await deleteComment(commentId);
  }

  return (
    <div className="bg-white rounded-xl border border-stone-200">
      <div className="px-4 py-3 border-b border-stone-200">
        <h3 className="text-sm font-semibold text-stone-900">
          Comments ({totalCount})
        </h3>
      </div>

      <div className="p-4 space-y-4 max-h-[500px] overflow-y-auto">
        {totalCount === 0 ? (
          <p className="text-xs text-stone-400">No comments yet. Highlight text in the editor to add inline comments, or use the form below for general comments.</p>
        ) : (
          groups.map((group) => (
            <div key={group.heading}>
              {/* Section divider */}
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[10px] font-semibold text-stone-500 uppercase tracking-wider">
                  {group.heading}
                </span>
                <div className="flex-1 h-px bg-stone-100" />
              </div>

              <div className="space-y-3">
                {/* Inline comments first */}
                {group.inline.map((ic) => (
                  <InlineCommentThread
                    key={ic.id}
                    comment={ic}
                    currentUserId={currentUserId}
                    onClickAnchor={onClickInlineComment}
                  />
                ))}

                {/* Section-level comments */}
                {group.section.map((comment) => (
                  <div key={comment.id} className="flex gap-2">
                    <div className="w-6 h-6 rounded-full bg-stone-200 text-stone-600 flex items-center justify-center text-xs font-medium flex-shrink-0 mt-0.5">
                      {comment.author.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-stone-900">{comment.author.name}</span>
                        <span className="text-[10px] text-stone-400">
                          {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                        </span>
                        {comment.sectionHeading && (
                          <span className="badge bg-stone-100 text-stone-500 text-[10px]">
                            {comment.sectionHeading}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-stone-700 mt-0.5 whitespace-pre-wrap">{comment.content}</p>
                      {comment.author.id === currentUserId && (
                        <button
                          type="button"
                          onClick={() => handleDeleteComment(comment.id)}
                          className="text-xs text-stone-400 hover:text-red-500 mt-1"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add section-level comment form */}
      <div className="px-4 py-3 border-t border-stone-200 space-y-2">
        <select
          value={newCommentSectionId}
          onChange={(e) => setNewCommentSectionId(e.target.value)}
          className="input text-xs py-1.5 w-full"
        >
          <option value="">General comment</option>
          {sections.map((s) => (
            <option key={s.id} value={s.id}>
              On: {s.heading}
            </option>
          ))}
        </select>
        <CommentForm
          onSubmit={handleAddSectionComment}
          placeholder="Write a comment..."
          buttonLabel="Comment"
        />
      </div>
    </div>
  );
}
