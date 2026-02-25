'use client';

import { useState } from 'react';
import { addComment, deleteComment } from '@/lib/actions/comments';
import { formatDistanceToNow } from 'date-fns';

interface Comment {
  id: string;
  content: string;
  createdAt: string;
  author: { id: string; name: string };
  sectionHeading: string | null;
}

interface CommentSectionProps {
  projectId: string;
  comments: Comment[];
  sections: { id: string; heading: string }[];
  currentUserId: string;
}

export function CommentSection({ projectId, comments, sections, currentUserId }: CommentSectionProps) {
  const [content, setContent] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    setSubmitting(true);
    await addComment(projectId, content.trim(), sectionId || undefined);
    setContent('');
    setSectionId('');
    setSubmitting(false);
  }

  async function handleDelete(commentId: string) {
    await deleteComment(commentId);
  }

  return (
    <div>
      <h2 className="text-sm font-semibold text-stone-900 mb-4">
        Comments ({comments.length})
      </h2>

      {comments.length === 0 ? (
        <p className="text-sm text-stone-400 mb-4">No comments yet. Be the first to comment.</p>
      ) : (
        <div className="space-y-3 mb-6">
          {comments.map((comment) => (
            <div key={comment.id} className="flex gap-3">
              <div className="w-7 h-7 rounded-full bg-stone-200 text-stone-600 flex items-center justify-center text-xs font-medium flex-shrink-0 mt-0.5">
                {comment.author.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-stone-900">{comment.author.name}</span>
                  <span className="text-xs text-stone-400">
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
                    onClick={() => handleDelete(comment.id)}
                    className="text-xs text-stone-400 hover:text-red-500 mt-1"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Comment form */}
      <form onSubmit={handleSubmit} className="space-y-2">
        <div className="flex gap-2">
          <select
            value={sectionId}
            onChange={(e) => setSectionId(e.target.value)}
            className="input text-xs py-1.5 w-auto"
          >
            <option value="">General comment</option>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                On: {s.heading}
              </option>
            ))}
          </select>
        </div>
        <div className="flex gap-2">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="input text-sm flex-1"
            placeholder="Write a comment..."
            rows={2}
          />
          <button
            type="submit"
            disabled={submitting || !content.trim()}
            className="btn-primary self-end"
          >
            Comment
          </button>
        </div>
      </form>
    </div>
  );
}
