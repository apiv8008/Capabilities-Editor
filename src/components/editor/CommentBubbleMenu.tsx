'use client';

import { BubbleMenu } from '@tiptap/react/menus';
import type { Editor } from '@tiptap/react';

interface CommentBubbleMenuProps {
  editor: Editor;
  onAddComment: () => void;
}

export function CommentBubbleMenu({ editor, onAddComment }: CommentBubbleMenuProps) {
  return (
    <BubbleMenu
      editor={editor}
      shouldShow={({ editor: ed }) => {
        const { from, to } = ed.state.selection;
        return from !== to;
      }}
      tippyOptions={{ zIndex: 50, placement: 'bottom', appendTo: () => document.body }}
    >
      <div className="bg-white rounded-lg shadow-lg border border-stone-200 px-1 py-1">
        <button
          type="button"
          onClick={onAddComment}
          className="px-3 py-1.5 text-xs font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-md transition-colors"
        >
          Add Comment
        </button>
      </div>
    </BubbleMenu>
  );
}
