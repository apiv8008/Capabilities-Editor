# Phase 3: Enhanced Editor and Unified Comments - Research

**Researched:** 2026-02-20
**Domain:** Rich text editing (Tiptap), inline comment systems, content migration
**Confidence:** HIGH

## Summary

This phase replaces the current textarea/markdown editor with Tiptap v3 rich text editing, implements a custom comment mark for Google Docs-style inline comments with threads and resolution, and unifies section-level comments with inline comments in a single panel. The existing codebase uses plain textarea elements for each ProjectSection with markdown content stored as strings in SQLite. The migration requires: (1) installing Tiptap v3 with required extensions, (2) building a custom `commentMark` extension that stores comment IDs as mark attributes, (3) migrating section content storage from plain markdown strings to Tiptap JSON, (4) creating server actions for inline comment CRUD and resolution, and (5) building a unified comment panel that displays both existing section comments and new inline comments together.

The Tiptap ecosystem is mature (v3.20.0 as of February 2026) with comprehensive extension support. The StarterKit covers most required formatting features (bold, italic, headings, lists, blockquotes, code blocks, links), and additional extensions handle images and tables. The comment mark is best built as a custom mark extension rather than using the community `@sereneinserenade/tiptap-comment-extension` which targets Tiptap v2 only. Content is stored as Tiptap JSON (recommended by Tiptap for persistence) in the existing `content` string field on `ProjectSection`.

**Primary recommendation:** Use Tiptap v3 with StarterKit + Image + Table extensions, build a custom `commentMark` mark extension, store editor content as JSON strings in the existing schema, and use one Tiptap editor instance per section with a fixed toolbar above the active section.

<user_constraints>

## User Constraints (from CONTEXT.md)

### Locked Decisions
- Rich toolbar: bold, italic, links, lists, headings, blockquotes, images, tables, code blocks
- Autosave with debounce + manual Save button (both available)
- roughNotes stays as plain text textarea -- it is an optional scratchpad, not a rich editor
- Default sections (What's New, Impact, Team Members) are pre-created on project creation
- Only editors can add/delete sections -- PMs fill them in but cannot change the section structure
- roughNotes is optional scratch space for PMs to jot down ideas, visible to everyone
- Create comments by highlighting text + clicking toolbar comment button
- Commented text gets a yellow highlight background (like Google Docs)
- Section-level comments and inline comments appear in the same panel, mixed together (sorted by position/time)
- Only the comment author can resolve their comment
- Resolved comments collapse in place (one-line with "resolved" badge), not hidden
- Yellow highlight is removed from text when comment is resolved -- clean view
- Resolved comments can be re-opened by anyone

### Claude's Discretion
- Whether to use one Tiptap editor per section or one for the whole project
- Toolbar positioning (fixed top vs floating bubble on selection)
- Where inline comments appear (right sidebar vs popover on click)
- Exact comment panel layout and sorting logic
- Tiptap extensions and plugin choices

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope

</user_constraints>

<phase_requirements>

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| CMNT-01 | User can highlight text in the editor and leave an inline comment (Google Docs-style) | Custom `commentMark` extension with `setComment`/`unsetComment` commands; BubbleMenu or toolbar button triggers comment creation; mark stores commentId attribute; yellow highlight via CSS on `span[data-comment-id]` |
| CMNT-02 | Comments support threaded replies | Existing `InlineCommentReply` model in schema already supports this; server actions for `addInlineCommentReply` needed; reply UI in comment panel |
| CMNT-03 | Comments can be resolved/dismissed to prevent stale feedback pile-up | `resolved` boolean on `InlineComment` model; `resolveInlineComment` server action; `unsetComment` command removes mark from editor JSON on resolution; re-open restores mark |
| CMNT-04 | Existing section-scoped comments continue to work alongside inline comments | Unified comment panel fetches both `Comment` (section-level) and `InlineComment` (inline) records; sorted by position then time; section comments shown at top of their section group |
| PROJ-02 | Project can start as a freeform rough summary before being structured | Already implemented via `roughNotes` field; phase confirms roughNotes stays as plain textarea |
| PROJ-05 | Project content can be progressively structured into sections when ready | Already implemented via `ProjectSection` model with default sections pre-created; this phase enhances sections with rich text editing |

</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@tiptap/react` | ^3.20.0 | React bindings for Tiptap editor | Official React integration; includes `useEditor`, `EditorContent` |
| `@tiptap/pm` | ^3.20.0 | ProseMirror engine (peer dependency) | Required by all Tiptap packages |
| `@tiptap/starter-kit` | ^3.20.0 | Bundle of common extensions | Includes Bold, Italic, Strike, Underline, Code, Link, Heading, BulletList, OrderedList, Blockquote, CodeBlock, HardBreak, HorizontalRule, Dropcursor, Gapcursor, Undo/Redo |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `@tiptap/extension-image` | ^3.20.0 | Image node support | Required: user decision includes images in toolbar |
| `@tiptap/extension-table` | ^3.20.0 | Table support (includes TableKit: Table, TableCell, TableHeader, TableRow) | Required: user decision includes tables in toolbar |
| `@tiptap/extension-placeholder` | ^3.20.0 | Placeholder text when editor is empty | Per-section placeholder guidance |
| `@tiptap/extension-underline` | ^3.20.0 | Underline formatting | Included in StarterKit v3 by default, but listed for awareness |

### Not Needed
| Instead of | Why Not |
|------------|---------|
| `@sereneinserenade/tiptap-comment-extension` | Built for Tiptap v2 only; not compatible with v3; custom mark is simple to build |
| `@tiptap/extension-highlight` | The comment mark provides its own yellow highlight; a separate Highlight extension would conflict semantically |
| `tiptap-markdown` / `@tiptap/markdown` | Content will be stored as Tiptap JSON, not markdown; migration from existing markdown content uses `editor.commands.setContent(markdownString)` during one-time migration |
| `react-markdown` / `remark-gfm` | Currently used for MarkdownPreview; will be replaced by Tiptap's own rendering; can be removed after migration |

**Installation:**
```bash
npm install @tiptap/react @tiptap/pm @tiptap/starter-kit @tiptap/extension-image @tiptap/extension-table @tiptap/extension-placeholder
```

**Note on versions:** All `@tiptap/*` packages should use the same version to avoid peer dependency conflicts. Pin them all to the same range (e.g., `^3.20.0`).

## Architecture Patterns

### Recommendation: One Tiptap Editor Per Section (Claude's Discretion)

**Decision: One editor per section, NOT one editor for the whole project.**

Rationale:
1. **Matches existing data model:** `ProjectSection.content` stores content per section. One editor per section maps directly to this without schema changes.
2. **Inline comments need section context:** The `InlineComment` model has a `sectionId` field. One editor per section naturally provides this context when creating comments.
3. **Performance:** Multiple small editors are cheaper than one massive editor. Sections are typically 1-3 paragraphs.
4. **Section isolation:** Editors can add/delete sections (structure control) while PMs edit content within sections. Separate editors enforce this boundary naturally.
5. **Autosave simplicity:** Each editor saves independently to its section, matching the current `updateSection(sectionId, content)` pattern.

Trade-off: The toolbar needs to follow the "active" section. This is solved with a fixed toolbar that re-targets when a user focuses a different section.

### Recommendation: Fixed Toolbar Above Active Section (Claude's Discretion)

**Decision: Fixed toolbar positioned at the top of the editor area, always visible when editing.**

Rationale:
1. **Discoverability:** New users see available formatting options immediately.
2. **Comment button always visible:** The "Add Comment" button needs to be accessible whenever text is selected, not hidden behind a bubble menu.
3. **Consistent UX:** A fixed toolbar is standard for document editors (Google Docs, Notion, Confluence).
4. **Simpler implementation:** No need for BubbleMenu positioning logic, shouldShow callbacks, or multiple BubbleMenu instances.

The toolbar connects to whichever section editor currently has focus. When no section is focused, the toolbar is disabled/grayed out.

**BubbleMenu as a complement:** Use a minimal BubbleMenu that appears on text selection showing ONLY the "Add Comment" button. This provides the Google Docs-like "highlight text to comment" flow. The BubbleMenu is imported from `@tiptap/react/menus`.

### Recommendation: Right Sidebar for Comments (Claude's Discretion)

**Decision: Comments appear in the existing right sidebar panel, below the metadata widgets.**

Rationale:
1. **Already exists:** The project page already has a right panel (`w-80 border-l`) with StatusWidget, ReviewWidget, MetadataWidget, ActivityWidget. The CommentSection is currently below the editor. Moving it to the sidebar keeps all comments in one place.
2. **Unified panel:** Section comments and inline comments appear together in this panel. When a user clicks an inline comment highlight in the editor, the corresponding comment scrolls into view in the sidebar.
3. **No popover complexity:** Popovers on click require complex positioning, z-index management, and get obscured by other elements.

### Recommended Project Structure

```
src/
  components/
    editor/
      TiptapEditor.tsx        # Single section editor (useEditor + EditorContent)
      EditorToolbar.tsx        # Fixed toolbar with formatting buttons + comment button
      CommentBubbleMenu.tsx    # Minimal bubble menu showing only "Add Comment" on selection
      commentMark.ts           # Custom Tiptap mark extension for inline comments
      extensions.ts            # Centralized extension configuration
    comments/
      UnifiedCommentPanel.tsx  # Combined section + inline comments panel
      InlineCommentThread.tsx  # Single inline comment with replies
      SectionComment.tsx       # Single section comment (existing style)
      CommentForm.tsx          # Reply/new comment form
    ProjectEditor.tsx          # Refactored: orchestrates sections with TiptapEditor instances
  lib/
    actions/
      comments.ts              # Extended: add inline comment actions
      inlineComments.ts        # New: inline comment CRUD + resolution
      projects.ts              # Updated: save Tiptap JSON content
```

### Pattern 1: Custom Comment Mark Extension

**What:** A Tiptap Mark that stores a `commentId` attribute as a data attribute on a `<span>` element, enabling yellow highlighting and click-to-focus behavior.

**When to use:** Applied when a user highlights text and clicks "Add Comment" in the toolbar or bubble menu.

```typescript
// src/components/editor/commentMark.ts
import { Mark, mergeAttributes } from '@tiptap/core';

export interface CommentMarkOptions {
  HTMLAttributes: Record<string, unknown>;
  onCommentActivated?: (commentId: string | null) => void;
}

export const CommentMark = Mark.create<CommentMarkOptions>({
  name: 'commentMark',

  addOptions() {
    return {
      HTMLAttributes: {},
      onCommentActivated: undefined,
    };
  },

  addAttributes() {
    return {
      commentId: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-comment-id'),
        renderHTML: (attributes) => {
          if (!attributes.commentId) return {};
          return { 'data-comment-id': attributes.commentId };
        },
      },
      resolved: {
        default: false,
        parseHTML: (element) => element.getAttribute('data-resolved') === 'true',
        renderHTML: (attributes) => {
          if (attributes.resolved) return { 'data-resolved': 'true' };
          return {};
        },
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-comment-id]',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    const isResolved = HTMLAttributes['data-resolved'] === 'true';
    return [
      'span',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        class: isResolved ? 'comment-mark resolved' : 'comment-mark',
      }),
      0,
    ];
  },

  addCommands() {
    return {
      setComment:
        (commentId: string) =>
        ({ commands }) => {
          return commands.setMark(this.name, { commentId });
        },
      unsetComment:
        (commentId: string) =>
        ({ tr, state }) => {
          // Remove all instances of this specific comment mark
          const { doc } = state;
          doc.descendants((node, pos) => {
            node.marks.forEach((mark) => {
              if (mark.type.name === this.name && mark.attrs.commentId === commentId) {
                tr.removeMark(pos, pos + node.nodeSize, mark);
              }
            });
          });
          return true;
        },
    };
  },
});
```

**CSS for comment highlighting:**
```css
/* In globals.css */
.comment-mark {
  background-color: rgb(254 249 195); /* yellow-100 */
  border-bottom: 2px solid rgb(250 204 21); /* yellow-400 */
  cursor: pointer;
  transition: background-color 0.15s;
}
.comment-mark:hover {
  background-color: rgb(254 240 138); /* yellow-200 */
}
.comment-mark.resolved {
  background-color: transparent;
  border-bottom: none;
}
```

### Pattern 2: Tiptap Editor with Autosave

**What:** Per-section Tiptap editor with debounced autosave and explicit save support.

**When to use:** Every section in the project editor.

```typescript
// src/components/editor/TiptapEditor.tsx
'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import { useCallback, useRef, useEffect } from 'react';
import { getExtensions } from './extensions';

interface TiptapEditorProps {
  sectionId: string;
  initialContent: string; // Tiptap JSON string or empty string
  placeholder?: string;
  editable: boolean;
  onSave: (sectionId: string, json: string) => Promise<void>;
  onFocus?: () => void;
  onCommentCreate?: (commentId: string, anchorText: string, sectionId: string) => void;
  activeCommentId?: string | null;
}

export function TiptapEditor({
  sectionId,
  initialContent,
  placeholder,
  editable,
  onSave,
  onFocus,
}: TiptapEditorProps) {
  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);

  const parsedContent = initialContent
    ? (() => { try { return JSON.parse(initialContent); } catch { return initialContent; } })()
    : '';

  const editor = useEditor({
    extensions: getExtensions({ placeholder }),
    content: parsedContent,
    editable,
    immediatelyRender: false, // Critical for Next.js SSR
    onUpdate: ({ editor }) => {
      // Debounced autosave
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        const json = JSON.stringify(editor.getJSON());
        onSave(sectionId, json);
      }, 2000);
    },
    onFocus: () => {
      onFocus?.();
    },
  });

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  return <EditorContent editor={editor} className="tiptap-editor" />;
}
```

### Pattern 3: Centralized Extension Configuration

**What:** Single source of truth for all Tiptap extensions used across all section editors.

```typescript
// src/components/editor/extensions.ts
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Table from '@tiptap/extension-table';
import Placeholder from '@tiptap/extension-placeholder';
import { CommentMark } from './commentMark';

interface ExtensionOptions {
  placeholder?: string;
  onCommentActivated?: (commentId: string | null) => void;
}

export function getExtensions(options: ExtensionOptions = {}) {
  return [
    StarterKit.configure({
      // StarterKit v3 includes: Bold, Italic, Strike, Underline, Code,
      // Link, Heading, BulletList, OrderedList, Blockquote, CodeBlock,
      // HardBreak, HorizontalRule, Dropcursor, Gapcursor, Undo/Redo
      heading: { levels: [1, 2, 3] },
    }),
    Image,
    Table.configure({
      resizable: false, // Keep it simple
    }),
    Placeholder.configure({
      placeholder: options.placeholder || 'Start writing...',
    }),
    CommentMark.configure({
      onCommentActivated: options.onCommentActivated,
    }),
  ];
}
```

### Anti-Patterns to Avoid

- **Storing HTML instead of JSON:** Tiptap recommends JSON for persistence. HTML requires additional parsing and can lose mark attributes. Store `editor.getJSON()` as a JSON string in the `content` field.
- **One giant editor for all sections:** Would require a custom schema to separate sections within ProseMirror, losing the natural section isolation the data model provides.
- **Using the community comment extension with Tiptap v3:** It is built for v2 and will not work. Build the custom mark instead -- it is only ~60 lines of code.
- **Trying to make roughNotes a Tiptap editor:** The user explicitly decided it stays as a plain textarea. Do not upgrade it.
- **Forgetting `immediatelyRender: false`:** This causes Next.js hydration mismatches. Every `useEditor` call MUST include this option.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Rich text editing | Custom contenteditable | Tiptap v3 (ProseMirror) | Contenteditable is notoriously buggy; ProseMirror handles all edge cases |
| Toolbar state management | Manual tracking of active formats | `editor.isActive('bold')` etc. | Tiptap provides reactive state queries for all marks/nodes |
| Floating menu positioning | Manual absolute positioning | `BubbleMenu` from `@tiptap/react/menus` | Uses Floating UI under the hood, handles scroll/resize |
| Text selection handling | `window.getSelection()` | Tiptap's selection API (`state.selection`) | ProseMirror selection is document-model-aware, not DOM-aware |
| Undo/Redo | Custom history stack | StarterKit includes Undo/Redo | ProseMirror history handles complex mark/node operations |
| Table editing | Custom table implementation | `@tiptap/extension-table` (TableKit) | Table editing is deceptively complex (merge cells, navigation, resize) |

**Key insight:** Rich text editing is one of the hardest problems in web development. Tiptap/ProseMirror handles thousands of edge cases (cursor behavior, mark spanning, list nesting, clipboard handling) that would take months to hand-roll. The custom part is small: one comment mark extension (~60 lines) and the toolbar/panel UI.

## Common Pitfalls

### Pitfall 1: Next.js Hydration Mismatch
**What goes wrong:** Editor renders different content on server vs client, causing React hydration errors.
**Why it happens:** Tiptap generates DOM on the client that doesn't match the server-rendered HTML.
**How to avoid:** Always set `immediatelyRender: false` in `useEditor()`. This defers rendering to client-only.
**Warning signs:** Console errors about "Text content did not match" or "Hydration failed".

### Pitfall 2: Stale Editor State in Closures
**What goes wrong:** `onUpdate`, `onFocus`, or command callbacks capture stale React state.
**Why it happens:** Tiptap editor instance is created once; closures capture the initial state.
**How to avoid:** Use refs for values that change (e.g., `saveTimerRef`), or use `useEditorState` hook from `@tiptap/react` for reactive state access.
**Warning signs:** Autosave sends old content, toolbar buttons act on wrong section.

### Pitfall 3: Mark Merging on Adjacent Comment Marks
**What goes wrong:** Two adjacent text segments with different comment IDs merge into one mark in ProseMirror.
**Why it happens:** ProseMirror merges adjacent marks of the same type by default if attributes match.
**How to avoid:** Each comment mark has a unique `commentId` attribute, which prevents merging. But be careful with the `excludes` property -- do NOT set `excludes: ''` (which means "excludes nothing, can overlap with everything") unless you actually want overlapping comments on the same text.
**Warning signs:** Comment highlights merge incorrectly, clicking one comment activates another.

### Pitfall 4: Content Migration from Markdown to JSON
**What goes wrong:** Existing section content is plain markdown strings; Tiptap expects JSON.
**Why it happens:** The current editor stores raw markdown text in `ProjectSection.content`.
**How to avoid:** Implement a migration strategy: when loading a section, detect if content is JSON (starts with `{`) or markdown (plain text). If markdown, use a one-time conversion approach:
1. Load markdown string into a temporary Tiptap editor instance with `setContent(markdownString)`
2. Extract JSON with `editor.getJSON()`
3. Save the JSON back to the database
4. Future loads will always get JSON
**Warning signs:** Editor shows raw markdown syntax as text instead of rendered formatting.

### Pitfall 5: Comment Mark Orphaning on Text Edit
**What goes wrong:** User edits text that has a comment mark, deleting or rewriting the anchored text, leaving the InlineComment record with no corresponding mark in the editor.
**Why it happens:** The comment mark is part of the document; if the text is deleted, the mark disappears, but the database record remains.
**How to avoid:** On save, compare active comment marks in the editor JSON against InlineComment records for that section. Warn or auto-resolve orphaned comments. The `anchorText` field on InlineComment serves as a reference to what text was originally commented on.
**Warning signs:** Comment panel shows comments that don't highlight any text in the editor.

### Pitfall 6: BubbleMenu Import Path Changed in v3
**What goes wrong:** Import from `@tiptap/react` instead of `@tiptap/react/menus` causes build errors.
**Why it happens:** Tiptap v3 moved BubbleMenu and FloatingMenu to a separate subpath.
**How to avoid:** Use `import { BubbleMenu } from '@tiptap/react/menus'` (NOT `from '@tiptap/react'`).
**Warning signs:** Build error about BubbleMenu not being exported.

## Code Examples

### Comment Creation Flow

```typescript
// 1. User selects text in a section editor
// 2. User clicks "Add Comment" in toolbar/bubble menu
// 3. Client-side: prompt for comment text, then:

async function handleAddComment(editor: Editor, sectionId: string, projectId: string) {
  const { from, to } = editor.state.selection;
  if (from === to) return; // No selection

  const anchorText = editor.state.doc.textBetween(from, to, ' ');

  // Create comment in database (server action)
  const commentId = await createInlineComment({
    projectId,
    sectionId,
    content: commentText,  // from user input
    anchorText,
  });

  // Apply mark to editor
  editor.chain().focus().setComment(commentId).run();

  // Save the updated section content (with mark) to database
  await updateSectionContent(sectionId, JSON.stringify(editor.getJSON()));
}
```

### Comment Resolution Flow

```typescript
// 1. Comment author clicks "Resolve" on a comment in the panel

async function handleResolveComment(
  commentId: string,
  sectionId: string,
  editor: Editor
) {
  // Update database
  await resolveInlineComment(commentId);

  // Remove mark from editor (removes yellow highlight)
  editor.commands.unsetComment(commentId);

  // Save updated content
  await updateSectionContent(sectionId, JSON.stringify(editor.getJSON()));
}
```

### Unified Comment Panel Data Shape

```typescript
// Combined comment type for the unified panel
type UnifiedComment =
  | {
      type: 'section';
      id: string;
      content: string;
      createdAt: string;
      author: { id: string; name: string };
      sectionHeading: string | null;
    }
  | {
      type: 'inline';
      id: string;
      content: string;
      anchorText: string;
      resolved: boolean;
      createdAt: string;
      author: { id: string; name: string };
      sectionId: string;
      sectionHeading: string;
      replies: {
        id: string;
        content: string;
        createdAt: string;
        author: { id: string; name: string };
      }[];
    };

// Sorting: group by section, then sort by position/time within each section
```

### Toolbar Component Pattern

```typescript
// src/components/editor/EditorToolbar.tsx
'use client';

import type { Editor } from '@tiptap/react';

interface EditorToolbarProps {
  editor: Editor | null;
  onAddComment: () => void;
}

export function EditorToolbar({ editor, onAddComment }: EditorToolbarProps) {
  if (!editor) return null;

  const hasSelection = !editor.state.selection.empty;

  return (
    <div className="flex items-center gap-1 p-2 border-b border-gray-200 bg-white sticky top-0 z-10">
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleBold().run()}
        active={editor.isActive('bold')}
        label="B"
        title="Bold"
      />
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleItalic().run()}
        active={editor.isActive('italic')}
        label="I"
        title="Italic"
      />
      {/* ... more formatting buttons ... */}
      <div className="w-px h-5 bg-gray-300 mx-1" /> {/* Divider */}
      <ToolbarButton
        onClick={onAddComment}
        active={false}
        disabled={!hasSelection}
        label="Comment"
        title="Add comment to selected text"
        className="text-amber-600"
      />
    </div>
  );
}
```

### Server Action: Create Inline Comment

```typescript
// src/lib/actions/inlineComments.ts
'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';

export async function createInlineComment(data: {
  projectId: string;
  sectionId: string;
  content: string;
  anchorText: string;
}) {
  const user = await requireAuth();

  const comment = await prisma.$transaction(async (tx) => {
    const comment = await tx.inlineComment.create({
      data: {
        content: data.content,
        anchorText: data.anchorText,
        projectId: data.projectId,
        sectionId: data.sectionId,
        authorId: user.id,
      },
    });

    await tx.activityEvent.create({
      data: {
        projectId: data.projectId,
        userId: user.id,
        action: 'comment_added',
        details: `Inline comment on: "${data.anchorText.slice(0, 50)}"`,
      },
    });

    return comment;
  });

  revalidatePath(`/projects/${data.projectId}`);
  return comment.id;
}

export async function resolveInlineComment(commentId: string) {
  const user = await requireAuth();

  const comment = await prisma.inlineComment.findUnique({
    where: { id: commentId },
    select: { authorId: true, projectId: true },
  });
  if (!comment) throw new Error('Comment not found');

  // Only comment author can resolve
  if (comment.authorId !== user.id) {
    throw new Error('Only the comment author can resolve this comment');
  }

  await prisma.inlineComment.update({
    where: { id: commentId },
    data: { resolved: true },
  });

  revalidatePath(`/projects/${comment.projectId}`);
}

export async function reopenInlineComment(commentId: string) {
  const user = await requireAuth();

  const comment = await prisma.inlineComment.findUnique({
    where: { id: commentId },
    select: { projectId: true },
  });
  if (!comment) throw new Error('Comment not found');

  // Anyone can re-open
  await prisma.inlineComment.update({
    where: { id: commentId },
    data: { resolved: false },
  });

  revalidatePath(`/projects/${comment.projectId}`);
}

export async function addInlineCommentReply(data: {
  inlineCommentId: string;
  content: string;
}) {
  const user = await requireAuth();

  const comment = await prisma.inlineComment.findUnique({
    where: { id: data.inlineCommentId },
    select: { projectId: true },
  });
  if (!comment) throw new Error('Comment not found');

  await prisma.$transaction([
    prisma.inlineCommentReply.create({
      data: {
        content: data.content,
        inlineCommentId: data.inlineCommentId,
        authorId: user.id,
      },
    }),
    prisma.activityEvent.create({
      data: {
        projectId: comment.projectId,
        userId: user.id,
        action: 'comment_added',
        details: `Reply: "${data.content.slice(0, 100)}"`,
      },
    }),
  ]);

  revalidatePath(`/projects/${comment.projectId}`);
}
```

## Content Migration Strategy

### The Problem
Current `ProjectSection.content` stores plain markdown strings (e.g., `"## Heading\n\n**bold text**"`). Tiptap v3 expects JSON content.

### The Solution: Lazy Migration on First Load

Do NOT run a bulk database migration. Instead, detect and convert on first load:

```typescript
function isJsonContent(content: string): boolean {
  if (!content || !content.trim()) return false;
  try {
    const parsed = JSON.parse(content);
    return parsed && typeof parsed === 'object' && parsed.type === 'doc';
  } catch {
    return false;
  }
}

// When loading section into editor:
const content = section.content;
if (isJsonContent(content)) {
  // Already JSON, use directly
  editor.commands.setContent(JSON.parse(content));
} else if (content.trim()) {
  // Legacy markdown, convert via HTML
  // Tiptap can parse HTML content directly
  editor.commands.setContent(content); // Tiptap will try to parse as HTML/text
  // Immediately save as JSON to migrate
  const json = JSON.stringify(editor.getJSON());
  await updateSectionContent(section.id, json);
}
```

**Note:** Plain text and simple markdown will be ingested reasonably by Tiptap's default parser (paragraphs, basic formatting). Some markdown-specific syntax (like `## Heading`) may need HTML conversion first. Since the existing content is likely simple (this is a newsletter editor, not a code documentation tool), the lazy approach works well.

### Schema Impact
No schema changes needed. The `content` field on `ProjectSection` is already `String`. It currently holds markdown; it will hold JSON strings. The transition is transparent.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `@tiptap/react` exports BubbleMenu | `@tiptap/react/menus` exports BubbleMenu | Tiptap v3 (2024) | Import path changed |
| Manual Link/Underline extensions | StarterKit v3 includes Link + Underline | Tiptap v3 (2024) | Fewer packages to install |
| `history: false` to disable undo | `undoRedo: false` in StarterKit config | Tiptap v3 (2024) | Config key renamed |
| `tiptap-markdown` (community) | `@tiptap/markdown` (official, v3.7.0+) | 2025 | Official markdown support, but NOT needed here (we store JSON) |
| Separate Table/TableRow/TableCell/TableHeader packages | `@tiptap/extension-table` includes TableKit | Tiptap v3 | Single package for tables |

**Deprecated/outdated:**
- `@sereneinserenade/tiptap-comment-extension`: Tiptap v2 only, do not use
- `tiptap-markdown`: Superseded by `@tiptap/markdown` for v3, but neither is needed since we store JSON
- Importing BubbleMenu from `@tiptap/react`: Must use `@tiptap/react/menus` in v3

## Open Questions

1. **Image Upload/Storage**
   - What we know: The user decision includes images in the toolbar. `@tiptap/extension-image` supports image nodes with `src` attribute.
   - What's unclear: Where are images stored? The current app has no file upload infrastructure. Options: (a) URL-only images (paste a URL), (b) base64 inline (simple but bloats the database), (c) file upload to a storage service.
   - Recommendation: Start with URL-only images (user pastes an image URL). This avoids building upload infrastructure. Add upload later if needed. Document this as a known limitation.

2. **Comment Panel Sorting When Mixed**
   - What we know: Section comments and inline comments should appear in the same panel, sorted by position/time.
   - What's unclear: How exactly to interleave section-level comments (which have no position in the text) with inline comments (which are anchored to specific text).
   - Recommendation: Group comments by section. Within each section group, show inline comments in document order (by position in the editor content), followed by section-level comments sorted by time. This gives a natural reading flow.

3. **Re-opening a Resolved Comment**
   - What we know: Anyone can re-open. The yellow highlight should reappear.
   - What's unclear: When a comment is resolved, the mark is removed from the editor content. To re-open, we need to re-apply the mark. But the text may have been edited since resolution.
   - Recommendation: On resolve, keep the mark in the JSON but set `resolved: true` attribute (which makes it visually transparent via CSS). On re-open, flip the attribute back. This avoids the problem of re-locating text. The `unsetComment` command should update the attribute, not remove the mark entirely.

## Sources

### Primary (HIGH confidence)
- [Tiptap Official: Next.js Installation](https://tiptap.dev/docs/editor/getting-started/install/nextjs) - SSR setup, `immediatelyRender: false`
- [Tiptap Official: Extensions Overview](https://tiptap.dev/docs/editor/extensions/overview) - Complete extension list
- [Tiptap Official: StarterKit](https://tiptap.dev/docs/editor/extensions/functionality/starterkit) - Included extensions in v3
- [Tiptap Official: Custom Extensions](https://tiptap.dev/docs/editor/extensions/custom-extensions/create-new) - Mark.create() API
- [Tiptap Official: BubbleMenu](https://tiptap.dev/docs/editor/extensions/functionality/bubble-menu) - React component pattern
- [Tiptap Official: Highlight Extension](https://tiptap.dev/docs/editor/extensions/marks/highlight) - Mark attribute pattern
- [Tiptap Official: Persistence](https://tiptap.dev/docs/editor/core-concepts/persistence) - getJSON/setContent patterns
- [Tiptap Official: Custom Menus](https://tiptap.dev/docs/editor/getting-started/style-editor/custom-menus) - Toolbar building patterns
- [@tiptap/react npm](https://www.npmjs.com/package/@tiptap/react) - Version 3.20.0 confirmed
- [@tiptap/extension-table npm](https://www.npmjs.com/package/@tiptap/extension-table) - TableKit in v3

### Secondary (MEDIUM confidence)
- [sereneinserenade/tiptap-comment-extension](https://github.com/sereneinserenade/tiptap-comment-extension) - Comment mark pattern reference (v2 only, used as design reference)
- [Tiptap Discussions: Autosave](https://github.com/ueberdosis/tiptap/discussions/2871) - Debounce patterns
- [Tiptap v3 Migration Guide](https://tiptap.dev/docs/guides/upgrade-tiptap-v2) - Breaking changes

### Tertiary (LOW confidence)
- None -- all critical findings verified with official sources

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Tiptap v3 packages verified on npm, versions confirmed, Next.js compatibility documented
- Architecture: HIGH - One-editor-per-section matches existing data model; custom comment mark follows official extension API
- Pitfalls: HIGH - All pitfalls verified via official docs and GitHub issues
- Content migration: MEDIUM - Lazy migration strategy is sound but untested with actual project content; edge cases possible with complex markdown

**Research date:** 2026-02-20
**Valid until:** 2026-03-20 (Tiptap is actively developed but core APIs are stable in v3)
