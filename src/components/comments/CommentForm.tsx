'use client';

import { useState } from 'react';

interface CommentFormProps {
  onSubmit: (content: string) => Promise<void>;
  placeholder?: string;
  buttonLabel?: string;
  compact?: boolean;
}

export function CommentForm({
  onSubmit,
  placeholder = 'Write a comment...',
  buttonLabel = 'Comment',
  compact = false,
}: CommentFormProps) {
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onSubmit(content.trim());
      setContent('');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        className={`input text-sm flex-1 ${compact ? 'py-1.5' : ''}`}
        placeholder={placeholder}
        rows={compact ? 1 : 2}
      />
      <button
        type="submit"
        disabled={submitting || !content.trim()}
        className={`btn-primary self-end ${compact ? 'text-xs px-2 py-1.5' : 'text-sm'}`}
      >
        {submitting ? '...' : buttonLabel}
      </button>
    </form>
  );
}
