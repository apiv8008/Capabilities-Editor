/**
 * Detects whether a content string is Tiptap JSON format.
 * Returns true if content parses as JSON with `type === 'doc'`.
 */
export function isJsonContent(content: string): boolean {
  if (!content || !content.trim()) return false;
  try {
    const parsed = JSON.parse(content);
    return parsed && typeof parsed === 'object' && parsed.type === 'doc';
  } catch {
    return false;
  }
}

/**
 * Parses editor content for use with Tiptap's setContent/useEditor.
 *
 * - If content is valid Tiptap JSON (type === 'doc'), returns the parsed object.
 * - If content is empty or whitespace, returns an empty string (Tiptap shows placeholder).
 * - If content is legacy text/markdown, returns the raw string (Tiptap will parse as text/HTML).
 */
export function parseEditorContent(content: string): object | string {
  if (!content || !content.trim()) return '';

  try {
    const parsed = JSON.parse(content);
    if (parsed && typeof parsed === 'object' && parsed.type === 'doc') {
      return parsed;
    }
  } catch {
    // Not JSON, treat as legacy text
  }

  return content;
}
