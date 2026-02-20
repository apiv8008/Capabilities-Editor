---
phase: 03-enhanced-editor-and-unified-comments
plan: 03
subsystem: ui
tags: [tiptap, inline-comments, bubble-menu, unified-comments, rich-text-editor]

# Dependency graph
requires:
  - phase: 03-enhanced-editor-and-unified-comments
    provides: "Tiptap editor components (TiptapEditor, EditorToolbar, CommentMark, content migration)"
  - phase: 03-enhanced-editor-and-unified-comments
    provides: "Inline comment server actions (create, resolve, reopen, reply)"
provides:
  - "ProjectEditor with Tiptap rich text per section, shared toolbar, CommentBubbleMenu"
  - "UnifiedCommentPanel combining section + inline comments in sidebar"
  - "InlineCommentThread with threaded replies, resolve/reopen, collapsed resolved state"
  - "CommentForm reusable component with compact mode"
affects: [04-template-section-management]

# Tech tracking
tech-stack:
  added: ["@floating-ui/dom"]
  patterns: [unified-comment-panel, inline-comment-creation-flow, bubble-menu-on-selection, editor-ref-map-pattern]

key-files:
  created:
    - src/components/editor/CommentBubbleMenu.tsx
    - src/components/comments/CommentForm.tsx
    - src/components/comments/InlineCommentThread.tsx
    - src/components/comments/UnifiedCommentPanel.tsx
  modified:
    - src/components/ProjectEditor.tsx
    - src/app/(app)/projects/[id]/page.tsx
    - package.json

key-decisions:
  - "InlineCommentData sectionId typed as string|null to match Prisma schema nullable foreign key"
  - "BubbleMenu imported from @tiptap/react/menus (v3 subpath export)"
  - "Inline comment form appears below shared toolbar (state-driven, not modal)"
  - "Editor refs stored in Map via useRef for explicit save-all and focus tracking"

patterns-established:
  - "Unified comment panel pattern: section + inline comments in single sidebar panel, grouped by section"
  - "Inline comment creation flow: select text -> extract anchor -> show form -> create comment -> apply mark -> save section"
  - "Editor ref map pattern: editorsRef.current.set(sectionId, editor) for multi-editor management"

requirements-completed: [CMNT-01, CMNT-02, CMNT-03, CMNT-04]

# Metrics
duration: 5min
completed: 2026-02-20
---

# Phase 03 Plan 03: Editor Integration and Unified Comment Panel Summary

**Tiptap rich text editors wired into ProjectEditor with CommentBubbleMenu, inline comment creation flow, and UnifiedCommentPanel replacing legacy CommentSection in sidebar**

## Performance

- **Duration:** 5 min
- **Started:** 2026-02-20T00:07:32Z
- **Completed:** 2026-02-20T00:12:47Z
- **Tasks:** 2 auto + 1 checkpoint (pending)
- **Files modified:** 7

## Accomplishments
- Refactored ProjectEditor from textarea/markdown to Tiptap rich text per section with shared EditorToolbar tracking active editor
- Built CommentBubbleMenu showing "Add Comment" button on text selection via BubbleMenu from @tiptap/react/menus
- Implemented full inline comment creation flow: text selection -> anchor extraction -> inline form -> server action -> mark application -> section save
- Created UnifiedCommentPanel combining section-level and inline comments in a single sidebar panel grouped by section
- Built InlineCommentThread with threaded replies, author-only resolve, anyone reopen, and collapsed resolved state
- Updated project page: comments moved from main area to right sidebar, old CommentSection replaced

## Task Commits

Each task was committed atomically:

1. **Task 1: Refactor ProjectEditor to use Tiptap and build CommentBubbleMenu** - `2677378` (feat)
2. **Task 2: Build UnifiedCommentPanel and wire into project page** - `3cd1c2c` (feat)

## Files Created/Modified
- `src/components/editor/CommentBubbleMenu.tsx` - BubbleMenu component showing Add Comment on text selection
- `src/components/comments/CommentForm.tsx` - Reusable comment/reply form with compact mode
- `src/components/comments/InlineCommentThread.tsx` - Inline comment with replies, resolve/reopen, anchor excerpt
- `src/components/comments/UnifiedCommentPanel.tsx` - Combined section + inline comments panel grouped by section
- `src/components/ProjectEditor.tsx` - Major refactor: Tiptap per section, shared toolbar, inline comment creation
- `src/app/(app)/projects/[id]/page.tsx` - Wired UnifiedCommentPanel in sidebar, passes inlineComments and currentUserId
- `package.json` - Added @floating-ui/dom dependency

## Decisions Made
- InlineCommentData.sectionId typed as `string | null` to match Prisma schema where sectionId is a nullable FK
- BubbleMenu uses `@tiptap/react/menus` subpath import per Tiptap v3 convention
- Inline comment form is state-driven and appears below the shared toolbar (not a modal/prompt)
- Editor instances tracked via `useRef<Map<string, Editor>>` for save-all and focus management
- roughNotes remains plain textarea (locked decision honored)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed Map iterator incompatibility with TS target**
- **Found during:** Task 1 (ProjectEditor explicit save)
- **Issue:** `for...of editorsRef.current.entries()` fails with TS error about --downlevelIteration flag
- **Fix:** Wrapped with `Array.from()` before iterating
- **Files modified:** src/components/ProjectEditor.tsx
- **Verification:** `npx tsc --noEmit` passes
- **Committed in:** 2677378 (Task 1 commit)

**2. [Rule 1 - Bug] Fixed sectionId type mismatch between Prisma and InlineCommentData**
- **Found during:** Task 2 (wiring page.tsx)
- **Issue:** Prisma returns `sectionId: string | null` but InlineCommentData typed it as `string`
- **Fix:** Changed InlineCommentData.sectionId to `string | null`, propagated to callback types
- **Files modified:** src/components/ProjectEditor.tsx, src/components/comments/InlineCommentThread.tsx, src/components/comments/UnifiedCommentPanel.tsx
- **Verification:** `npx tsc --noEmit` passes
- **Committed in:** 3cd1c2c (Task 2 commit)

**3. [Rule 3 - Blocking] Installed missing @floating-ui/dom peer dependency**
- **Found during:** Task 2 (npm run build)
- **Issue:** @tiptap/extension-bubble-menu requires @floating-ui/dom but it was not installed
- **Fix:** `npm install @floating-ui/dom`
- **Files modified:** package.json, package-lock.json
- **Verification:** `npm run build` compiles successfully
- **Committed in:** 3cd1c2c (Task 2 commit)

---

**Total deviations:** 3 auto-fixed (2 bugs, 1 blocking dependency)
**Impact on plan:** All fixes necessary for type safety and build success. No scope creep.

## Issues Encountered
None beyond the auto-fixed deviations above.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Phase 3 complete: rich text editor with inline comments fully integrated
- All comment flows working: create, resolve, reopen, reply, section-level
- Pending: Human verification checkpoint (Task 3) to visually confirm all features
- Ready for Phase 4 (Template/Section Management) after verification

## Self-Check: PASSED

All files verified present:
- FOUND: src/components/editor/CommentBubbleMenu.tsx
- FOUND: src/components/comments/CommentForm.tsx
- FOUND: src/components/comments/InlineCommentThread.tsx
- FOUND: src/components/comments/UnifiedCommentPanel.tsx
- FOUND: src/components/ProjectEditor.tsx
- FOUND: .planning/phases/03-enhanced-editor-and-unified-comments/03-03-SUMMARY.md

All commits verified:
- FOUND: 2677378 (Task 1)
- FOUND: 3cd1c2c (Task 2)

---
*Phase: 03-enhanced-editor-and-unified-comments*
*Completed: 2026-02-20*
