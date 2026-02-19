# Phase 3: Enhanced Editor and Unified Comments - Context

**Gathered:** 2026-02-20
**Status:** Ready for planning

<domain>
## Phase Boundary

Replace the current editor with Tiptap rich text, add Google Docs-style inline comments with threads and resolution, keep existing section comments working alongside inline comments, and support freeform-to-structured project progression. No approval workflow changes (that's Phase 4).

</domain>

<decisions>
## Implementation Decisions

### Rich text editing experience
- Rich toolbar: bold, italic, links, lists, headings, blockquotes, images, tables, code blocks
- Autosave with debounce + manual Save button (both available)
- roughNotes stays as plain text textarea — it's an optional scratchpad, not a rich editor

### Editor scope and sections
- Default sections (What's New, Impact, Team Members) are pre-created on project creation
- Only editors can add/delete sections — PMs fill them in but cannot change the section structure
- roughNotes is optional scratch space for PMs to jot down ideas, visible to everyone

### Inline comment interaction
- Create comments by highlighting text + clicking toolbar comment button
- Commented text gets a yellow highlight background (like Google Docs)
- Section-level comments and inline comments appear in the same panel, mixed together (sorted by position/time)

### Comment resolution flow
- Only the comment author can resolve their comment
- Resolved comments collapse in place (one-line with "resolved" badge), not hidden
- Yellow highlight is removed from text when comment is resolved — clean view
- Resolved comments can be re-opened by anyone

### Claude's Discretion
- Whether to use one Tiptap editor per section or one for the whole project
- Toolbar positioning (fixed top vs floating bubble on selection)
- Where inline comments appear (right sidebar vs popover on click)
- Exact comment panel layout and sorting logic
- Tiptap extensions and plugin choices

</decisions>

<specifics>
## Specific Ideas

- roughNotes is an optional scratchpad — not a required first step. PMs can go straight to sections if they want.
- Sections are editor-controlled structure. PMs are content writers, editors are structure managers.
- Comment panel should feel unified — section comments and inline comments in one place, not split across tabs.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 03-enhanced-editor-and-unified-comments*
*Context gathered: 2026-02-20*
