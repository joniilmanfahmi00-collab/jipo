import type { Category, DiscussionSummary } from '@jipo/contracts';
import { error } from '@sveltejs/kit';
import { loadApi, loadApiPage } from '#lib/api';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, params, url }) => {
  const cursor = url.searchParams.get('cursor') ?? undefined;

  const [categories, page] = await Promise.all([
    loadApi<Category[]>(fetch, '/v1/categories'),
    loadApiPage<DiscussionSummary[]>(fetch, '/v1/discussions', {
      limit: 10,
      category: params.slug,
      cursor,
    }),
  ]);

  const category = categories.find((item) => item.slug === params.slug);
  if (!category) throw error(404, 'Kategori tidak ditemukan');

  return {
    category,
    discussions: page.items,
    nextHref: page.nextCursor ? `/categories/${category.slug}?cursor=${page.nextCursor}` : null,
    latestHref: `/categories/${category.slug}`,
  };
};
