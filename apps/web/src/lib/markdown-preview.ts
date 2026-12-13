import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';

marked.setOptions({ gfm: true, breaks: false });

/**
 * Render Markdown pratinjau (client) jadi HTML aman.
 * Dipakai MarkdownEditor; identik dengan sanitasi markdown server (lib/markdown.ts)
 * agar pratinjau = tampilan akhir.
 */
export function renderMarkdownPreview(source: string): string {
  if (!source.trim()) return '';
  try {
    const raw = marked.parse(source, { async: false }) as string;
    return sanitizeHtml(raw, {
      allowedTags: sanitizeHtml.defaults.allowedTags.concat([
        'img',
        'h1',
        'h2',
        'del',
        'table',
        'thead',
        'tbody',
        'tr',
        'th',
        'td',
      ]),
      allowedAttributes: {
        a: ['href', 'title'],
        img: ['src', 'alt', 'title'],
        code: ['class'],
        th: ['align'],
        td: ['align'],
      },
      allowedSchemes: ['http', 'https', 'mailto'],
    });
  } catch {
    return '';
  }
}
