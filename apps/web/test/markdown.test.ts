import { describe, expect, it } from 'vitest';
import { renderMarkdown } from '#lib/markdown';

describe('renderMarkdown (keamanan XSS)', () => {
  it('menghapus tag script dan event handler', () => {
    const html = renderMarkdown(
      'Halo <script>alert(1)</script> dunia <b onmouseover="alert(2)">tebal</b>',
    );
    expect(html).not.toContain('<script');
    expect(html).not.toContain('onmouseover');
    expect(html).toContain('Halo');
  });

  it('menolak skema javascript: pada tautan', () => {
    const html = renderMarkdown('[klik](javascript:alert(1))');
    expect(html).not.toContain('javascript:');
  });

  it('mengizinkan markdown aman (heading, kode, tautan https)', () => {
    const html = renderMarkdown('# Judul\n\nContoh `kode` dan [tautan](https://example.com).');
    expect(html).toContain('<h1>');
    expect(html).toContain('<code>');
    expect(html).toContain('https://example.com');
  });

  it('link eksternal memakai rel nofollow ugc noopener + target blank', () => {
    const html = renderMarkdown('[x](https://example.com)');
    expect(html).toContain('nofollow ugc noopener');
    expect(html).toContain('target="_blank"');
  });
});
