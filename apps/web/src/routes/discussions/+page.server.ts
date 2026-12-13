import type { Category, DiscussionSummary } from '@jipo/contracts';
import { loadApi, loadApiPage } from '#lib/api';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, url }) => {
  const category = url.searchParams.get('category') ?? undefined;
  const tag = url.searchParams.get('tag') ?? undefined;
  const cursor = url.searchParams.get('cursor') ?? undefined;

  const [page, categories] = await Promise.all([
    loadApiPage<DiscussionSummary[]>(fetch, '/v1/discussions', {
      limit: 10,
      category,
      tag,
      cursor,
    }),
    loadApi<Category[]>(fetch, '/v1/categories'),
  ]);

  const nextParams = new URLSearchParams();
  if (category) nextParams.set('category', category);
  if (tag) nextParams.set('tag', tag);
  if (page.nextCursor) nextParams.set('cursor', page.nextCursor);

  const baseParams = new URLSearchParams();
  if (category) baseParams.set('category', category);
  if (tag) baseParams.set('tag', tag);

  return {
    discussions: page.items,
    categories,
    activeCategory: category ?? null,
    activeTag: tag ?? null,
    nextHref: page.nextCursor ? `/discussions?${nextParams.toString()}` : null,
    latestHref: baseParams.size > 0 ? `/discussions?${baseParams.toString()}` : '/discussions',
  };
};
