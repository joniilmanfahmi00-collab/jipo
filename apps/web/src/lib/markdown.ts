import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';

/**
 * Render Markdown anggota menjadi HTML yang aman.
 *
 * Aturan (docs/AUTHORIZATION_SECURITY.md §6):
 * - parser Markdown aman;
 * - HTML hasil render disanitasi;
 * - tolak skema URL berbahaya seperti `javascript:`.
 *
 * Hanya dipanggil di server (load function), bukan di browser.
 */

marked.setOptions({ gfm: true, breaks: false });

const allowedTags = sanitizeHtml.defaults.allowedTags.concat([
  'img',
  'h1',
  'h2',
  'del',
  'input',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
]);

export function renderMarkdown(source: string): string {
  const raw = marked.parse(source, { async: false });

  return sanitizeHtml(raw, {
    allowedTags,
    allowedAttributes: {
      a: ['href', 'title', 'rel', 'target'],
      img: ['src', 'alt', 'title'],
      code: ['class'],
      input: ['type', 'checked', 'disabled'],
      th: ['align'],
      td: ['align'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: {
          ...attribs,
          rel: 'nofollow ugc noopener',
          target: '_blank',
        },
      }),
    },
  });
}
