'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { updateProject, updateSection, saveProject } from '@/lib/actions/projects';
import { createInlineComment } from '@/lib/actions/inlineComments';
import { TiptapEditor } from './editor/TiptapEditor';
import { EditorToolbar } from './editor/EditorToolbar';
import { CommentBubbleMenu } from './editor/CommentBubbleMenu';
import type { Editor } from '@tiptap/react';

interface Section {
  id: string;
  heading: string;
  content: string;
  sortOrder: number;
}

export interface InlineCommentData {
  id: string;
  content: string;
  anchorText: string;
  resolved: boolean;
  createdAt: string;
  sectionId: string | null;
  sectionHeading: string | null;
  author: { id: string; name: string };
  replies: {
    id: string;
    content: string;
    createdAt: string;
    author: { id: string; name: string };
  }[];
}

interface ProjectEditorProps {
  project: { id: string; title: string; summary: string; roughNotes: string; status: string };
  sections: Section[];
  canEdit: boolean;
  currentUserId: string;
  inlineComments: InlineCommentData[];
  onInlineCommentCreated?: () => void;
}

// Placeholder text per section type (by heading keyword)
function getPlaceholder(heading: string): string {
  const lower = heading.toLowerCase();
  if (lower.includes("what's new") || lower.includes('whats_new') || lower.includes('changes'))
    return 'Describe what changed...';
  if (lower.includes('summary') || lower.includes('overview'))
    return 'Provide a high-level overview...';
  return 'Start writing...';
}

export function ProjectEditor({
  project,
  sections,
  canEdit,
  currentUserId,
  inlineComments,
  onInlineCommentCreated,
}: ProjectEditorProps) {
  const [title, setTitle] = useState(project.title);
  const [summary, setSummary] = useState(project.summary);
  const [roughNotes, setRoughNotes] = useState(project.roughNotes);
  const [activeEditor, setActiveEditor] = useState<Editor | null>(null);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const roughNotesTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const editorsRef = useRef<Map<string, Editor>>(new Map());

  // Inline comment creation state
  const [commentFormVisible, setCommentFormVisible] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentAnchorText, setCommentAnchorText] = useState('');
  const [commentSubmitting, setCommentSubmitting] = useState(false);

  // Autosave debounce for rough notes
  const scheduleRoughNotesSave = useCallback(
    (value: string) => {
      if (roughNotesTimerRef.current) clearTimeout(roughNotesTimerRef.current);
      roughNotesTimerRef.current = setTimeout(async () => {
        await updateProject(project.id, { roughNotes: value });
        setLastSaved(new Date());
      }, 2000);
    },
    [project.id]
  );

  function handleRoughNotesChange(value: string) {
    setRoughNotes(value);
    scheduleRoughNotesSave(value);
  }

  async function handleSectionSave(sectionId: string, json: string) {
    await updateSection(sectionId, json);
    setLastSaved(new Date());
  }

  async function handleTitleBlur() {
    if (title !== project.title) {
      await updateProject(project.id, { title });
      setLastSaved(new Date());
    }
  }

  async function handleSummaryBlur() {
    if (summary !== project.summary) {
      await updateProject(project.id, { summary });
      setLastSaved(new Date());
    }
  }

  async function handleExplicitSave() {
    setSaving(true);
    try {
      // Save all section editors
      const entries = Array.from(editorsRef.current.entries());
      for (const [sectionId, editor] of entries) {
        const json = JSON.stringify(editor.getJSON());
        await updateSection(sectionId, json);
      }
      await updateProject(project.id, { title, summary, roughNotes });
      await saveProject(project.id);
      setLastSaved(new Date());
    } finally {
      setSaving(false);
    }
  }

  // Start inline comment creation flow
  function startCommentCreation() {
    if (!activeEditor || !activeSection) return;
    const { from, to } = activeEditor.state.selection;
    if (from === to) return;

    const anchorText = activeEditor.state.doc.textBetween(from, to, ' ');
    setCommentAnchorText(anchorText);
    setCommentText('');
    setCommentFormVisible(true);
  }

  async function submitComment() {
    if (!activeEditor || !activeSection || !commentText.trim() || !commentAnchorText) return;
    setCommentSubmitting(true);
    try {
      const commentId = await createInlineComment({
        projectId: project.id,
        sectionId: activeSection,
        content: commentText.trim(),
        anchorText: commentAnchorText,
      });

      // Apply the comment mark to the selected text
      activeEditor.chain().focus().setComment(commentId).run();

      // Save the section content with the new mark
      const json = JSON.stringify(activeEditor.getJSON());
      await updateSection(activeSection, json);

      setCommentFormVisible(false);
      setCommentText('');
      setCommentAnchorText('');
      setLastSaved(new Date());
      onInlineCommentCreated?.();
    } catch (err) {
      console.error('Failed to create inline comment:', err);
    } finally {
      setCommentSubmitting(false);
    }
  }

  function cancelComment() {
    setCommentFormVisible(false);
    setCommentText('');
    setCommentAnchorText('');
  }

  // Cleanup timers
  useEffect(() => {
    return () => {
      if (roughNotesTimerRef.current) clearTimeout(roughNotesTimerRef.current);
    };
  }, []);

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex-1">
          {canEdit ? (
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={handleTitleBlur}
              className="text-2xl font-semibold text-gray-900 w-full bg-transparent border-0 outline-none focus:ring-0 p-0"
              placeholder="Project title..."
            />
          ) : (
            <h1 className="text-2xl font-semibold text-gray-900">{title}</h1>
          )}
        </div>
        <div className="flex items-center gap-3 ml-4">
          {lastSaved && (
            <span className="text-xs text-gray-400">
              Saved {lastSaved.toLocaleTimeString()}
            </span>
          )}
          {canEdit && (
            <button
              onClick={handleExplicitSave}
              disabled={saving}
              className="btn-primary text-sm"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          )}
        </div>
      </div>

      {/* Summary */}
      <div className="mb-6">
        {canEdit ? (
          <textarea
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            onBlur={handleSummaryBlur}
            className="w-full text-sm text-gray-600 bg-transparent border-0 outline-none resize-none p-0 focus:ring-0"
            placeholder="Brief summary of this project..."
            rows={2}
          />
        ) : (
          summary && <p className="text-sm text-gray-600">{summary}</p>
        )}
      </div>

      {/* Rough Notes -- LOCKED: plain textarea, NOT Tiptap */}
      <div className="mb-6">
        <div className="rounded-xl border border-amber-200 bg-amber-50/30">
          <div className="px-4 py-3 border-b border-amber-200 bg-amber-50/50 rounded-t-xl">
            <h3 className="text-sm font-medium text-amber-800">Rough Notes</h3>
            <p className="text-xs text-amber-600 mt-0.5">Freeform content, ideas, and raw notes</p>
          </div>
          <div className="p-4">
            {canEdit ? (
              <textarea
                value={roughNotes}
                onChange={(e) => handleRoughNotesChange(e.target.value)}
                className="w-full min-h-[80px] text-sm bg-transparent border-0 outline-none resize-y p-0 focus:ring-0"
                placeholder="Jot down rough notes, ideas, links, or anything related to this project..."
              />
            ) : (
              roughNotes ? (
                <p className="text-sm text-gray-700 whitespace-pre-wrap">{roughNotes}</p>
              ) : (
                <p className="text-sm text-gray-400 italic">No rough notes</p>
              )
            )}
          </div>
        </div>
      </div>

      {/* Shared Toolbar + Inline Comment Form */}
      {canEdit && (
        <div className="mb-4 rounded-xl border border-gray-200 bg-white">
          <EditorToolbar
            editor={activeEditor}
            onAddComment={startCommentCreation}
            disabled={!activeEditor}
          />

          {/* Inline comment creation form */}
          {commentFormVisible && (
            <div className="px-4 py-3 border-t border-gray-200 bg-amber-50/50">
              <div className="text-xs text-gray-500 mb-1">
                Commenting on: <span className="font-medium text-gray-700">&ldquo;{commentAnchorText.slice(0, 80)}{commentAnchorText.length > 80 ? '...' : ''}&rdquo;</span>
              </div>
              <div className="flex gap-2 mt-2">
                <textarea
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  className="input text-sm flex-1"
                  placeholder="Write your comment..."
                  rows={2}
                  autoFocus
                />
                <div className="flex flex-col gap-1">
                  <button
                    type="button"
                    onClick={submitComment}
                    disabled={commentSubmitting || !commentText.trim()}
                    className="btn-primary text-xs px-3 py-1.5"
                  >
                    {commentSubmitting ? '...' : 'Add'}
                  </button>
                  <button
                    type="button"
                    onClick={cancelComment}
                    className="text-xs text-gray-500 hover:text-gray-700 px-3 py-1.5"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Sections */}
      <div className="space-y-6">
        {sections.map((section) => {
          const isFocused = activeSection === section.id;

          return (
            <div
              key={section.id}
              className={`rounded-xl border transition-colors ${
                isFocused ? 'border-brand-300 shadow-sm' : 'border-gray-200'
              }`}
            >
              <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50 rounded-t-xl">
                <h3 className="text-sm font-medium text-gray-700">{section.heading}</h3>
              </div>
              <div className="p-4">
                <TiptapEditor
                  sectionId={section.id}
                  initialContent={section.content}
                  placeholder={getPlaceholder(section.heading)}
                  editable={canEdit}
                  onSave={handleSectionSave}
                  onFocus={() => {
                    const editor = editorsRef.current.get(section.id);
                    if (editor) {
                      setActiveEditor(editor);
                    }
                    setActiveSection(section.id);
                  }}
                  onEditorReady={(editor) => {
                    editorsRef.current.set(section.id, editor);
                  }}
                />
                {/* BubbleMenu for each section's editor */}
                {canEdit && editorsRef.current.get(section.id) && (
                  <CommentBubbleMenu
                    editor={editorsRef.current.get(section.id)!}
                    onAddComment={startCommentCreation}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
