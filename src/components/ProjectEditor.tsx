'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { updateProject, updateSection, saveProject } from '@/lib/actions/projects';
import { MarkdownPreview } from './MarkdownPreview';

interface Section {
  id: string;
  heading: string;
  content: string;
  sortOrder: number;
}

interface ProjectEditorProps {
  project: { id: string; title: string; summary: string; roughNotes: string; status: string };
  sections: Section[];
  canEdit: boolean;
}

export function ProjectEditor({ project, sections, canEdit }: ProjectEditorProps) {
  const [title, setTitle] = useState(project.title);
  const [summary, setSummary] = useState(project.summary);
  const [roughNotes, setRoughNotes] = useState(project.roughNotes);
  const [sectionContents, setSectionContents] = useState<Record<string, string>>(
    Object.fromEntries(sections.map((s) => [s.id, s.content]))
  );
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const autosaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const roughNotesTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Autosave debounce for sections
  const scheduleAutosave = useCallback(
    (sectionId: string, content: string) => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = setTimeout(async () => {
        await updateSection(sectionId, content);
        setLastSaved(new Date());
      }, 2000);
    },
    []
  );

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

  function handleSectionChange(sectionId: string, content: string) {
    setSectionContents((prev) => ({ ...prev, [sectionId]: content }));
    scheduleAutosave(sectionId, content);
  }

  function handleRoughNotesChange(value: string) {
    setRoughNotes(value);
    scheduleRoughNotesSave(value);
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
      // Save all sections
      await Promise.all(
        sections.map((s) => updateSection(s.id, sectionContents[s.id] || ''))
      );
      await updateProject(project.id, { title, summary, roughNotes });
      await saveProject(project.id);
      setLastSaved(new Date());
    } finally {
      setSaving(false);
    }
  }

  // Cleanup autosave timers
  useEffect(() => {
    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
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

      {/* Rough Notes */}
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

      {/* Sections */}
      <div className="space-y-6">
        {sections.map((section) => {
          const isActive = activeSection === section.id;
          const content = sectionContents[section.id] || '';

          return (
            <div
              key={section.id}
              className={`rounded-xl border transition-colors ${
                isActive ? 'border-brand-300 shadow-sm' : 'border-gray-200'
              }`}
            >
              <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50 rounded-t-xl">
                <h3 className="text-sm font-medium text-gray-700">{section.heading}</h3>
              </div>
              <div className="p-4">
                {canEdit ? (
                  <div>
                    {isActive ? (
                      <div>
                        <textarea
                          value={content}
                          onChange={(e) => handleSectionChange(section.id, e.target.value)}
                          onFocus={() => setActiveSection(section.id)}
                          className="w-full min-h-[120px] text-sm bg-transparent border-0 outline-none resize-y p-0 focus:ring-0 font-mono"
                          placeholder={`Write markdown here...`}
                        />
                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100">
                          <span className="text-xs text-gray-400">Markdown supported</span>
                          <button
                            onClick={() => setActiveSection(null)}
                            className="text-xs text-brand-600 hover:text-brand-700"
                          >
                            Preview
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        onClick={() => setActiveSection(section.id)}
                        className="cursor-text min-h-[60px]"
                      >
                        {content && content.trim() ? (
                          <MarkdownPreview content={content} />
                        ) : (
                          <p className="text-sm text-gray-400 italic">
                            Click to edit this section...
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="min-h-[40px]">
                    {content && content.trim() ? (
                      <MarkdownPreview content={content} />
                    ) : (
                      <p className="text-sm text-gray-400 italic">No content</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
