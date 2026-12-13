import type { Category, DiscussionSummary, Tag } from '@jipo/contracts';
import { loadApi, loadApiPage, siteUrl } from '#lib/api';
import type { RequestHandler } from './$types';

const MAX_PAGES = 20;

export const GET: RequestHandler = async ({ fetch }) => {
  const base = siteUrl().replace(/\/$/, '');
  const urls = new Set<string>([
    '/',
    '/discussions',
    '/categories',
    '/tags',
    '/about',
    '/guidelines',
    '/privacy',
    '/terms',
  ]);

  try {
    const [categories, tags] = await Promise.all([
      loadApi<Category[]>(fetch, '/v1/categories'),
      loadApi<Tag[]>(fetch, '/v1/tags'),
    ]);

    for (const category of categories) urls.add(`/categories/${category.slug}`);
    for (const tag of tags) {
      if (tag.discussionCount > 0) urls.add(`/tags/${tag.slug}`);
    }

    let cursor: string | undefined;
    for (let page = 0; page < MAX_PAGES; page += 1) {
      const result = await loadApiPage<DiscussionSummary[]>(fetch, '/v1/discussions', {
        limit: 50,
        cursor,
      });
      for (const discussion of result.items) urls.add(`/discussions/${discussion.slug}`);
      if (!result.nextCursor) break;
      cursor = result.nextCursor;
    }
  } catch {
    // Jika API sedang tidak tersedia, tetap kirim sitemap minimal.
  }

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...[...urls].map((path) => `  <url><loc>${base}${path}</loc></url>`),
    '</urlset>',
  ].join('\n');

  return new Response(body, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
