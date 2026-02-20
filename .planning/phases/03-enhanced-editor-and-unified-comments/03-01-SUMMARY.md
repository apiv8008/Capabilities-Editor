---
phase: 03-enhanced-editor-and-unified-comments
plan: 01
subsystem: ui
tags: [tiptap, prosemirror, rich-text-editor, inline-comments, content-migration]

requires:
  - phase: 01-data-model-and-api
    provides: ProjectSection model with content field
provides:
  - Tiptap v3 editor infrastructure (packages, extensions, components)
  - Custom CommentMark extension with setComment/unsetComment/resolveComment/unresolveComment commands
  - TiptapEditor component with debounced autosave and SSR compatibility
  - EditorToolbar with full formatting buttons and comment button
  - Content migration utility for JSON vs markdown detection
affects: [03-enhanced-editor-and-unified-comments]

tech-stack:
  added: ["@tiptap/react@3.20.0", "@tiptap/pm@3.20.0", "@tiptap/starter-kit@3.20.0", "@tiptap/extension-image@3.20.0", "@tiptap/extension-table@3.20.0", "@tiptap/extension-placeholder@3.20.0"]
  patterns: [per-section-tiptap-editor, custom-mark-extension, ref-based-autosave, lazy-content-migration]

key-files:
  created:
    - src/components/editor/commentMark.ts
    - src/components/editor/extensions.ts
    - src/components/editor/TiptapEditor.tsx
    - src/components/editor/EditorToolbar.tsx
    - src/lib/contentMigration.ts
  modified:
    - package.json
    - src/app/globals.css

key-decisions:
  - "TableKit named export used instead of default Table import (Tiptap v3 API change)"
  - "Resizable option nested under table sub-option in TableKit.configure()"
  - "Ref-based onSave and sectionId to avoid stale closure bugs in editor callbacks"

patterns-established:
  - "Custom mark extension pattern: Mark.create with addAttributes/addCommands for comment marks"
  - "Editor toolbar pattern: ToolbarButton helper with active/disabled state, text labels"
  - "Content migration pattern: isJsonContent() detection, parseEditorContent() for seamless JSON/legacy handling"

requirements-completed: [PROJ-02, PROJ-05]

duration: 4min
completed: 2026-02-20
---

# Phase 3 Plan 01: Tiptap Core Editor Components Summary

**Tiptap v3 rich text editor with custom CommentMark extension, per-section TiptapEditor with debounced autosave, formatting toolbar, and JSON/markdown content migration utility**

## Performance

- **Duration:** 4 min
- **Started:** 2026-02-20T00:00:14Z
- **Completed:** 2026-02-20T00:04:31Z
- **Tasks:** 2
- **Files modified:** 7

## Accomplishments
- Installed Tiptap v3 ecosystem (6 packages, all at 3.20.0) with zero peer dependency conflicts
- Built custom CommentMark extension supporting setComment, unsetComment, resolveComment, and unresolveComment commands with resolved state CSS styling
- Created TiptapEditor component with SSR-safe rendering (immediatelyRender: false), ref-based autosave to avoid stale closures, and onEditorReady callback for parent orchestration
- Built EditorToolbar with 20 formatting buttons (B/I/U/S/Code/Link/H1-3/UL/OL/BQ/CodeBlock/IMG/Table/HR/Undo/Redo) plus comment button with selection-aware enable state
- Added comment mark CSS (yellow highlight with hover, transparent when resolved) and full Tiptap prose styles scoped under .tiptap-editor
- Created content migration utility (isJsonContent, parseEditorContent) for seamless transition from legacy markdown to Tiptap JSON

## Task Commits

Each task was committed atomically:

1. **Task 1: Install Tiptap packages and build comment mark extension + extensions config** - `7a6d176` (feat)
2. **Task 2: Build TiptapEditor component, EditorToolbar, CSS styles, and content migration utility** - `2e7dc6e` (feat)

## Files Created/Modified
- `package.json` - Added 6 Tiptap v3 dependencies
- `src/components/editor/commentMark.ts` - Custom Tiptap mark extension for inline comments with resolve/unresolve support
- `src/components/editor/extensions.ts` - Centralized getExtensions() with StarterKit, Image, TableKit, Placeholder, CommentMark
- `src/components/editor/TiptapEditor.tsx` - Per-section rich text editor with debounced autosave and SSR compatibility
- `src/components/editor/EditorToolbar.tsx` - Fixed toolbar with 20 formatting buttons and comment button
- `src/app/globals.css` - Comment mark styles and Tiptap editor prose styles
- `src/lib/contentMigration.ts` - JSON vs markdown content detection and parsing

## Decisions Made
- Used TableKit named export (not default Table) as Tiptap v3 changed the export pattern for table extensions
- Nested `resizable: false` under `table` sub-option within TableKit.configure() per the v3 TableKitOptions API
- Used refs (onSaveRef, sectionIdRef) for editor callbacks to prevent stale closures -- the editor instance is created once but React state changes
- Comment mark uses resolved attribute to toggle visual state via CSS rather than removing/re-adding marks, enabling seamless resolve/unresolve flow

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed Table extension import for Tiptap v3 API**
- **Found during:** Task 1 (extensions.ts creation)
- **Issue:** `import Table from '@tiptap/extension-table'` fails -- v3 uses named exports (TableKit) not default export
- **Fix:** Changed to `import { TableKit } from '@tiptap/extension-table'` and nested `resizable` under `table` sub-option
- **Files modified:** src/components/editor/extensions.ts
- **Verification:** `npx tsc --noEmit` passes
- **Committed in:** 7a6d176 (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** Necessary fix for Tiptap v3 API compatibility. No scope creep.

## Issues Encountered
None beyond the Table import deviation above.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All 5 editor component files and 1 migration utility are ready for Plan 03 to wire into ProjectEditor
- Plan 02 (inline comment server actions and schema) can proceed independently
- CommentMark extension is tested via TypeScript compilation; runtime integration testing happens when wired into ProjectEditor

## Self-Check: PASSED

All files verified present:
- FOUND: src/components/editor/commentMark.ts
- FOUND: src/components/editor/extensions.ts
- FOUND: src/components/editor/TiptapEditor.tsx
- FOUND: src/components/editor/EditorToolbar.tsx
- FOUND: src/lib/contentMigration.ts
- FOUND: .planning/phases/03-enhanced-editor-and-unified-comments/03-01-SUMMARY.md

All commits verified:
- FOUND: 7a6d176 (Task 1)
- FOUND: 2e7dc6e (Task 2)

---
*Phase: 03-enhanced-editor-and-unified-comments*
*Completed: 2026-02-20*
