'use client';

import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import {
  resolveInlineComment,
  reopenInlineComment,
  addInlineCommentReply,
} from '@/lib/actions/inlineComments';
import { CommentForm } from './CommentForm';
import type { InlineCommentData } from '@/components/ProjectEditor';

interface InlineCommentThreadProps {
  comment: InlineCommentData;
  currentUserId: string;
  onClickAnchor?: (commentId: string, sectionId: string | null) => void;
}

export function InlineCommentThread({
  comment,
  currentUserId,
  onClickAnchor,
}: InlineCommentThreadProps) {
  const [acting, setActing] = useState(false);

  const isAuthor = comment.author.id === currentUserId;

  async function handleResolve() {
    setActing(true);
    try {
      await resolveInlineComment(comment.id);
    } catch (err) {
      console.error('Failed to resolve comment:', err);
    } finally {
      setActing(false);
    }
  }

  async function handleReopen() {
    setActing(true);
    try {
      await reopenInlineComment(comment.id);
    } catch (err) {
      console.error('Failed to reopen comment:', err);
    } finally {
      setActing(false);
    }
  }

  async function handleReply(content: string) {
    await addInlineCommentReply({
      inlineCommentId: comment.id,
      content,
    });
  }

  // Collapsed resolved state
  if (comment.resolved) {
    return (
      <div className="flex items-center gap-2 py-2 px-3 bg-stone-50 rounded-lg text-xs text-stone-500">
        <div className="w-5 h-5 rounded-full bg-stone-200 text-stone-500 flex items-center justify-center text-[10px] font-medium flex-shrink-0">
          {comment.author.name.charAt(0)}
        </div>
        <span className="flex-1 truncate">
          {comment.author.name} commented on &ldquo;{comment.anchorText.slice(0, 30)}{comment.anchorText.length > 30 ? '...' : ''}&rdquo;
        </span>
        <span className="badge bg-green-100 text-green-700 text-[10px] flex-shrink-0">Resolved</span>
        <button
          type="button"
          onClick={handleReopen}
          disabled={acting}
          className="text-[10px] text-brand-600 hover:text-brand-700 flex-shrink-0"
        >
          Re-open
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {/* Main comment */}
      <div className="flex gap-2">
        <div className="w-6 h-6 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-xs font-medium flex-shrink-0 mt-0.5">
          {comment.author.name.charAt(0)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-stone-900">{comment.author.name}</span>
            <span className="text-[10px] text-stone-400">
              {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
            </span>
          </div>

          {/* Anchor text excerpt */}
          <button
            type="button"
            onClick={() => onClickAnchor?.(comment.id, comment.sectionId)}
            className="block mt-1 text-[11px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 truncate max-w-full text-left hover:bg-amber-100 transition-colors"
          >
            &ldquo;{comment.anchorText.slice(0, 60)}{comment.anchorText.length > 60 ? '...' : ''}&rdquo;
          </button>

          <p className="text-sm text-stone-700 mt-1 whitespace-pre-wrap">{comment.content}</p>

          {/* Resolve button (author only) */}
          {isAuthor && (
            <button
              type="button"
              onClick={handleResolve}
              disabled={acting}
              className="text-xs text-green-600 hover:text-green-700 mt-1"
            >
              {acting ? '...' : 'Resolve'}
            </button>
          )}
        </div>
      </div>

      {/* Replies */}
      {comment.replies.length > 0 && (
        <div className="ml-8 space-y-2 border-l-2 border-stone-100 pl-3">
          {comment.replies.map((reply) => (
            <div key={reply.id} className="flex gap-2">
              <div className="w-5 h-5 rounded-full bg-stone-200 text-stone-500 flex items-center justify-center text-[10px] font-medium flex-shrink-0 mt-0.5">
                {reply.author.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-stone-800">{reply.author.name}</span>
                  <span className="text-[10px] text-stone-400">
                    {formatDistanceToNow(new Date(reply.createdAt), { addSuffix: true })}
                  </span>
                </div>
                <p className="text-xs text-stone-600 mt-0.5 whitespace-pre-wrap">{reply.content}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reply form */}
      <div className="ml-8">
        <CommentForm
          onSubmit={handleReply}
          placeholder="Reply..."
          buttonLabel="Reply"
          compact
        />
      </div>
    </div>
  );
}
