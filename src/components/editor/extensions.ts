import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import { TableKit } from '@tiptap/extension-table';
import Placeholder from '@tiptap/extension-placeholder';
import { CommentMark } from './commentMark';

interface ExtensionOptions {
  placeholder?: string;
  onCommentActivated?: (commentId: string | null) => void;
}

export function getExtensions(options: ExtensionOptions = {}) {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
    }),
    Image,
    TableKit.configure({
      table: {
        resizable: false,
      },
    }),
    Placeholder.configure({
      placeholder: options.placeholder || 'Start writing...',
    }),
    CommentMark.configure({
      onCommentActivated: options.onCommentActivated,
    }),
  ];
}
