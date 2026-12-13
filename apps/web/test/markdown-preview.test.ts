import { describe, expect, it } from 'vitest';
import { renderMarkdownPreview } from '../src/lib/markdown-preview';

describe('renderMarkdownPreview', () => {
  it('mengosongkan input kosong/whitespace', () => {
    expect(renderMarkdownPreview('')).toBe('');
    expect(renderMarkdownPreview('   \n  ')).toBe('');
  });

  it('merender heading, bold, dan blok kode', () => {
    const html = renderMarkdownPreview(
      '# Judul\n\nIsi **tebal** dan `inline`.\n\n```ts\nconst x = 1;\n```',
    );
    expect(html).toContain('<h1>Judul</h1>');
    expect(html).toContain('<strong>tebal</strong>');
    expect(html).toContain('<code>inline</code>');
    expect(html).toContain('<pre>');
  });

  it('merender daftar dan tautan https', () => {
    const html = renderMarkdownPreview('- satu\n- dua\n\n[link](https://example.com)');
    expect(html).toContain('<ul>');
    expect(html).toContain('<li>satu</li>');
    expect(html).toContain('href="https://example.com"');
  });

  it('menghapus script dan skema javascript:', () => {
    const html = renderMarkdownPreview(
      '<script>alert(1)</script> [x](javascript:alert(2)) <img src=x onerror="alert(3)">',
    );
    expect(html).not.toContain('<script');
    expect(html).not.toContain('href="javascript:');
    expect(html).not.toContain('onerror');
  });

  it('tidak melempar untuk input aneh', () => {
    expect(() => renderMarkdownPreview('```\nunclosed fence')).not.toThrow();
    expect(() => renderMarkdownPreview('| a | b |\n|---|---|\n| 1 | 2 |')).not.toThrow();
  });
});
