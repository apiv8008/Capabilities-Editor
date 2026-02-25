'use client';

import type { Editor } from '@tiptap/react';

interface EditorToolbarProps {
  editor: Editor | null;
  onAddComment?: () => void;
  disabled?: boolean;
}

interface ToolbarButtonProps {
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  label: string;
  title: string;
  className?: string;
}

function ToolbarButton({ onClick, active, disabled, label, title, className }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`px-2 py-1 text-xs font-medium rounded hover:bg-stone-100 transition-colors ${
        active ? 'bg-brand-100 text-brand-700' : ''
      } ${disabled ? 'text-stone-400 cursor-not-allowed hover:bg-transparent' : ''} ${className || ''}`}
    >
      {label}
    </button>
  );
}

function ToolbarDivider() {
  return <div className="w-px h-5 bg-stone-300 mx-1" />;
}

export function EditorToolbar({ editor, onAddComment, disabled }: EditorToolbarProps) {
  if (!editor) return null;

  const isDisabled = disabled || false;
  const hasSelection = editor ? !editor.state.selection.empty : false;

  function run(callback: () => boolean | void) {
    if (isDisabled) return;
    callback();
  }

  return (
    <div className="flex items-center gap-1 p-2 border-b border-stone-200 bg-white sticky top-0 z-10 flex-wrap">
      {/* Text formatting */}
      <ToolbarButton
        onClick={() => run(() => editor.chain().focus().toggleBold().run())}
        active={editor.isActive('bold')}
        disabled={isDisabled}
        label="B"
        title="Bold"
        className="font-bold"
      />
      <ToolbarButton
        onClick={() => run(() => editor.chain().focus().toggleItalic().run())}
        active={editor.isActive('italic')}
        disabled={isDisabled}
        label="I"
        title="Italic"
        className="italic"
      />
      <ToolbarButton
        onClick={() => run(() => editor.chain().focus().toggleUnderline().run())}
        active={editor.isActive('underline')}
        disabled={isDisabled}
        label="U"
        title="Underline"
        className="underline"
      />
      <ToolbarButton
        onClick={() => run(() => editor.chain().focus().toggleStrike().run())}
        active={editor.isActive('strike')}
        disabled={isDisabled}
        label="S"
        title="Strikethrough"
        className="line-through"
      />
      <ToolbarButton
        onClick={() => run(() => editor.chain().focus().toggleCode().run())}
        active={editor.isActive('code')}
        disabled={isDisabled}
        label="<>"
        title="Inline code"
      />
      <ToolbarButton
        onClick={() => {
          if (isDisabled) return;
          const url = window.prompt('Enter URL:');
          if (url) {
            editor.chain().focus().setLink({ href: url }).run();
          }
        }}
        active={editor.isActive('link')}
        disabled={isDisabled}
        label="Link"
        title="Insert link"
      />

      <ToolbarDivider />

      {/* Headings */}
      <ToolbarButton
        onClick={() => run(() => editor.chain().focus().toggleHeading({ level: 1 }).run())}
        active={editor.isActive('heading', { level: 1 })}
        disabled={isDisabled}
        label="H1"
        title="Heading 1"
      />
      <ToolbarButton
        onClick={() => run(() => editor.chain().focus().toggleHeading({ level: 2 }).run())}
        active={editor.isActive('heading', { level: 2 })}
        disabled={isDisabled}
        label="H2"
        title="Heading 2"
      />
      <ToolbarButton
        onClick={() => run(() => editor.chain().focus().toggleHeading({ level: 3 }).run())}
        active={editor.isActive('heading', { level: 3 })}
        disabled={isDisabled}
        label="H3"
        title="Heading 3"
      />

      <ToolbarDivider />

      {/* Lists */}
      <ToolbarButton
        onClick={() => run(() => editor.chain().focus().toggleBulletList().run())}
        active={editor.isActive('bulletList')}
        disabled={isDisabled}
        label="UL"
        title="Bullet list"
      />
      <ToolbarButton
        onClick={() => run(() => editor.chain().focus().toggleOrderedList().run())}
        active={editor.isActive('orderedList')}
        disabled={isDisabled}
        label="OL"
        title="Ordered list"
      />

      <ToolbarDivider />

      {/* Blocks */}
      <ToolbarButton
        onClick={() => run(() => editor.chain().focus().toggleBlockquote().run())}
        active={editor.isActive('blockquote')}
        disabled={isDisabled}
        label="BQ"
        title="Blockquote"
      />
      <ToolbarButton
        onClick={() => run(() => editor.chain().focus().toggleCodeBlock().run())}
        active={editor.isActive('codeBlock')}
        disabled={isDisabled}
        label="Code"
        title="Code block"
      />
      <ToolbarButton
        onClick={() => {
          if (isDisabled) return;
          const url = window.prompt('Enter image URL:');
          if (url) {
            editor.chain().focus().setImage({ src: url }).run();
          }
        }}
        active={false}
        disabled={isDisabled}
        label="IMG"
        title="Insert image (URL)"
      />
      <ToolbarButton
        onClick={() =>
          run(() =>
            editor
              .chain()
              .focus()
              .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
              .run()
          )
        }
        active={false}
        disabled={isDisabled}
        label="Table"
        title="Insert 3x3 table"
      />
      <ToolbarButton
        onClick={() => run(() => editor.chain().focus().setHorizontalRule().run())}
        active={false}
        disabled={isDisabled}
        label="HR"
        title="Horizontal rule"
      />

      <ToolbarDivider />

      {/* Undo/Redo */}
      <ToolbarButton
        onClick={() => run(() => editor.chain().focus().undo().run())}
        active={false}
        disabled={isDisabled || !editor.can().undo()}
        label="Undo"
        title="Undo"
      />
      <ToolbarButton
        onClick={() => run(() => editor.chain().focus().redo().run())}
        active={false}
        disabled={isDisabled || !editor.can().redo()}
        label="Redo"
        title="Redo"
      />

      <ToolbarDivider />

      {/* Comment */}
      <ToolbarButton
        onClick={() => {
          if (isDisabled || !hasSelection || !onAddComment) return;
          onAddComment();
        }}
        active={false}
        disabled={isDisabled || !hasSelection}
        label="Comment"
        title="Add comment to selected text"
        className="text-amber-600"
      />
    </div>
  );
}
