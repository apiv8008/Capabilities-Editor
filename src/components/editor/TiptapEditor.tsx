'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import { useRef, useEffect, useCallback } from 'react';
import type { Editor } from '@tiptap/react';
import { getExtensions } from './extensions';
import { parseEditorContent } from '@/lib/contentMigration';

interface TiptapEditorProps {
  sectionId: string;
  initialContent: string;
  placeholder?: string;
  editable: boolean;
  onSave: (sectionId: string, json: string) => Promise<void>;
  onFocus?: () => void;
  activeCommentId?: string | null;
  onCommentCreate?: (sectionId: string, anchorText: string) => void;
  onEditorReady?: (editor: Editor) => void;
}

export function TiptapEditor({
  sectionId,
  initialContent,
  placeholder,
  editable,
  onSave,
  onFocus,
  onEditorReady,
}: TiptapEditorProps) {
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSaveRef = useRef(onSave);
  const sectionIdRef = useRef(sectionId);

  // Keep refs up to date to avoid stale closures
  useEffect(() => {
    onSaveRef.current = onSave;
  }, [onSave]);

  useEffect(() => {
    sectionIdRef.current = sectionId;
  }, [sectionId]);

  const parsedContent = parseEditorContent(initialContent);

  const editor = useEditor({
    extensions: getExtensions({ placeholder }),
    content: parsedContent,
    editable,
    immediatelyRender: false,
    onUpdate: ({ editor: editorInstance }) => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        const json = JSON.stringify(editorInstance.getJSON());
        onSaveRef.current(sectionIdRef.current, json);
      }, 2000);
    },
    onFocus: () => {
      onFocus?.();
    },
  });

  // Notify parent when editor is ready
  useEffect(() => {
    if (editor && onEditorReady) {
      onEditorReady(editor);
    }
  }, [editor, onEditorReady]);

  // Cleanup autosave timer on unmount
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  return (
    <EditorContent
      editor={editor}
      className="tiptap-editor"
    />
  );
}
